"""
Health Check Route.
Provides system liveness and diagnostic verification for frontend connectivity.
"""

from fastapi import APIRouter
from datetime import datetime, timezone
from models.aqi_model import HealthResponse

router = APIRouter(prefix="/api", tags=["Health Diagnostics"])


@router.get("/health", response_model=HealthResponse, summary="Backend Service Health Check")
async def health_check() -> HealthResponse:
    """
    Returns service health status, server timestamp, and API version.
    Used by the frontend to confirm backend connectivity and latency.
    """
    return HealthResponse(
        status="success",
        message="Urban Air Quality Assistance Backend is running",
        timestamp=datetime.now(timezone.utc).isoformat(),
        version="1.0.0"
    )
