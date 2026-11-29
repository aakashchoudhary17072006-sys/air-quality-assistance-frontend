"""
Models Package Initialization.
Exports schemas for health, AQI, weather, and AI assistant endpoints.
"""

from models.aqi_model import HealthResponse, AQIResponse
from models.weather_model import WeatherResponse, ForecastDay
from models.city_model import CityLocation, CitySearchResponse
from models.assistant_model import (
    ChatTelemetryContext,
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantStatusResponse
)

__all__ = [
    "HealthResponse",
    "AQIResponse",
    "WeatherResponse",
    "ForecastDay",
    "CityLocation",
    "CitySearchResponse",
    "ChatTelemetryContext",
    "AssistantChatRequest",
    "AssistantChatResponse",
    "AssistantStatusResponse",
]
