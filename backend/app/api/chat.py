from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.agent import resolve_model, run_agent

router = APIRouter(tags=["chat"])


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    if not settings.groq_api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is missing")

    model_name = resolve_model(payload.model)
    try:
        reply = run_agent(payload.message, model_name)
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Chat model request failed") from exc

    return ChatResponse(reply=reply, model=model_name)
