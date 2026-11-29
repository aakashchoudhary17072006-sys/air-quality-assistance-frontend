"""
Routes Package Initialization.
Aggregates and exports all API sub-routers.
"""

from routes.health import router as health_router
from routes.aqi import router as aqi_router
from routes.weather import router as weather_router
from routes.city import router as city_router
from routes.assistant import router as assistant_router
from routes.history import router as history_router
from routes.travel import router as travel_router

__all__ = [
    "health_router",
    "aqi_router",
    "weather_router",
    "city_router",
    "assistant_router",
    "history_router",
    "travel_router",
]
