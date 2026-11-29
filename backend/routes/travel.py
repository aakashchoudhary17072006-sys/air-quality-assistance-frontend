"""
Family Travel Safety Advisor Router.
Exposes endpoints for generating travel environmental risk reports grounded in real Open-Meteo telemetry.
"""

from fastapi import APIRouter
from models.travel_model import TravelAdvisorRequest, TravelSafetyReportResponse
from services.travel_service import TravelService

router = APIRouter(prefix="/api/travel", tags=["Family Travel Safety Advisor"])


@router.post("/advisor", response_model=TravelSafetyReportResponse, summary="Generate Family Travel Safety Report")
async def generate_travel_report(request: TravelAdvisorRequest) -> TravelSafetyReportResponse:
    """
    Evaluates destination real-time air quality and weather telemetry to synthesize
    separate preventive guidance for children, adults, senior citizens, and travelers with respiratory sensitivities.
    Includes outdoor activity planning, packing checklists, and departure comparison.
    """
    return await TravelService.generate_report(request)
