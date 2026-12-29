import io
from pathlib import Path
from uuid import uuid4

from langchain_chroma import Chroma
from langchain_core.documents import Document as LCDocument
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.models import Document
from app.db.session import SessionLocal

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md", ".markdown"}
UPLOAD_DIR = Path("./uploads")
COLLECTION_NAME = "novaai_documents"
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
SEARCH_LIMIT = 4
MAX_DISTANCE = 0.65

_vector_store: Chroma | None = None


class UnsupportedDocumentType(ValueError):
    pass


class DocumentDeleteError(RuntimeError):
    pass


def _embeddings() -> GoogleGenerativeAIEmbeddings:
    if not settings.google_api_key:
        raise RuntimeError("GOOGLE_API_KEY is missing")
    return GoogleGenerativeAIEmbeddings(
        model=settings.gemini_embedding_model,
        google_api_key=settings.google_api_key,
    )


def get_vector_store() -> Chroma:
    global _vector_store
    if _vector_store is None:
        Path(settings.chroma_path).mkdir(parents=True, exist_ok=True)
        _vector_store = Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=_embeddings(),
            persist_directory=settings.chroma_path,
            collection_metadata={"hnsw:space": "cosine"},
        )
    return _vector_store


def validate_filename(filename: str | None) -> str:
    name = Path(filename or "").name
    extension = Path(name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise UnsupportedDocumentType(
            "Unsupported file type. Upload a PDF, TXT, or Markdown file."
        )
    return name


def extract_text(filename: str, data: bytes) -> str:
    extension = Path(filename).suffix.lower()
    if extension == ".pdf":
        reader = PdfReader(stream=io.BytesIO(data))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    try:
        return data.decode("utf-8").strip()
    except UnicodeDecodeError as exc:
        raise ValueError("Could not read this file as text.") from exc


def ingest_document(
    db: Session,
    filename: str,
    content_type: str,
    data: bytes,
) -> Document:
    safe_name = validate_filename(filename)
    text = extract_text(safe_name, data)
    if not text:
        raise ValueError("Could not extract text from this file.")

    document_id = str(uuid4())
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )
    chunks = splitter.split_text(text)
    records = [
        LCDocument(
            page_content=chunk,
            metadata={"document_id": document_id, "filename": safe_name},
        )
        for chunk in chunks
    ]
    ids = [f"{document_id}-{index}" for index in range(len(records))]
    get_vector_store().add_documents(documents=records, ids=ids)

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / f"{document_id}_{safe_name}").write_bytes(data)

    document = Document(
        id=document_id,
        filename=safe_name,
        content_type=content_type or "",
        chunk_count=len(records),
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


def _chunk_ids(document_id: str, chunk_count: int) -> list[str]:
    return [f"{document_id}-{index}" for index in range(chunk_count)]


def _remaining_chunk_ids(document_id: str, chunk_count: int) -> list[str]:
    store = get_vector_store()
    found_ids: list[str] = []

    known_ids = _chunk_ids(document_id, chunk_count)
    if known_ids:
        found_ids.extend(store.get(ids=known_ids).get("ids") or [])

    matched = store.get(where={"document_id": document_id})
    found_ids.extend(matched.get("ids") or [])
    return list(dict.fromkeys(found_ids))


def delete_document(db: Session, document_id: str) -> None:
    document = db.get(Document, document_id)
    if document is None:
        raise LookupError("Document not found")

    remaining_before = _remaining_chunk_ids(document.id, document.chunk_count)
    if remaining_before:
        get_vector_store().delete(ids=remaining_before)

    remaining_after = _remaining_chunk_ids(document.id, document.chunk_count)
    if remaining_after:
        raise DocumentDeleteError("Document chunks are still searchable")

    saved_file = UPLOAD_DIR / f"{document.id}_{document.filename}"
    try:
        saved_file.unlink(missing_ok=True)
    except OSError as exc:
        raise DocumentDeleteError("Could not delete the saved file") from exc

    db.delete(document)
    db.commit()


def search_documents(query: str) -> list[dict[str, str]]:
    db = SessionLocal()
    try:
        has_documents = db.scalars(select(Document.id)).first() is not None
    finally:
        db.close()
    if not has_documents:
        return []

    store = get_vector_store()

    matches: list[dict[str, str]] = []
    for document, distance in store.similarity_search_with_score(query, k=SEARCH_LIMIT):
        if distance > MAX_DISTANCE:
            continue
        matches.append(
            {
                "filename": str(document.metadata.get("filename", "unknown")),
                "content": document.page_content,
            }
        )
    return matches
