from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
import requests
import base64
from io import BytesIO
from PIL import Image
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import pandas as pd
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'farm_assist')]

# API Keys
WEATHER_API_KEY = os.environ.get('OPENWEATHER_API_KEY', '')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Load Crop Data
CROP_DATA_PATH = ROOT_DIR / 'Crop_recommendation.csv'
crop_df = None
if CROP_DATA_PATH.exists():
    crop_df = pd.read_csv(CROP_DATA_PATH)
    logging.info(f"Loaded {len(crop_df)} crop records from CSV")
else:
    logging.warning("Crop recommendation CSV not found")

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Define Models
class WeatherData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    location: str
    temperature: float
    feels_like: float
    humidity: int
    description: str
    wind_speed: float
    icon: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ForecastDay(BaseModel):
    model_config = ConfigDict(extra="ignore")
    date: str
    temp_max: float
    temp_min: float
    description: str
    icon: str
    humidity: int

class DiseaseIdentification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    disease_name: str
    confidence: str
    crop_type: str
    symptoms: List[str]
    treatment: str
    prevention: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DiseaseHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    disease_name: str
    crop_type: str
    timestamp: str

class CropInfo(BaseModel):
    model_config = ConfigDict(extra="ignore")
    crop: str
    nitrogen: float
    phosphorus: float
    potassium: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float

class CropRecommendRequest(BaseModel):
    nitrogen: Optional[float] = None
    phosphorus: Optional[float] = None
    potassium: Optional[float] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    ph: Optional[float] = None
    rainfall: Optional[float] = None

class ChatMessage(BaseModel):
    message: str
    language: Optional[str] = "en"
    session_id: Optional[str] = None

class ChatResponse(BaseModel):
    response: str
    session_id: str

# Weather API endpoints
@api_router.get("/weather/current")
async def get_current_weather(location: str = "London"):
    """Get current weather for a location"""
    try:
        if not WEATHER_API_KEY:
            # Return mock data if no API key
            return {
                "location": location,
                "temperature": 22.5,
                "feels_like": 21.8,
                "humidity": 65,
                "description": "Partly cloudy",
                "wind_speed": 3.5,
                "icon": "02d",
                "note": "Mock data - Add OpenWeatherMap API key for real data"
            }
        
        url = f"https://api.openweathermap.org/data/2.5/weather?q={location}&appid={WEATHER_API_KEY}&units=metric"
        response = requests.get(url, timeout=10)
        
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Location not found")
        
        data = response.json()
        
        return {
            "location": data["name"],
            "temperature": data["main"]["temp"],
            "feels_like": data["main"]["feels_like"],
            "humidity": data["main"]["humidity"],
            "description": data["weather"][0]["description"].capitalize(),
            "wind_speed": data["wind"]["speed"],
            "icon": data["weather"][0]["icon"]
        }
    except Exception as e:
        logging.error(f"Weather API error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/weather/forecast")
async def get_weather_forecast(location: str = "London"):
    """Get 5-day weather forecast"""
    try:
        if not WEATHER_API_KEY:
            # Return mock data if no API key
            return {
                "location": location,
                "forecast": [
                    {"date": "Today", "temp_max": 25, "temp_min": 18, "description": "Sunny", "icon": "01d", "humidity": 60},
                    {"date": "Tomorrow", "temp_max": 23, "temp_min": 17, "description": "Partly cloudy", "icon": "02d", "humidity": 65},
                    {"date": "Day 3", "temp_max": 21, "temp_min": 16, "description": "Cloudy", "icon": "03d", "humidity": 70},
                    {"date": "Day 4", "temp_max": 24, "temp_min": 18, "description": "Clear sky", "icon": "01d", "humidity": 58},
                    {"date": "Day 5", "temp_max": 26, "temp_min": 19, "description": "Sunny", "icon": "01d", "humidity": 55}
                ],
                "note": "Mock data - Add OpenWeatherMap API key for real data"
            }
        
        url = f"https://api.openweathermap.org/data/2.5/forecast?q={location}&appid={WEATHER_API_KEY}&units=metric"
        response = requests.get(url, timeout=10)
        
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Location not found")
        
        data = response.json()
        
        # Process forecast data (every 3 hours, get daily summary)
        daily_forecast = []
        current_date = None
        day_data = {}
        
        for item in data["list"][:40]:  # 5 days * 8 readings per day
            date = item["dt_txt"].split(" ")[0]
            
            if current_date != date:
                if day_data:
                    daily_forecast.append(day_data)
                
                current_date = date
                day_data = {
                    "date": date,
                    "temp_max": item["main"]["temp_max"],
                    "temp_min": item["main"]["temp_min"],
                    "description": item["weather"][0]["description"].capitalize(),
                    "icon": item["weather"][0]["icon"],
                    "humidity": item["main"]["humidity"]
                }
            else:
                day_data["temp_max"] = max(day_data["temp_max"], item["main"]["temp_max"])
                day_data["temp_min"] = min(day_data["temp_min"], item["main"]["temp_min"])
        
        if day_data and len(daily_forecast) < 5:
            daily_forecast.append(day_data)
        
        return {
            "location": data["city"]["name"],
            "forecast": daily_forecast[:5]
        }
    except Exception as e:
        logging.error(f"Forecast API error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Crop Disease Identification endpoints
@api_router.post("/disease/identify")
async def identify_disease(file: UploadFile = File(...)):
    """Identify crop disease from uploaded image using AI"""
    try:
        # Read and validate image
        contents = await file.read()
        image = Image.open(BytesIO(contents))
        
        # Convert to RGB if needed
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Resize if too large
        max_size = (1024, 1024)
        image.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Convert to base64
        buffered = BytesIO()
        image.save(buffered, format="JPEG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')
        
        # Use Gemini for analysis
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are an expert agricultural AI assistant specializing in crop disease identification. Analyze images and provide detailed diagnosis."
        ).with_model("gemini", "gemini-2.0-flash")
        
        image_content = ImageContent(image_base64=img_base64)
        
        user_message = UserMessage(
            text="""Analyze this crop image and identify any diseases. Provide your response in the following format:
            
Disease Name: [name of the disease or 'Healthy' if no disease detected]
Crop Type: [type of crop]
Confidence: [High/Medium/Low]
Symptoms: [list 3-5 visible symptoms]
Treatment: [detailed treatment recommendations]
Prevention: [preventive measures for future]

Be specific and practical in your recommendations.""",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse AI response
        lines = response.strip().split('\n')
        result = {
            'disease_name': 'Unknown',
            'crop_type': 'Unknown',
            'confidence': 'Medium',
            'symptoms': [],
            'treatment': '',
            'prevention': ''
        }
        
        current_section = None
        for line in lines:
            line = line.strip()
            if line.startswith('Disease Name:'):
                result['disease_name'] = line.replace('Disease Name:', '').strip()
            elif line.startswith('Crop Type:'):
                result['crop_type'] = line.replace('Crop Type:', '').strip()
            elif line.startswith('Confidence:'):
                result['confidence'] = line.replace('Confidence:', '').strip()
            elif line.startswith('Symptoms:'):
                current_section = 'symptoms'
                symptom = line.replace('Symptoms:', '').strip()
                if symptom:
                    result['symptoms'].append(symptom)
            elif line.startswith('Treatment:'):
                current_section = 'treatment'
                result['treatment'] = line.replace('Treatment:', '').strip()
            elif line.startswith('Prevention:'):
                current_section = 'prevention'
                result['prevention'] = line.replace('Prevention:', '').strip()
            elif line and current_section == 'symptoms' and line.startswith('-'):
                result['symptoms'].append(line.replace('-', '').strip())
            elif line and current_section == 'treatment':
                result['treatment'] += ' ' + line
            elif line and current_section == 'prevention':
                result['prevention'] += ' ' + line
        
        # Create disease record
        disease_record = DiseaseIdentification(
            disease_name=result['disease_name'],
            confidence=result['confidence'],
            crop_type=result['crop_type'],
            symptoms=result['symptoms'][:5] if result['symptoms'] else ['Analysis completed'],
            treatment=result['treatment'].strip(),
            prevention=result['prevention'].strip()
        )
        
        # Save to database
        record_dict = disease_record.model_dump()
        record_dict['timestamp'] = record_dict['timestamp'].isoformat()
        await db.disease_identifications.insert_one(record_dict)
        
        return disease_record
        
    except Exception as e:
        logging.error(f"Disease identification error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")

@api_router.get("/disease/history", response_model=List[DiseaseHistory])
async def get_disease_history():
    """Get history of disease identifications"""
    try:
        records = await db.disease_identifications.find(
            {}, 
            {"_id": 0, "id": 1, "disease_name": 1, "crop_type": 1, "timestamp": 1}
        ).sort("timestamp", -1).limit(20).to_list(20)
        
        return records
    except Exception as e:
        logging.error(f"Error fetching history: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/disease/detail/{disease_id}")
async def get_disease_detail(disease_id: str):
    """Get detailed information about a specific disease identification"""
    try:
        record = await db.disease_identifications.find_one({"id": disease_id}, {"_id": 0})
        
        if not record:
            raise HTTPException(status_code=404, detail="Record not found")
        
        return record
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error fetching disease detail: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/")
async def root():
    return {"message": "Farm Assists API - Supporting farmers with AI-powered solutions"}

# Crop Information and Recommendation endpoints
@api_router.get("/crops/list")
async def get_crops_list():
    """Get list of all available crops"""
    if crop_df is None:
        raise HTTPException(status_code=500, detail="Crop data not available")
    
    crops = crop_df['label'].unique().tolist()
    return {"crops": sorted(crops), "total": len(crops)}

@api_router.get("/crops/info/{crop_name}")
async def get_crop_info(crop_name: str):
    """Get detailed growing conditions for a specific crop"""
    if crop_df is None:
        raise HTTPException(status_code=500, detail="Crop data not available")
    
    crop_name_lower = crop_name.lower()
    crop_data = crop_df[crop_df['label'].str.lower() == crop_name_lower]
    
    if crop_data.empty:
        raise HTTPException(status_code=404, detail=f"Crop '{crop_name}' not found")
    
    # Calculate average conditions for this crop
    avg_conditions = {
        "crop": crop_name,
        "nitrogen_n": round(crop_data['N'].mean(), 2),
        "phosphorus_p": round(crop_data['P'].mean(), 2),
        "potassium_k": round(crop_data['K'].mean(), 2),
        "temperature_celsius": round(crop_data['temperature'].mean(), 2),
        "humidity_percent": round(crop_data['humidity'].mean(), 2),
        "ph": round(crop_data['ph'].mean(), 2),
        "rainfall_mm": round(crop_data['rainfall'].mean(), 2),
        "ideal_ranges": {
            "nitrogen": f"{crop_data['N'].min():.0f} - {crop_data['N'].max():.0f}",
            "phosphorus": f"{crop_data['P'].min():.0f} - {crop_data['P'].max():.0f}",
            "potassium": f"{crop_data['K'].min():.0f} - {crop_data['K'].max():.0f}",
            "temperature": f"{crop_data['temperature'].min():.1f}°C - {crop_data['temperature'].max():.1f}°C",
            "humidity": f"{crop_data['humidity'].min():.1f}% - {crop_data['humidity'].max():.1f}%",
            "ph": f"{crop_data['ph'].min():.1f} - {crop_data['ph'].max():.1f}",
            "rainfall": f"{crop_data['rainfall'].min():.1f}mm - {crop_data['rainfall'].max():.1f}mm"
        }
    }
    
    return avg_conditions

@api_router.post("/crops/recommend")
async def recommend_crops(conditions: CropRecommendRequest):
    """Recommend suitable crops based on soil and environmental conditions"""
    if crop_df is None:
        raise HTTPException(status_code=500, detail="Crop data not available")
    
    # Score each crop based on how well it matches the conditions
    crop_scores = {}
    
    for crop in crop_df['label'].unique():
        crop_data = crop_df[crop_df['label'] == crop]
        score = 0
        factors = 0
        
        if conditions.nitrogen is not None:
            n_diff = abs(crop_data['N'].mean() - conditions.nitrogen)
            score += max(0, 100 - n_diff)
            factors += 1
        
        if conditions.phosphorus is not None:
            p_diff = abs(crop_data['P'].mean() - conditions.phosphorus)
            score += max(0, 100 - p_diff)
            factors += 1
        
        if conditions.potassium is not None:
            k_diff = abs(crop_data['K'].mean() - conditions.potassium)
            score += max(0, 100 - k_diff)
            factors += 1
        
        if conditions.temperature is not None:
            temp_diff = abs(crop_data['temperature'].mean() - conditions.temperature)
            score += max(0, 100 - temp_diff * 5)
            factors += 1
        
        if conditions.humidity is not None:
            hum_diff = abs(crop_data['humidity'].mean() - conditions.humidity)
            score += max(0, 100 - hum_diff * 2)
            factors += 1
        
        if conditions.ph is not None:
            ph_diff = abs(crop_data['ph'].mean() - conditions.ph)
            score += max(0, 100 - ph_diff * 20)
            factors += 1
        
        if conditions.rainfall is not None:
            rain_diff = abs(crop_data['rainfall'].mean() - conditions.rainfall)
            score += max(0, 100 - rain_diff / 5)
            factors += 1
        
        if factors > 0:
            crop_scores[crop] = score / factors
    
    # Sort crops by score
    sorted_crops = sorted(crop_scores.items(), key=lambda x: x[1], reverse=True)[:10]
    
    recommendations = []
    for crop, score in sorted_crops:
        crop_info = crop_df[crop_df['label'] == crop].iloc[0]
        recommendations.append({
            "crop": crop,
            "suitability_score": round(score, 1),
            "avg_conditions": {
                "nitrogen": round(crop_df[crop_df['label'] == crop]['N'].mean(), 1),
                "phosphorus": round(crop_df[crop_df['label'] == crop]['P'].mean(), 1),
                "potassium": round(crop_df[crop_df['label'] == crop]['K'].mean(), 1),
                "temperature": round(crop_df[crop_df['label'] == crop]['temperature'].mean(), 1),
                "humidity": round(crop_df[crop_df['label'] == crop]['humidity'].mean(), 1),
                "ph": round(crop_df[crop_df['label'] == crop]['ph'].mean(), 2),
                "rainfall": round(crop_df[crop_df['label'] == crop]['rainfall'].mean(), 1)
            }
        })
    
    return {"recommendations": recommendations}

# Multilingual Chatbot endpoint
@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_assistant(chat_request: ChatMessage):
    """Multilingual AI chatbot for farming assistance"""
    try:
        session_id = chat_request.session_id or str(uuid.uuid4())
        
        # Build context from crop data
        crop_context = ""
        if crop_df is not None:
            crops_list = crop_df['label'].unique().tolist()
            crop_context = f"\n\nAvailable crops in database: {', '.join(crops_list[:20])}"
            crop_context += f"\n\nYou have access to detailed growing conditions (N, P, K, temperature, humidity, pH, rainfall) for {len(crops_list)} different crops."
        
        # Language-specific system message
        language_instruction = ""
        if chat_request.language and chat_request.language != "en":
            language_map = {
                "es": "español (Spanish)",
                "hi": "हिंदी (Hindi)",
                "fr": "français (French)",
                "pt": "português (Portuguese)",
                "ar": "العربية (Arabic)",
                "zh": "中文 (Chinese)"
            }
            lang_name = language_map.get(chat_request.language, chat_request.language)
            language_instruction = f"\n\nIMPORTANT: Respond in {lang_name}. Detect and match the user's language."
        
        system_message = f"""You are Farm Assists AI, an expert agricultural assistant helping farmers worldwide. You provide practical advice on:
- Crop selection and recommendations
- Growing conditions and requirements (NPK nutrients, pH, temperature, humidity, rainfall)
- Farming best practices
- Pest and disease management
- Weather-based farming decisions
- Soil health and nutrients

{crop_context}

Be helpful, clear, and practical. Provide specific numbers and recommendations when possible.{language_instruction}"""
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=session_id,
            system_message=system_message
        ).with_model("gemini", "gemini-2.0-flash")
        
        user_message = UserMessage(text=chat_request.message)
        response = await chat.send_message(user_message)
        
        # Save chat history to database
        chat_record = {
            "session_id": session_id,
            "user_message": chat_request.message,
            "ai_response": response,
            "language": chat_request.language,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await db.chat_history.insert_one(chat_record)
        
        return ChatResponse(response=response, session_id=session_id)
        
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")

@api_router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str):
    """Get chat history for a session"""
    try:
        history = await db.chat_history.find(
            {"session_id": session_id},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(100)
        
        return {"session_id": session_id, "messages": history}
    except Exception as e:
        logging.error(f"Error fetching chat history: {str(e)}")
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
