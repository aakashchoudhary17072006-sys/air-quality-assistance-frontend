"""
Air Quality API Routes.
Endpoints for retrieving real-time particulate counts, gaseous concentrations,
and health advisories using geographic coordinates (Open-Meteo Air Quality API) or city name.
"""

from fastapi import APIRouter, Path, Query, HTTPException
from typing import Optional
from models.aqi_model import (
    AQIResponse,
    GlobalRankingsResponse,
    HistoricalAQIResponse,
    CityCompareRequest,
    CityComparisonResponse,
    StateAQIResponse,
    StateListResponse
)
from services.aqi_service import AQIService

router = APIRouter(prefix="/api/aqi", tags=["Air Quality"])


@router.get("/states", response_model=StateListResponse, summary="List Supported Indian States and UTs")
async def get_supported_states() -> StateListResponse:
    """Returns the list of all supported Indian States and Union Territories for regional monitoring."""
    return AQIService.get_supported_states()


@router.get("/state/{state_name}", response_model=StateAQIResponse, summary="Get State-wise Air Quality Summary by Path")
async def get_state_aqi_by_path(
    state_name: str = Path(..., description="Name of the Indian State or UT", examples=["Haryana"])
) -> StateAQIResponse:
    """
    Retrieves synthesized state-level air quality telemetry aggregating multiple monitoring locations.
    Calculates average AQI, regional range (cleanest to most polluted), PM2.5, PM10, and individual station breakdowns.
    """
    return await AQIService.get_state_aqi(state_name)


@router.get("/state", response_model=StateAQIResponse, summary="Get State-wise Air Quality Summary by Query")
async def get_state_aqi_by_query(
    name: str = Query(..., description="State name query parameter", examples=["Haryana"])
) -> StateAQIResponse:
    """
    Retrieves synthesized state-level air quality telemetry by query parameter (e.g. /api/aqi/state?name=Haryana).
    """
    return await AQIService.get_state_aqi(name)


@router.get("/rankings", response_model=GlobalRankingsResponse, summary="Get Global Cleanest and Most Polluted Cities")
async def get_global_rankings(
    top_n: int = Query(default=5, ge=3, le=8, description="Number of cities in each tier")
) -> GlobalRankingsResponse:
    """
    Returns the real-time cleanest and most polluted cities globally,
    derived from real Open-Meteo atmospheric telemetry and cached to conserve quota.
    """
    return await AQIService.get_global_rankings(top_n=top_n)


@router.get("/historical", response_model=HistoricalAQIResponse, summary="Get Historical and Seasonal Air Quality Data")
async def get_historical_aqi(
    latitude: float = Query(..., ge=-90.0, le=90.0, description="Latitude coordinate"),
    longitude: float = Query(..., ge=-180.0, le=180.0, description="Longitude coordinate"),
    city: Optional[str] = Query(default=None, description="City label"),
    days: int = Query(default=30, ge=7, le=92, description="Days of historical telemetry (7 to 92 days)")
) -> HistoricalAQIResponse:
    """
    Retrieves real past atmospheric observations from the Copernicus CAMS model via Open-Meteo.
    Provides daily aggregated trends, 24-hour diurnal patterns, cleanest vs peak pollution days, and seasonal analytics.
    """
    return await AQIService.get_historical_aqi(
        latitude=latitude,
        longitude=longitude,
        city=city,
        days=days
    )


@router.post("/compare", response_model=CityComparisonResponse, summary="Compare Air Quality Between Multiple Cities")
async def compare_cities(request: CityCompareRequest) -> CityComparisonResponse:
    """
    Concurrently fetches live telemetry and compares air quality, particulates,
    and weather for 2 to 5 selected cities. Generates delta comparisons and demographic guidance.
    """
    return await AQIService.compare_cities(request)


@router.get("", response_model=AQIResponse, summary="Get Live Air Quality by Coordinates")
@router.get("/coordinates", response_model=AQIResponse, summary="Get Live Air Quality by Coordinates (Alias)")
async def get_aqi_by_coordinates(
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
) -> AQIResponse:
    """
    Fetches real-time Air Quality metrics (PM2.5, PM10, NO2, SO2, CO, Ozone, European AQI, US AQI).
    Accepts latitude and longitude coordinates.
    """
    return await AQIService.get_aqi_by_coordinates(
        latitude=latitude,
        longitude=longitude,
        city=city
    )


@router.get("/city/{city}", response_model=AQIResponse, summary="Retrieve AQI by City Name (Alias)")
@router.get("/{city}", response_model=AQIResponse, summary="Retrieve AQI by City Name")
async def get_city_aqi(
    city: str = Path(..., description="Name of the municipality or station", examples=["Haryana"])
) -> AQIResponse:
    """
    Retrieves the Air Quality Index (AQI), PM2.5, PM10, and health recommendation
    for a specified city or state.
    """
    return await AQIService.get_aqi_by_city(city)
