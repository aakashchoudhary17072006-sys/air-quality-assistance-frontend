"""
Weather API Routes.
Endpoints for retrieving real-time atmospheric observations and 5-day forecasts
using geographic coordinates (Open-Meteo Weather API) or city name.
"""

from fastapi import APIRouter, Path, Query
from typing import Optional
from models.weather_model import WeatherResponse
from services.weather_service import WeatherService

router = APIRouter(prefix="/api/weather", tags=["Weather"])


@router.get("", response_model=WeatherResponse, summary="Get Live Weather by Coordinates")
@router.get("/coordinates", response_model=WeatherResponse, summary="Get Live Weather by Coordinates (Alias)")
@router.get("/current", response_model=WeatherResponse, summary="Get Current Live Weather (Alias)")
@router.get("/forecast", response_model=WeatherResponse, summary="Get Weather Forecast (Alias)")
async def get_weather_by_coordinates(
    latitude: float = Query(
        ...,
        ge=-90.0,
        le=90.0,
        description="Geographic latitude coordinate (-90.0 to 90.0)",
        examples=[28.65195]
    ),
    longitude: float = Query(
        ...,
        ge=-180.0,
        le=180.0,
        description="Geographic longitude coordinate (-180.0 to 180.0)",
        examples=[77.23149]
    ),
    city: Optional[str] = Query(
        default=None,
        description="Optional city or municipality label for display",
        examples=["Delhi"]
    )
) -> WeatherResponse:
    """
    Fetches real-time atmospheric observations and 5-day weather forecast.
    Accepts latitude and longitude coordinates.
    """
    return await WeatherService.get_weather_by_coordinates(
        latitude=latitude,
        longitude=longitude,
        city=city
    )


@router.get("/city/{city}", response_model=WeatherResponse, summary="Retrieve Weather by City Name (Alias)")
@router.get("/{city}", response_model=WeatherResponse, summary="Retrieve Weather by City Name")
async def get_city_weather(
    city: str = Path(..., description="Name of the target city", examples=["Haryana"]),
    condition: str = Query(default="sunny", description="Optional simulated condition override ('sunny', 'cloudy', 'rainy')")
) -> WeatherResponse:
    """
    Retrieves weather information for a specified city name.
    Attempts live geocoding & Open-Meteo live observation first; falls back to calibrated profile.
    """
    return await WeatherService.get_weather_by_city(city, condition=condition)
