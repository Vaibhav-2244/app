import requests
import sys
import json
import os
from datetime import datetime
from io import BytesIO
from PIL import Image
import base64

class FarmAssistAPITester:
    def __init__(self, base_url="https://farm-assist-26.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {}
        
        if files is None:
            headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=60)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response keys: {list(response_data.keys()) if isinstance(response_data, dict) else 'Non-dict response'}")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:500]
                })
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_current_weather(self, location="London"):
        """Test current weather endpoint"""
        success, response = self.run_test(
            f"Current Weather - {location}",
            "GET",
            f"weather/current?location={location}",
            200
        )
        
        if success and isinstance(response, dict):
            required_fields = ['location', 'temperature', 'feels_like', 'humidity', 'description', 'wind_speed']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                print(f"⚠️  Missing fields: {missing_fields}")
            else:
                print(f"   Weather data complete for {response.get('location', 'Unknown')}")
        
        return success, response

    def test_weather_forecast(self, location="London"):
        """Test weather forecast endpoint"""
        success, response = self.run_test(
            f"Weather Forecast - {location}",
            "GET",
            f"weather/forecast?location={location}",
            200
        )
        
        if success and isinstance(response, dict):
            if 'forecast' in response and isinstance(response['forecast'], list):
                print(f"   Forecast has {len(response['forecast'])} days")
                if len(response['forecast']) > 0:
                    first_day = response['forecast'][0]
                    required_fields = ['date', 'temp_max', 'temp_min', 'description']
                    missing_fields = [field for field in required_fields if field not in first_day]
                    if missing_fields:
                        print(f"⚠️  Missing forecast fields: {missing_fields}")
            else:
                print("⚠️  No forecast data found")
        
        return success, response

    def create_test_image(self):
        """Create a simple test image for disease identification"""
        # Create a simple green image (simulating a leaf)
        img = Image.new('RGB', (300, 300), color='green')
        
        # Add some brown spots (simulating disease)
        from PIL import ImageDraw
        draw = ImageDraw.Draw(img)
        draw.ellipse([50, 50, 100, 100], fill='brown')
        draw.ellipse([150, 150, 200, 200], fill='brown')
        
        # Convert to bytes
        img_bytes = BytesIO()
        img.save(img_bytes, format='JPEG')
        img_bytes.seek(0)
        
        return img_bytes

    def test_disease_identification(self):
        """Test disease identification endpoint"""
        print(f"\n🔍 Testing Disease Identification...")
        print("   Creating test crop image...")
        
        try:
            # Create test image
            test_image = self.create_test_image()
            
            files = {'file': ('test_crop.jpg', test_image, 'image/jpeg')}
            
            url = f"{self.api_url}/disease/identify"
            print(f"   URL: {url}")
            
            self.tests_run += 1
            response = requests.post(url, files=files, timeout=120)  # Longer timeout for AI processing
            
            success = response.status_code == 200
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                
                try:
                    response_data = response.json()
                    required_fields = ['id', 'disease_name', 'confidence', 'crop_type', 'symptoms', 'treatment', 'prevention']
                    missing_fields = [field for field in required_fields if field not in response_data]
                    
                    if missing_fields:
                        print(f"⚠️  Missing fields: {missing_fields}")
                    else:
                        print(f"   Disease: {response_data.get('disease_name', 'Unknown')}")
                        print(f"   Crop: {response_data.get('crop_type', 'Unknown')}")
                        print(f"   Confidence: {response_data.get('confidence', 'Unknown')}")
                        print(f"   Symptoms count: {len(response_data.get('symptoms', []))}")
                    
                    return True, response_data
                except Exception as e:
                    print(f"⚠️  Error parsing response: {e}")
                    return True, response.text
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    'test': 'Disease Identification',
                    'expected': 200,
                    'actual': response.status_code,
                    'response': response.text[:500]
                })
                return False, {}
                
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                'test': 'Disease Identification',
                'error': str(e)
            })
            return False, {}

    def test_disease_history(self):
        """Test disease history endpoint"""
        return self.run_test("Disease History", "GET", "disease/history", 200)

    def test_disease_detail(self, disease_id):
        """Test disease detail endpoint"""
        if not disease_id:
            print("⚠️  No disease ID provided, skipping detail test")
            return False, {}
        
        return self.run_test(
            f"Disease Detail - {disease_id}",
            "GET",
            f"disease/detail/{disease_id}",
            200
        )

    def test_invalid_endpoints(self):
        """Test invalid endpoints return proper errors"""
        print(f"\n🔍 Testing Invalid Endpoints...")
        
        # Test invalid weather location
        success, _ = self.run_test(
            "Invalid Weather Location",
            "GET",
            "weather/current?location=InvalidCityName12345",
            200  # Should still return mock data
        )
        
        # Test invalid disease detail ID
        success, _ = self.run_test(
            "Invalid Disease ID",
            "GET",
            "disease/detail/invalid-id-12345",
            404
        )

def main():
    print("🌾 Farm Assists API Testing Suite")
    print("=" * 50)
    
    tester = FarmAssistAPITester()
    disease_id = None
    
    # Test all endpoints
    print("\n📡 Testing API Endpoints...")
    
    # 1. Root endpoint
    tester.test_root_endpoint()
    
    # 2. Weather endpoints
    tester.test_current_weather("London")
    tester.test_current_weather("New York")
    tester.test_weather_forecast("London")
    tester.test_weather_forecast("Tokyo")
    
    # 3. Disease identification
    success, result = tester.test_disease_identification()
    if success and isinstance(result, dict) and 'id' in result:
        disease_id = result['id']
    
    # 4. Disease history
    tester.test_disease_history()
    
    # 5. Disease detail (if we have an ID)
    if disease_id:
        tester.test_disease_detail(disease_id)
    
    # 6. Invalid endpoints
    tester.test_invalid_endpoints()
    
    # Print results
    print("\n" + "=" * 50)
    print("📊 Test Results Summary")
    print("=" * 50)
    print(f"Total tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {len(tester.failed_tests)}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.failed_tests:
        print("\n❌ Failed Tests:")
        for i, failure in enumerate(tester.failed_tests, 1):
            print(f"\n{i}. {failure.get('test', 'Unknown')}")
            if 'error' in failure:
                print(f"   Error: {failure['error']}")
            else:
                print(f"   Expected: {failure.get('expected')}, Got: {failure.get('actual')}")
                if 'response' in failure:
                    print(f"   Response: {failure['response'][:200]}...")
    
    # Return appropriate exit code
    return 0 if len(tester.failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())