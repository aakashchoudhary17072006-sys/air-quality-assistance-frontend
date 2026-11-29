"""
Pydantic Data Models for Air Quality and Health Check Endpoints.
Defines schemas for real-time particulate telemetry, gaseous concentrations,
European AQI, US AQI, and health guidance via the Open-Meteo Air Quality API.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Union


class HealthResponse(BaseModel):
    """
    Schema for system health check status.
    Returned by the /api/health endpoint.
    """
    status: str = Field(..., description="Service health status", examples=["success"])
    message: str = Field(..., description="Human-readable status summary", examples=["Urban Air Quality Assistance Backend is running"])
    timestamp: str = Field(..., description="ISO 8601 server timestamp")
    version: str = Field(default="1.0.0", description="Backend API service version")


class AQIResponse(BaseModel):
    """
    Schema for Air Quality Index (AQI) reports.
    Contains live telemetry resolved from the Open-Meteo Air Quality API.
    """
    city: str = Field(default="Coordinates Location", description="Target municipality or station name", examples=["Paris"])
    latitude: Optional[float] = Field(default=None, description="Geographic latitude coordinate", examples=[48.8534])
    longitude: Optional[float] = Field(default=None, description="Geographic longitude coordinate", examples=[2.3488])
    aqi: int = Field(..., description="Primary Air Quality Index value", examples=[64])
    category: str = Field(..., description="Standard AQI category (Good, Satisfactory, Moderate, Poor, Very Poor)", examples=["Satisfactory"])
    badge_class: str = Field(..., description="UI badge CSS class mapping", examples=["status-satisfactory"])
    
    # Particulate Matter (PM2.5 & PM10)
    pm25: float = Field(..., description="Fine particulate matter PM2.5 in µg/m³", examples=[10.7])
    pm10: float = Field(..., description="Coarse particulate matter PM10 in µg/m³", examples=[12.3])
    
    # Gaseous Pollutants
    no2: Optional[float] = Field(default=None, description="Nitrogen dioxide (NO2) concentration in µg/m³", examples=[32.3])
    so2: Optional[float] = Field(default=None, description="Sulphur dioxide (SO2) concentration in µg/m³", examples=[2.5])
    co: Optional[float] = Field(default=None, description="Carbon monoxide (CO) concentration in µg/m³", examples=[283.0])
    ozone: Optional[float] = Field(default=None, description="Ozone (O3) concentration in µg/m³", examples=[28.0])
    
    # Standardized International Indices
    european_aqi: Optional[int] = Field(default=None, description="European Air Quality Index (EAQI)", examples=[44])
    us_aqi: Optional[int] = Field(default=None, description="United States Air Quality Index (USAQI)", examples=[64])
    
    health_recommendation: str = Field(..., description="Actionable health and activity guidance")
    is_demo: bool = Field(default=False, description="Indicates whether data is simulated demo or live sensor data")
    timestamp: str = Field(..., description="Reading generation timestamp")


# ------------------------------------------------------------------------------
# Global Rankings Schemas
# ------------------------------------------------------------------------------

class RankedCityItem(BaseModel):
    """Single city item in global cleanliness or pollution rankings."""
    city: str
    country: str
    latitude: float
    longitude: float
    aqi: int
    category: str
    badge_class: str
    pm25: float
    pm10: float


class GlobalRankingsResponse(BaseModel):
    """Real-time global cleanest and most polluted cities ranking."""
    cleanest: list[RankedCityItem]
    most_polluted: list[RankedCityItem]
    total_analyzed: int
    data_source: str
    last_updated: str


# ------------------------------------------------------------------------------
# Historical & Seasonal Telemetry Schemas
# ------------------------------------------------------------------------------

class HistoricalDataPoint(BaseModel):
    """Aggregated daily air quality observation."""
    date: str
    aqi: int
    pm25: float
    pm10: float
    category: str
    badge_class: str


class DiurnalHourPoint(BaseModel):
    """Average pollution level by hour of day (0-23 UTC/Local)."""
    hour: int
    avg_aqi: int
    avg_pm25: float


class HistoricalAQIResponse(BaseModel):
    """Historical air quality observations and seasonal analysis."""
    city: str
    latitude: float
    longitude: float
    days_analyzed: int
    daily_trend: list[HistoricalDataPoint]
    diurnal_pattern: list[DiurnalHourPoint]
    cleanest_day: Optional[str] = None
    highest_pollution_day: Optional[str] = None
    avg_aqi: int
    avg_pm25: float
    summary: str
    data_source: str


# ------------------------------------------------------------------------------
# Multi-City Comparison Schemas
# ------------------------------------------------------------------------------

class CityCompareRequestItem(BaseModel):
    """City entry in comparison request."""
    city: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class CityCompareRequest(BaseModel):
    """Payload to compare multiple cities."""
    cities: list[Union[CityCompareRequestItem, str]] = Field(..., min_length=2, max_length=5)


class CityComparisonItem(BaseModel):
    """Detailed side-by-side metric snapshot for a single compared city."""
    city: str
    country: Optional[str] = None
    latitude: float
    longitude: float
    aqi: int
    category: str
    badge_class: str
    pm25: float
    pm10: float
    temp: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    condition: Optional[str] = None
    health_advice: str


class CityComparisonResponse(BaseModel):
    """Side-by-side comparison results."""
    cities: list[CityComparisonItem]
    cleanest_city: str
    most_polluted_city: str
    aqi_difference: int
    comparison_summary: str
    outdoor_activity_recommendation: str
    children_advice: str
    seniors_advice: str


# ------------------------------------------------------------------------------
# State-wise AQI Schemas
# ------------------------------------------------------------------------------

class StateStationAQI(BaseModel):
    """Air quality metrics for an individual monitoring station within a state."""
    name: str = Field(..., description="Monitoring location / station name within the state")
    latitude: float
    longitude: float
    aqi: int
    category: str
    badge_class: str
    pm25: float
    pm10: float
    no2: Optional[float] = None
    so2: Optional[float] = None
    co: Optional[float] = None
    ozone: Optional[float] = None


class StateAQIResponse(BaseModel):
    """Synthesized state-level air quality report aggregating multiple monitoring locations."""
    state_name: str = Field(..., description="Name of the Indian State or Union Territory")
    state_code: Optional[str] = Field(default=None, description="State abbreviation code")
    overall_aqi: int = Field(..., description="Mathematically averaged AQI across all reporting stations in state")
    category: str = Field(..., description="Statewide AQI category")
    badge_class: str = Field(..., description="CSS badge class for statewide category")
    min_aqi: int = Field(..., description="Lowest AQI recorded in the state")
    max_aqi: int = Field(..., description="Highest AQI recorded in the state")
    cleanest_location: str = Field(..., description="Station with the lowest pollution in state")
    most_polluted_location: str = Field(..., description="Station with the highest pollution in state")
    stations_count: int = Field(..., description="Number of geographical monitoring stations synthesized")
    summary_explanation: str = Field(..., description="Clear explanation of the statewide multi-station aggregation")
    health_advisory: str = Field(..., description="Health advisory calibrated to statewide average and peak risks")
    average_pm25: float = Field(..., description="Average PM2.5 in µg/m³ across reporting stations")
    average_pm10: float = Field(..., description="Average PM10 in µg/m³ across reporting stations")
    average_no2: Optional[float] = None
    average_so2: Optional[float] = None
    average_co: Optional[float] = None
    average_ozone: Optional[float] = None
    stations: list[StateStationAQI] = Field(..., description="Individual station telemetry snapshots")
    data_source: str = Field(default="Open-Meteo Air Quality Telemetry Grid (Copernicus CAMS Model)")
    timestamp: str = Field(..., description="ISO 8601 reading timestamp")


class StateListResponse(BaseModel):
    """List of supported Indian States and Union Territories."""
    states: list[str] = Field(..., description="Supported Indian State and UT names")
    count: int = Field(..., description="Total count of supported states")

