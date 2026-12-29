from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)
    conversation_id: str | None = None
    model: str | None = None


class TokenEvent(BaseModel):
    text: str


class MetaEvent(BaseModel):
    conversation_id: str
    model: str


class DoneEvent(BaseModel):
    conversation_id: str
    model: str


class ErrorEvent(BaseModel):
    message: str
    conversation_id: str
