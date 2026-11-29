"""
Pydantic Schemas for Database Operations (Search History & Favorite Cities).
"""

from pydantic import BaseModel, Field
from typing import Optional, List


class SearchHistoryCreate(BaseModel):
    """Payload to record a city search into history."""
    query: str = Field(..., min_length=1, description="Original query typed by user")
    city_name: str = Field(..., min_length=1, description="Resolved city name")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude")
    country: Optional[str] = Field(default=None, description="Country name")
    aqi: Optional[int] = Field(default=None, ge=0, description="AQI score at time of search")
    category: Optional[str] = Field(default=None, description="AQI category label")


class SearchHistoryItem(BaseModel):
    """Single search history record."""
    id: int
    query: str
    city_name: str
    country: Optional[str] = None
    latitude: float
    longitude: float
    aqi: Optional[int] = None
    category: Optional[str] = None
    created_at: str


class SearchHistoryResponse(BaseModel):
    """List of search history records."""
    count: int
    items: List[SearchHistoryItem]


class FavoriteCityCreate(BaseModel):
    """Payload to save a favorite city."""
    city_name: str = Field(..., min_length=1, description="City name")
    latitude: float = Field(..., ge=-90.0, le=90.0, description="Latitude")
    longitude: float = Field(..., ge=-180.0, le=180.0, description="Longitude")
    country: Optional[str] = Field(default=None, description="Country name")
    notes: Optional[str] = Field(default=None, max_length=200, description="Optional personal notes")


class FavoriteCityItem(BaseModel):
    """Single favorite city record."""
    id: int
    city_name: str
    country: Optional[str] = None
    latitude: float
    longitude: float
    notes: Optional[str] = None
    created_at: str


class FavoriteCitiesResponse(BaseModel):
    """List of user's favorite cities."""
    count: int
    favorites: List[FavoriteCityItem]


class ActionStatusResponse(BaseModel):
    """Generic confirmation response."""
    success: bool
    message: str
