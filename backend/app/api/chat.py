import logging
from collections.abc import Iterable

from fastapi import APIRouter, HTTPException
from fastapi.sse import EventSourceResponse, ServerSentEvent

from app.core.config import settings
from app.db.session import SessionLocal
from app.schemas.chat import ChatRequest, DoneEvent, ErrorEvent, MetaEvent, TokenEvent
from app.services.agent import resolve_model, stream_agent
from app.services.memory import (
    get_or_create_conversation,
    load_history,
    maybe_set_title,
    save_message,
)

logger = logging.getLogger(__name__)

router = APIRouter(tags=["chat"])


@router.post("/chat", response_class=EventSourceResponse, response_model=None)
def chat(payload: ChatRequest) -> Iterable[ServerSentEvent]:
    if not settings.groq_api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is missing")

    db = SessionLocal()
    try:
        try:
            conversation = get_or_create_conversation(db, payload.conversation_id)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Conversation not found") from exc

        history = load_history(conversation)
        maybe_set_title(conversation, payload.message)
        save_message(db, conversation, "user", payload.message)
        model_name = resolve_model(payload.model)
        conversation_id = conversation.id

        yield ServerSentEvent(
            event="meta",
            data=MetaEvent(conversation_id=conversation_id, model=model_name),
        )

        parts: list[str] = []
        try:
            for text in stream_agent(history, payload.message, model_name, conversation_id):
                parts.append(text)
                yield ServerSentEvent(event="token", data=TokenEvent(text=text))

            save_message(db, conversation, "assistant", "".join(parts))
            yield ServerSentEvent(
                event="done",
                data=DoneEvent(conversation_id=conversation_id, model=model_name),
            )
        except Exception:
            logger.exception("Chat generation failed for conversation %s", conversation_id)
            yield ServerSentEvent(
                event="error",
                data=ErrorEvent(
                    message="Chat generation failed",
                    conversation_id=conversation_id,
                ),
            )
    finally:
        db.close()
