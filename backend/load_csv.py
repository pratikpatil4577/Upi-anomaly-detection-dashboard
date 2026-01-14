import pandas as pd
from pymongo import MongoClient
from datetime import datetime, timezone

# Load CSV
df = pd.read_csv("sample_upi_transactions.csv")

# 🔧 FIX COLUMN MISMATCHES
df.rename(columns={
    "channel": "payment_method"
}, inplace=True)

# 🔧 ADD REQUIRED FIELDS
df["service"] = "UPI Payments"          # required by backend
df["status"] = df["status"].str.lower() # success / failed

# 🔧 FIX TIMESTAMP FORMAT
df["timestamp"] = pd.to_datetime(df["timestamp"]).dt.strftime("%Y-%m-%dT%H:%M:%S")


# MongoDB connection
client = MongoClient("mongodb://localhost:27017")
db = client["test_database"]

# 🔥 IMPORTANT: backend uses db.transactions
db.transactions.delete_many({})
db.anomalies.delete_many({})

db.transactions.insert_many(df.to_dict("records"))

print(f"✅ Imported {len(df)} transactions correctly")
