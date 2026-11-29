"""
Pydantic Schemas for Family Air Safety Travel Advisor.
"""

from pydantic import BaseModel, Field
from typing import Optional, List


class TravelAdvisorRequest(BaseModel):
    """Payload to generate a comprehensive family travel safety advisory."""
    destination_city: Optional[str] = Field(default=None, description="Target travel destination")
    destination: Optional[str] = Field(default=None, description="Alias for destination_city")
    city: Optional[str] = Field(default=None, description="Alias for destination_city")
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    travel_month: str = Field(default="Current Month", description="Planned travel month")
    trip_duration_days: int = Field(default=7, ge=1, le=90, description="Trip length in days")
    has_children: bool = Field(default=True, description="Family includes infants/children")
    has_adults: bool = Field(default=True, description="Family includes adults/chaperones")
    has_seniors: bool = Field(default=False, description="Family includes senior citizens (65+)")
    has_respiratory_sensitivities: bool = Field(default=False, description="History of asthma/allergies")
    family_members: Optional[List[str]] = Field(default=None, description="Optional list of member types ('children', 'adults', 'seniors')")
    origin_city: Optional[str] = Field(default=None, description="Optional departure location for comparison")
    origin_latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    origin_longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)


class AgeGroupGuidance(BaseModel):
    """Specific recommendations tailored to a single demographic age bracket."""
    group_name: str
    risk_level: str
    vulnerability_summary: str
    actionable_precautions: List[str]


class OutdoorActivityPlan(BaseModel):
    """Outdoor recreation planning based on destination air quality & weather."""
    suitability: str
    best_hours: List[str]
    caution_hours: List[str]
    suggested_activities: List[str]
    activities_to_curtail: List[str]


class TravelSafetyReportResponse(BaseModel):
    """Full travel report returned by the advisor endpoint."""
    destination_city: str
    destination_country: Optional[str] = None
    latitude: float
    longitude: float
    travel_month: str
    trip_duration_days: int
    current_aqi: int
    aqi_category: str
    badge_class: str
    pm25: float
    pm10: float
    temperature: Optional[float] = None
    weather_condition: Optional[str] = None
    wind_speed: Optional[float] = None
    age_group_advice: List[AgeGroupGuidance]
    outdoor_plan: OutdoorActivityPlan
    packing_checklist: List[str]
    origin_comparison: Optional[str] = None
    is_live_data: bool = True
    generated_at: str
    medical_disclaimer: str = (
        "Advisory Notice: This guidance is based on atmospheric telemetry and general environmental science. "
        "It does not constitute personalized clinical medical diagnosis or future weather guarantees. "
        "Travelers with chronic respiratory or cardiovascular conditions should consult their physician before departure."
    )
