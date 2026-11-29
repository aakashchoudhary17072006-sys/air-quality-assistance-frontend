"""
==============================================================================
Urban Air Quality Assistance - FastAPI Backend Application
==============================================================================
Main entrypoint for the backend service.
Configures:
- FastAPI Application instance with interactive OpenAPI documentation.
- Comprehensive Cross-Origin Resource Sharing (CORS) middleware to allow
  smooth communication with the existing frontend.
- API Routers for Health check (/api/health), AQI (/api/aqi), and Weather (/api/weather).
==============================================================================
"""

import os
import sys
from pathlib import Path
import uvicorn
from fastapi import FastAPI, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Ensure the backend directory is in sys.path so imports work regardless of working directory
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Load local environment variables from .env file if present
load_dotenv()

# Import modular API routers
from routes import (
    health_router,
    aqi_router,
    weather_router,
    city_router,
    assistant_router,
    history_router,
    travel_router
)

# Initialize the FastAPI application
app = FastAPI(
    title="Urban Air Quality Assistance API",
    description=(
        "Backend API service for real-time Air Quality telemetry, "
        "atmospheric weather observations, and environmental health guidance."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ------------------------------------------------------------------------------
# CORS Middleware Configuration
# ------------------------------------------------------------------------------
# Read allowed origins from environment variable or use comprehensive defaults
allowed_origins_raw = os.getenv("ALLOWED_ORIGINS", "")
if allowed_origins_raw:
    allowed_origins = [o.strip() for o in allowed_origins_raw.split(",") if o.strip()]
else:
    allowed_origins = [
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "null"
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ------------------------------------------------------------------------------
# Router Registration
# ------------------------------------------------------------------------------
# 1. Health Diagnostics Router (/api/health)
app.include_router(health_router)

# 2. Air Quality Telemetry Router (/api/aqi)
app.include_router(aqi_router)

# 3. Weather & Forecast Router (/api/weather)
app.include_router(weather_router)

# 4. City Geocoding & Search Router (/api/city)
app.include_router(city_router)

# Geocoding alias routes (/api/geocoding/search, /api/geocoding)
from services.geocoding_service import GeocodingService
from typing import Optional
geocoding_alias_router = APIRouter(prefix="/api/geocoding", tags=["Geocoding Aliases"])
@geocoding_alias_router.get("/search")
@geocoding_alias_router.get("")
async def geocode_alias(name: Optional[str] = None, q: Optional[str] = None, query: Optional[str] = None, count: int = 5):
    return await GeocodingService.search_city(name or q or query or "Delhi", count=count)
app.include_router(geocoding_alias_router)

# 5. Gemini AI Assistant Router (/api/assistant)
app.include_router(assistant_router)

# AI & Chat alias routes (/api/ai/chat, /api/chat/message, etc.)
from models.assistant_model import AssistantChatRequest, AssistantChatResponse
from services.gemini_service import GeminiService
ai_alias_router = APIRouter(tags=["AI Aliases"])
@ai_alias_router.post("/api/ai/chat", response_model=AssistantChatResponse)
@ai_alias_router.post("/api/ai/message", response_model=AssistantChatResponse)
@ai_alias_router.post("/api/chat/message", response_model=AssistantChatResponse)
@ai_alias_router.post("/api/chat/chat", response_model=AssistantChatResponse)
async def ai_chat_alias(request: AssistantChatRequest):
    return await GeminiService.generate_response(request)

@ai_alias_router.get("/api/ai/status")
@ai_alias_router.get("/api/chat/status")
async def ai_status_alias():
    return GeminiService.get_status()
app.include_router(ai_alias_router)

# 6. Search History & Favorite Cities Router (/api/history)
app.include_router(history_router)

# 7. Family Travel Safety Advisor Router (/api/travel)
app.include_router(travel_router)


# ------------------------------------------------------------------------------
# Root Information Endpoint
# ------------------------------------------------------------------------------
@app.get("/", tags=["Root"])
async def root():
    """
    Root endpoint returning service identity, health status, and links to documentation.
    """
    return {
        "service": "Urban Air Quality Assistance Backend",
        "version": "1.0.0",
        "status": "online",
        "documentation": "/docs",
        "health_check": "/api/health"
    }


# ------------------------------------------------------------------------------
# Direct Execution Entrypoint
# ------------------------------------------------------------------------------
if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", 8000))
    reload = os.getenv("DEBUG", "True").lower() == "true"

    print(f"\n========================================================")
    print(f" Starting Urban Air Quality Assistance Backend Service")
    print(f" URL: http://{host}:{port}")
    print(f" Health Check: http://{host}:{port}/api/health")
    print(f" API Documentation: http://{host}:{port}/docs")
    print(f"========================================================\n")

    uvicorn.run("main:app", host=host, port=port, reload=reload)
