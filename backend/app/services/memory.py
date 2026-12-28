from langchain.messages import AIMessage, HumanMessage
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Conversation, Message

DEFAULT_TITLE = "New chat"
TITLE_MAX_LENGTH = 60


def get_or_create_conversation(db: Session, conversation_id: str | None) -> Conversation:
    if conversation_id:
        stmt = (
            select(Conversation)
            .options(selectinload(Conversation.messages))
            .where(Conversation.id == conversation_id, Conversation.user_id == "local")
        )
        conversation = db.scalars(stmt).first()
        if conversation is None:
            raise ValueError("Conversation not found")
        return conversation

    conversation = Conversation(user_id="local", title=DEFAULT_TITLE)
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


def load_history(conversation: Conversation) -> list[HumanMessage | AIMessage]:
    history: list[HumanMessage | AIMessage] = []
    for message in conversation.messages:
        if message.role == "user":
            history.append(HumanMessage(content=message.content))
        elif message.role == "assistant":
            history.append(AIMessage(content=message.content))
    return history


def maybe_set_title(conversation: Conversation, first_user_message: str) -> None:
    if conversation.messages:
        return
    if conversation.title and conversation.title != DEFAULT_TITLE:
        return
    title = first_user_message.strip()[:TITLE_MAX_LENGTH]
    conversation.title = title or DEFAULT_TITLE


def save_message(db: Session, conversation: Conversation, role: str, content: str) -> Message:
    message = Message(conversation_id=conversation.id, role=role, content=content)
    db.add(message)
    db.commit()
    db.refresh(message)
    return message
