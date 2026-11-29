"""
Pydantic Data Models for City Geocoding & Search Endpoints.
Defines schemas for real-time location resolution via the Open-Meteo Geocoding API.
"""

from pydantic import BaseModel, Field
from typing import List, Optional


class CityLocation(BaseModel):
    """
    Schema for an individual geocoded city/location.
    Contains real coordinates and country details returned by Open-Meteo.
    """
    name: str = Field(..., description="Name of the city or municipality", examples=["Paris"])
    country: Optional[str] = Field(default=None, description="Country name", examples=["France"])
    latitude: float = Field(..., description="Geographic latitude coordinate", examples=[48.85341])
    longitude: float = Field(..., description="Geographic longitude coordinate", examples=[2.3488])
    country_code: Optional[str] = Field(default=None, description="Two-letter ISO country code", examples=["FR"])
    admin1: Optional[str] = Field(default=None, description="Primary administrative subdivision (state or province)", examples=["Île-de-France"])
    timezone: Optional[str] = Field(default=None, description="Local timezone string", examples=["Europe/Paris"])


class CitySearchResponse(BaseModel):
    """
    Schema for the city search API response.
    Returns the search query, total matches found, and list of resolved locations.
    """
    query: str = Field(..., description="Search term queried by user", examples=["Paris"])
    count: int = Field(..., description="Total number of matching locations found", examples=[1])
    results: List[CityLocation] = Field(default_factory=list, description="List of resolved geographic locations")
