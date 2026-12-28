from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.models import Conversation
from app.db.session import get_db
from app.schemas.conversation import ConversationCreate, ConversationDetail, ConversationOut

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.get("", response_model=list[ConversationOut])
def list_conversations(db: Session = Depends(get_db)) -> list[Conversation]:
    stmt = (
        select(Conversation)
        .where(Conversation.user_id == "local")
        .order_by(Conversation.created_at.desc())
    )
    return list(db.scalars(stmt))


@router.post("", response_model=ConversationOut, status_code=201)
def create_conversation(
    payload: ConversationCreate | None = None,
    db: Session = Depends(get_db),
) -> Conversation:
    title = "New chat"
    if payload and payload.title:
        title = payload.title.strip() or "New chat"

    conversation = Conversation(user_id="local", title=title)
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get("/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: str, db: Session = Depends(get_db)) -> Conversation:
    stmt = (
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation_id, Conversation.user_id == "local")
    )
    conversation = db.scalars(stmt).first()
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation
