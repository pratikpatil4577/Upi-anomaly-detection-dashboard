import requests
import sys
import json
from datetime import datetime

class AnomalyDetectionAPITester:
    def __init__(self, base_url="https://anomaly-pulse-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(response_data) > 0:
                        print(f"   Response keys: {list(response_data.keys())}")
                except:
                    print("   Response: Non-JSON or empty")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text[:200]}")
                self.failed_tests.append({
                    "test": name,
                    "endpoint": endpoint,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "error": response.text[:200]
                })

            return success, response.json() if success else {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timeout after {timeout}s")
            self.failed_tests.append({
                "test": name,
                "endpoint": endpoint,
                "error": f"Timeout after {timeout}s"
            })
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "endpoint": endpoint,
                "error": str(e)
            })
            return False, {}

    def test_generate_data(self):
        """Test synthetic data generation"""
        success, response = self.run_test(
            "Generate Synthetic Data",
            "POST",
            "generate-data",
            200,
            data={
                "num_transactions": 1000,
                "days": 30,
                "inject_anomalies": True
            },
            timeout=60  # Longer timeout for data generation
        )
        return success

    def test_detect_anomalies(self):
        """Test anomaly detection"""
        success, response = self.run_test(
            "Detect Anomalies",
            "POST",
            "detect-anomalies",
            200,
            data={},
            timeout=60  # Longer timeout for anomaly detection
        )
        return success

    def test_get_transactions(self):
        """Test get transactions endpoint"""
        success, response = self.run_test(
            "Get Transactions",
            "GET",
            "transactions?limit=10",
            200
        )
        return success

    def test_get_anomalies(self):
        """Test get anomalies endpoint"""
        success, response = self.run_test(
            "Get Anomalies",
            "GET",
            "anomalies?limit=10",
            200
        )
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard-stats",
            200
        )
        return success

    def test_time_series_data(self):
        """Test time series data"""
        success, response = self.run_test(
            "Time Series Data",
            "GET",
            "time-series-data",
            200
        )
        return success

    def test_root_cause_analysis(self):
        """Test root cause analysis"""
        success, response = self.run_test(
            "Root Cause Analysis",
            "GET",
            "root-cause-analysis",
            200
        )
        return success

    def test_export_data(self):
        """Test data export"""
        url = f"{self.base_url}/api/export-data"
        self.tests_run += 1
        print(f"\n🔍 Testing Export Data...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url, timeout=30)
            success = response.status_code == 200
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                print(f"   Content-Type: {response.headers.get('content-type', 'Unknown')}")
                print(f"   Content-Length: {len(response.content)} bytes")
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                self.failed_tests.append({
                    "test": "Export Data",
                    "endpoint": "export-data",
                    "expected": 200,
                    "actual": response.status_code,
                    "error": response.text[:200]
                })
            
            return success
            
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": "Export Data",
                "endpoint": "export-data",
                "error": str(e)
            })
            return False

def main():
    print("🚀 Starting Anomaly Detection API Tests")
    print("=" * 50)
    
    tester = AnomalyDetectionAPITester()
    
    # Test sequence - order matters for data dependency
    print("\n📊 Phase 1: Data Generation")
    data_generated = tester.test_generate_data()
    
    if data_generated:
        print("\n🔍 Phase 2: Anomaly Detection")
        anomalies_detected = tester.test_detect_anomalies()
        
        print("\n📈 Phase 3: Data Retrieval")
        tester.test_get_transactions()
        tester.test_get_anomalies()
        tester.test_dashboard_stats()
        tester.test_time_series_data()
        tester.test_root_cause_analysis()
        
        print("\n💾 Phase 4: Data Export")
        tester.test_export_data()
    else:
        print("\n⚠️  Skipping dependent tests due to data generation failure")
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.failed_tests:
        print(f"\n❌ Failed Tests ({len(tester.failed_tests)}):")
        for i, test in enumerate(tester.failed_tests, 1):
            print(f"   {i}. {test['test']}")
            print(f"      Endpoint: {test['endpoint']}")
            if 'expected' in test and 'actual' in test:
                print(f"      Expected: {test['expected']}, Got: {test['actual']}")
            print(f"      Error: {test['error']}")
    
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"\n🎯 Success Rate: {success_rate:.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())