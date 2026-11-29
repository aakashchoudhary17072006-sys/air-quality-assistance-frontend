"""
City Geocoding & Search API Routes.
Endpoints for searching cities and resolving real coordinates (latitude, longitude, country)
via the Open-Meteo Geocoding API.
"""

from typing import Optional
from fastapi import APIRouter, Query, HTTPException
from models.city_model import CitySearchResponse
from models.aqi_model import CityCompareRequest, CityComparisonResponse
from services.geocoding_service import GeocodingService
from services.aqi_service import AQIService

router = APIRouter(prefix="/api/city", tags=["City Geocoding & Search"])


@router.post("/compare", response_model=CityComparisonResponse, summary="Compare Multiple Cities Side-by-Side")
async def compare_cities(request: CityCompareRequest) -> CityComparisonResponse:
    """
    Compares live air quality, particulates, and weather between 2 to 5 worldwide cities.
    """
    return await AQIService.compare_cities(request)


@router.get("/search", response_model=CitySearchResponse, summary="Search Cities by Name")
@router.get("", response_model=CitySearchResponse, summary="Search Cities by Name (Alias)")
async def search_city(
    name: str = Query(..., description="City name to search"),
    count: int = Query(default=5, ge=1, le=20, description="Max search results")
) -> CitySearchResponse:
    """
    Searches for supported cities by name using live Open-Meteo Geocoding API with local fallback.
    """
    clean_name = name.strip()
    if len(clean_name) == 0:
        raise HTTPException(status_code=400, detail="City name cannot be empty")
    if len(clean_name) < 2:
        raise HTTPException(status_code=400, detail="City name is too short (minimum 2 characters)")
    return await GeocodingService.search_city(city_name=clean_name, count=count)


@router.get("/{name}", response_model=CitySearchResponse, summary="Search City by Path Parameter")
async def search_city_by_path(
    name: str,
    count: int = Query(default=5, ge=1, le=20)
) -> CitySearchResponse:
    """
    Searches for city by path parameter (e.g. /api/city/Haryana).
    """
    return await GeocodingService.search_city(city_name=name, count=count)
