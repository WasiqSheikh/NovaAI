import logging

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Document
from app.db.session import get_db
from app.schemas.document import DocumentOut
from app.services.rag import (
    DocumentDeleteError,
    UnsupportedDocumentType,
    delete_document,
    ingest_document,
    validate_filename,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db)) -> list[Document]:
    stmt = select(Document).order_by(Document.created_at.desc())
    return list(db.scalars(stmt))


@router.post("", response_model=DocumentOut, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> Document:
    try:
        validate_filename(file.filename)
    except UnsupportedDocumentType as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if not settings.google_api_key:
        raise HTTPException(status_code=500, detail="GOOGLE_API_KEY is missing")

    data = await file.read()
    try:
        return ingest_document(db, file.filename or "", file.content_type or "", data)
    except UnsupportedDocumentType as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.delete("/{document_id}", status_code=204)
def remove_document(document_id: str, db: Session = Depends(get_db)) -> Response:
    try:
        delete_document(db, document_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Document not found") from exc
    except DocumentDeleteError as exc:
        logger.exception("Document delete failed for %s", document_id)
        raise HTTPException(status_code=500, detail="Could not delete the document") from exc
    except Exception as exc:
        logger.exception("Document delete failed for %s", document_id)
        raise HTTPException(status_code=500, detail="Could not delete the document") from exc

    return Response(status_code=204)
