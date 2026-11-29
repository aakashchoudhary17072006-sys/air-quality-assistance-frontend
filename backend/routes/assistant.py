"""
AI Assistant API Routes.
Endpoints for communicating with the Gemini AI environmental advisor.
Supports chat queries with atmospheric grounding and configuration status checks.
"""

from fastapi import APIRouter, status
from models.assistant_model import (
    AssistantChatRequest,
    AssistantChatResponse,
    AssistantStatusResponse
)
from services.gemini_service import GeminiService

router = APIRouter(prefix="/api/assistant", tags=["AI Assistant"])


@router.get(
    "/status",
    response_model=AssistantStatusResponse,
    summary="Check Gemini AI Configuration Status"
)
async def get_assistant_status() -> AssistantStatusResponse:
    """
    Returns whether the Gemini API key is configured in the backend environment
    and reports the active model name.
    """
    return GeminiService.get_status()


@router.post(
    "/chat",
    response_model=AssistantChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Query Gemini AI Environmental Assistant"
)
@router.post(
    "/message",
    response_model=AssistantChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Query Gemini AI Environmental Assistant (Alias)"
)
@router.post(
    "/query",
    response_model=AssistantChatResponse,
    status_code=status.HTTP_200_OK,
    summary="Query Gemini AI Environmental Assistant (Alias)"
)
async def chat_with_assistant(request: AssistantChatRequest) -> AssistantChatResponse:
    """
    Sends user query and atmospheric context to Google Gemini AI.
    Returns grounded answers, demographic-specific precautions (Children, Adults, Seniors),
    and environmental guidance based on real Open-Meteo telemetry.
    """
    return await GeminiService.generate_response(request)
