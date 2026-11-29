"""
Pydantic Schemas for AI Assistant & Gemini Integration.
Defines strict data contracts for chat requests, telemetry context, and responses.
"""

from pydantic import BaseModel, Field, model_validator
from typing import Optional


class ChatTelemetryContext(BaseModel):
    """
    Environmental telemetry payload passed from the frontend (Open-Meteo readings).
    Allows Gemini AI to ground its answers in real-time air quality & weather.
    """
    city: Optional[str] = Field(default=None, description="Active city or municipality name", examples=["Paris, France"])
    aqi: Optional[int] = Field(default=None, description="Current Air Quality Index (0-500+)", examples=[42])
    category: Optional[str] = Field(default=None, description="AQI category label", examples=["Good"])
    pm25: Optional[float] = Field(default=None, description="Real PM2.5 in µg/m³", examples=[8.4])
    pm10: Optional[float] = Field(default=None, description="Real PM10 in µg/m³", examples=[12.1])
    temp: Optional[float] = Field(default=None, description="Ambient temperature in °C", examples=[18.0])
    humidity: Optional[float] = Field(default=None, description="Relative humidity percentage", examples=[65.0])
    wind_speed: Optional[float] = Field(default=None, description="Wind speed in km/h", examples=[14.0])
    condition: Optional[str] = Field(default=None, description="Current weather condition", examples=["Partly Cloudy"])
    is_live: Optional[bool] = Field(default=False, description="Whether data is from live Open-Meteo sensors")


class AssistantChatRequest(BaseModel):
    """
    User chat message and current atmospheric context.
    Accepts 'prompt', 'message', or 'query' field for maximum client compatibility.
    """
    prompt: Optional[str] = Field(default=None, description="User natural language question", examples=["Is it safe for children to play outside right now?"])
    message: Optional[str] = Field(default=None, description="Message alias for user question")
    query: Optional[str] = Field(default=None, description="Query alias for user question")
    history: Optional[list] = Field(default=None, description="Optional conversational history")
    context: Optional[ChatTelemetryContext] = Field(default=None, description="Active location and environmental readings")

    @model_validator(mode="before")
    @classmethod
    def validate_prompt(cls, values):
        if isinstance(values, dict):
            prompt = values.get("prompt")
            message = values.get("message")
            query = values.get("query")
            text = prompt or message or query
            if text is None or not str(text).strip():
                raise ValueError("Prompt cannot be empty")
        return values

    def get_prompt_text(self) -> str:
        return (self.prompt or self.message or self.query or "What is the current air quality and health guidance?").strip()


class AssistantChatResponse(BaseModel):
    """
    Assistant reply produced by Gemini AI or backend service.
    """
    reply: str = Field(..., description="Generated markdown/text response")
    response: Optional[str] = Field(default=None, description="Alias matching reply for client compatibility")
    data: Optional[dict] = Field(default=None, description="Wrapped data object for legacy clients")
    model: str = Field(..., description="Model identifier used", examples=["gemini-2.0-flash"])
    status: str = Field(default="success", description="Response status (success, key_missing, error)")
    is_live_data_used: bool = Field(default=False, description="Whether active telemetry was incorporated")
    disclaimer: str = Field(
        default="Advisory Notice: This guidance is based on environmental and atmospheric data for general awareness and does not substitute for clinical medical diagnosis. Consult a physician for persistent respiratory symptoms.",
        description="Standard environmental advisory notice"
    )


class AssistantStatusResponse(BaseModel):
    """
    Status of the Gemini AI integration.
    """
    status: str = Field(..., examples=["configured", "key_missing"])
    gemini_configured: bool = Field(..., description="Whether GEMINI_API_KEY is present in environment")
    model: str = Field(..., examples=["gemini-2.0-flash"])
    message: str = Field(..., description="User guidance message")
