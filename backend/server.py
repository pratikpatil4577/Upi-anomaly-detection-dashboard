from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Dict, Optional
import uuid
from datetime import datetime, timezone, timedelta
import random
import numpy as np
from sklearn.ensemble import IsolationForest
from scipy import stats
from fastapi.responses import StreamingResponse
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    transaction_id: str
    amount: float
    timestamp: datetime
    region: str
    service: str
    payment_method: str = "UPI"
    status: str = "success"

class AnomalyResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    transaction_id: str
    amount: float
    timestamp: datetime
    region: str
    service: str
    is_anomaly: bool
    anomaly_score: float
    detection_methods: List[str]
    severity: str  # high, medium, low
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GenerateDataRequest(BaseModel):
    num_transactions: int = 1000
    days: int = 30
    inject_anomalies: bool = True

class DetectionRequest(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None

class DashboardStats(BaseModel):
    total_transactions: int
    total_anomalies: int
    anomaly_rate: float
    high_severity: int
    medium_severity: int
    low_severity: int
    regions: Dict[str, int]
    services: Dict[str, int]

# Synthetic Data Generation
def generate_synthetic_transactions(num_transactions: int = 1000, days: int = 30, inject_anomalies: bool = True):
    regions = ["North", "South", "East", "West", "Central"]
    services = ["Food Delivery", "E-Commerce", "Bill Payment", "Mobile Recharge", "Travel Booking"]
    
    transactions = []
    base_date = datetime.now(timezone.utc) - timedelta(days=days)
    
    for i in range(num_transactions):
        # Generate timestamp with daily patterns
        day_offset = random.uniform(0, days)
        hour = random.choices(
            range(24), 
            weights=[2,1,1,1,2,3,5,8,10,12,15,14,12,10,9,11,13,15,12,10,8,6,4,3]
        )[0]
        
        timestamp = base_date + timedelta(days=day_offset, hours=hour, minutes=random.randint(0, 59))
        
        # Base amount with normal distribution
        if inject_anomalies and random.random() < 0.05:  # 5% anomalies
            # Create anomalies
            if random.random() < 0.5:
                amount = random.uniform(50000, 200000)  # Unusually high
            else:
                amount = random.uniform(1, 10)  # Unusually low
        else:
            # Normal transactions
            amount = np.random.lognormal(mean=6.5, sigma=1.2)
            amount = max(50, min(amount, 10000))
        
        region = random.choice(regions)
        service = random.choice(services)
        
        transaction = {
            "id": str(uuid.uuid4()),
            "transaction_id": f"TXN{str(uuid.uuid4())[:8].upper()}",
            "amount": round(amount, 2),
            "timestamp": timestamp.isoformat(),
            "region": region,
            "service": service,
            "payment_method": "UPI",
            "status": "success"
        }
        transactions.append(transaction)
    
    return transactions

# Anomaly Detection Functions
def detect_anomalies_isolation_forest(data: List[Dict]) -> Dict[str, bool]:
    if len(data) < 10:
        return {}
    
    amounts = np.array([t['amount'] for t in data]).reshape(-1, 1)
    
    iso_forest = IsolationForest(contamination=0.1, random_state=42)
    predictions = iso_forest.fit_predict(amounts)
    
    return {data[i]['transaction_id']: pred == -1 for i, pred in enumerate(predictions)}

def detect_anomalies_zscore(data: List[Dict], threshold: float = 3.0) -> Dict[str, bool]:
    if len(data) < 3:
        return {}
    
    amounts = np.array([t['amount'] for t in data])
    z_scores = np.abs(stats.zscore(amounts))
    
    return {data[i]['transaction_id']: z_scores[i] > threshold for i in range(len(data))}

def detect_anomalies_iqr(data: List[Dict]) -> Dict[str, bool]:
    if len(data) < 4:
        return {}
    
    amounts = np.array([t['amount'] for t in data])
    q1 = np.percentile(amounts, 25)
    q3 = np.percentile(amounts, 75)
    iqr = q3 - q1
    
    lower_bound = q1 - 1.5 * iqr
    upper_bound = q3 + 1.5 * iqr
    
    return {data[i]['transaction_id']: amounts[i] < lower_bound or amounts[i] > upper_bound for i in range(len(data))}

def detect_rolling_anomalies(data: List[Dict], window: int = 50) -> Dict[str, bool]:
    if len(data) < window:
        return {}
    
    # Sort by timestamp
    sorted_data = sorted(data, key=lambda x: x['timestamp'])
    amounts = np.array([t['amount'] for t in sorted_data])
    
    anomalies = {}
    for i in range(window, len(sorted_data)):
        window_data = amounts[i-window:i]
        mean = np.mean(window_data)
        std = np.std(window_data)
        
        if std > 0:
            z_score = abs((amounts[i] - mean) / std)
            anomalies[sorted_data[i]['transaction_id']] = z_score > 3
        else:
            anomalies[sorted_data[i]['transaction_id']] = False
    
    return anomalies

@api_router.post("/generate-data")
async def generate_data(request: GenerateDataRequest):
    try:
        # Generate synthetic transactions
        transactions = generate_synthetic_transactions(
            num_transactions=request.num_transactions,
            days=request.days,
            inject_anomalies=request.inject_anomalies
        )
        
        # Clear existing data
        await db.transactions.delete_many({})
        await db.anomalies.delete_many({})
        
        # Insert transactions
        if transactions:
            await db.transactions.insert_many(transactions)
        
        return {
            "message": f"Generated {len(transactions)} transactions",
            "count": len(transactions)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@api_router.post("/detect-anomalies")
async def detect_anomalies(request: DetectionRequest):
    try:
        # ✅ FETCH ALL TRANSACTIONS (CSV + GENERATED)
        transactions = await db.transactions.find({}, {"_id": 0}).to_list(10000)

        if len(transactions) < 10:
            return {
                "message": "Not enough data for anomaly detection",
                "anomalies_detected": 0
            }

        # Run all detection methods
        iso_forest_results = detect_anomalies_isolation_forest(transactions)
        zscore_results = detect_anomalies_zscore(transactions)
        iqr_results = detect_anomalies_iqr(transactions)
        rolling_results = detect_rolling_anomalies(transactions)


        
        # Combine results
        anomaly_results = []
        for txn in transactions:
            txn_id = txn['transaction_id']
            methods = []
            
            if iso_forest_results.get(txn_id, False):
                methods.append("Isolation Forest")
            if zscore_results.get(txn_id, False):
                methods.append("Z-Score")
            if iqr_results.get(txn_id, False):
                methods.append("IQR")
            if rolling_results.get(txn_id, False):
                methods.append("Rolling Window")
            
            is_anomaly = len(methods) >= 2  # At least 2 methods agree
            
            if is_anomaly:
                # Calculate severity
                if len(methods) >= 3:
                    severity = "high"
                elif len(methods) == 2:
                    severity = "medium"
                else:
                    severity = "low"
                
                anomaly_result = {
                    "id": str(uuid.uuid4()),
                    "transaction_id": txn_id,
                    "amount": txn['amount'],
                    "timestamp": txn['timestamp'],
                    "region": txn['region'],
                    "service": txn['service'],
                    "is_anomaly": True,
                    "anomaly_score": len(methods) / 4.0,
                    "detection_methods": methods,
                    "severity": severity,
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                anomaly_results.append(anomaly_result)
        
        # Clear old anomalies and insert new ones
        await db.anomalies.delete_many({})
        if anomaly_results:
            await db.anomalies.insert_many(anomaly_results)
        
        return {
            "message": f"Detected {len(anomaly_results)} anomalies",
            "total_transactions": len(transactions),
            "anomalies_detected": len(anomaly_results)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/transactions")
async def get_transactions(limit: int = 100, skip: int = 0):
    try:
        transactions = await db.transactions.find({}, {"_id": 0}).sort("timestamp", -1).skip(skip).limit(limit).to_list(limit)
        total = await db.transactions.count_documents({})
        return {"transactions": transactions, "total": total}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/anomalies")
async def get_anomalies(limit: int = 100, skip: int = 0):
    try:
        anomalies = await db.anomalies.find({}, {"_id": 0}).sort("timestamp", -1).skip(skip).limit(limit).to_list(limit)
        total = await db.anomalies.count_documents({})
        return {"anomalies": anomalies, "total": total}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/dashboard-stats")
async def get_dashboard_stats():
    try:
        total_transactions = await db.transactions.count_documents({})
        total_anomalies = await db.anomalies.count_documents({})
        
        anomaly_rate = (total_anomalies / total_transactions * 100) if total_transactions > 0 else 0
        
        high_severity = await db.anomalies.count_documents({"severity": "high"})
        medium_severity = await db.anomalies.count_documents({"severity": "medium"})
        low_severity = await db.anomalies.count_documents({"severity": "low"})
        
        # Get region distribution
        region_pipeline = [
            {"$group": {"_id": "$region", "count": {"$sum": 1}}}
        ]
        region_results = await db.anomalies.aggregate(region_pipeline).to_list(100)
        regions = {r["_id"]: r["count"] for r in region_results}
        
        # Get service distribution
        service_pipeline = [
            {"$group": {"_id": "$service", "count": {"$sum": 1}}}
        ]
        service_results = await db.anomalies.aggregate(service_pipeline).to_list(100)
        services = {s["_id"]: s["count"] for s in service_results}
        
        return {
            "total_transactions": total_transactions,
            "total_anomalies": total_anomalies,
            "anomaly_rate": round(anomaly_rate, 2),
            "high_severity": high_severity,
            "medium_severity": medium_severity,
            "low_severity": low_severity,
            "regions": regions,
            "services": services
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/root-cause-analysis")
async def get_root_cause_analysis():
    try:
        anomalies = await db.anomalies.find({}, {"_id": 0}).to_list(10000)
        
        # Group by date
        date_analysis = {}
        for a in anomalies:
            date = a['timestamp'][:10] if isinstance(a['timestamp'], str) else a['timestamp'].strftime('%Y-%m-%d')
            if date not in date_analysis:
                date_analysis[date] = 0
            date_analysis[date] += 1
        
        # Group by region
        region_analysis = {}
        for a in anomalies:
            region = a['region']
            if region not in region_analysis:
                region_analysis[region] = {"count": 0, "total_amount": 0}
            region_analysis[region]["count"] += 1
            region_analysis[region]["total_amount"] += a['amount']
        
        # Group by service
        service_analysis = {}
        for a in anomalies:
            service = a['service']
            if service not in service_analysis:
                service_analysis[service] = {"count": 0, "total_amount": 0}
            service_analysis[service]["count"] += 1
            service_analysis[service]["total_amount"] += a['amount']
        
        return {
            "by_date": date_analysis,
            "by_region": region_analysis,
            "by_service": service_analysis
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/export-data")
async def export_data():
    try:
        anomalies = await db.anomalies.find({}, {"_id": 0}).to_list(10000)
        
        # Create CSV
        output = io.StringIO()
        if anomalies:
            fieldnames = ['transaction_id', 'amount', 'timestamp', 'region', 'service', 
                         'severity', 'anomaly_score', 'detection_methods']
            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            
            for a in anomalies:
                writer.writerow({
                    'transaction_id': a['transaction_id'],
                    'amount': a['amount'],
                    'timestamp': a['timestamp'],
                    'region': a['region'],
                    'service': a['service'],
                    'severity': a['severity'],
                    'anomaly_score': a['anomaly_score'],
                    'detection_methods': ', '.join(a['detection_methods'])
                })
        
        output.seek(0)
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode()),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=anomaly_data.csv"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/time-series-data")
async def get_time_series_data():
    try:
        # Get all transactions and anomalies
        transactions = await db.transactions.find({}, {"_id": 0}).to_list(10000)
        anomalies = await db.anomalies.find({}, {"_id": 0}).to_list(10000)
        
        # Create anomaly lookup
        anomaly_ids = {a['transaction_id'] for a in anomalies}
        
        # Group by date
        daily_data = {}
        for txn in transactions:
            date = txn['timestamp'][:10] if isinstance(txn['timestamp'], str) else txn['timestamp'].strftime('%Y-%m-%d')
            if date not in daily_data:
                daily_data[date] = {"total": 0, "anomalies": 0, "amount": 0}
            
            daily_data[date]["total"] += 1
            daily_data[date]["amount"] += txn['amount']
            if txn['transaction_id'] in anomaly_ids:
                daily_data[date]["anomalies"] += 1
        
        # Convert to list and sort
        time_series = [
            {"date": date, **data} 
            for date, data in sorted(daily_data.items())
        ]
        
        return {"time_series": time_series}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()