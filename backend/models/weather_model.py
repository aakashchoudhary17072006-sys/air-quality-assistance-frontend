"""
Pydantic Data Models for Weather and Forecast Endpoints.
Defines schemas for real-time atmospheric telemetry and meteorological forecasting
via the Open-Meteo Weather API.
"""

from pydantic import BaseModel, Field
from typing import List, Optional


class ForecastDay(BaseModel):
    """
    Schema for a single day in the multi-day meteorological forecast.
    """
    day: str = Field(..., description="Day label (e.g. 'Tue (Today)', 'Wed')", examples=["Tue (Today)"])
    date: Optional[str] = Field(default=None, description="Calendar date (YYYY-MM-DD)", examples=["2026-11-24"])
    condition: str = Field(..., description="Weather condition description", examples=["Partly Cloudy"])
    icon: str = Field(..., description="Icon identifier ('sun', 'cloud', 'rain', 'cloud-sun', 'snow')", examples=["cloud-sun"])
    high: float = Field(..., description="Expected daytime high temperature in °C", examples=[22.5])
    low: float = Field(..., description="Expected night low temperature in °C", examples=[14.0])
    predicted_aqi: Optional[int] = Field(default=None, description="Forecasted ambient AQI index (optional)", examples=[45])
    aqi_status: Optional[str] = Field(default=None, description="Forecasted AQI category status (optional)", examples=["Good"])


class WeatherResponse(BaseModel):
    """
    Schema for real-time weather observations and 5-day forecast.
    Contains telemetry resolved from the Open-Meteo Weather API.
    """
    city: str = Field(default="Coordinates Location", description="Target municipality or location label", examples=["Paris"])
    latitude: Optional[float] = Field(default=None, description="Geographic latitude coordinate", examples=[48.8534])
    longitude: Optional[float] = Field(default=None, description="Geographic longitude coordinate", examples=[2.3488])
    temp: float = Field(..., description="Current ambient temperature in °C", examples=[18.5])
    feels_like: float = Field(..., description="Apparent feels-like temperature in °C", examples=[17.8])
    humidity: int = Field(..., description="Relative atmospheric humidity percentage (0-100%)", examples=[65])
    wind_speed: float = Field(..., description="Wind speed in km/h", examples=[14.2])
    wind_dir: str = Field(..., description="Compass wind direction (e.g. 'NE', 'SW', 'ESE')", examples=["ESE"])
    wind_direction_deg: Optional[int] = Field(default=None, description="Wind direction in degrees (0-360)", examples=[110])
    visibility: float = Field(..., description="Horizontal visibility in kilometers", examples=[24.0])
    pressure: float = Field(..., description="Barometric surface pressure in hPa", examples=[1012.5])
    condition_key: str = Field(..., description="Condition key ('sunny', 'cloudy', 'rainy')", examples=["cloudy"])
    condition_title: str = Field(..., description="Descriptive condition title", examples=["Partly Cloudy"])
    summary: str = Field(..., description="Meteorological synopsis and comfort summary", examples=["Favorable weather conditions."])
    forecast: List[ForecastDay] = Field(default_factory=list, description="5-day meteorological forecast array")
    is_demo: bool = Field(default=False, description="Indicates whether data is simulated demo or live telemetry")
    timestamp: str = Field(..., description="Reading generation timestamp")
