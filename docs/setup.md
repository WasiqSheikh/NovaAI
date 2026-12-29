# Setup

Phase 1 through Phase 8 commands are real. Phase 9 is in progress. Later sections stay as targets until that phase lands.

## Requirements

- Python 3.14, installed and usable by `uv`. The backend pins 3.14 because `onnxruntime` (needed by ChromaDB) has no Python 3.15 wheel.
- `uv` for all Python packages. Do not use pip or conda.
- Node.js and npm for the frontend, starting in Phase 7
- Free API keys only:
  - `GROQ_API_KEY` — chat
  - `GOOGLE_API_KEY` — Gemini embeddings
  - `TAVILY_API_KEY` — web search

Never put real keys in code, docs, or git.

## Environment files

Backend (`backend/.env`). Phase 6 needs:

```
APP_NAME=NovaAI
DATABASE_URL=sqlite:///./novaai.db
GROQ_API_KEY=
TAVILY_API_KEY=
GOOGLE_API_KEY=
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
CHROMA_PATH=./chroma_db
GROQ_MODEL=openai/gpt-oss-120b
GROQ_ALLOWED_MODELS=openai/gpt-oss-120b,openai/gpt-oss-20b,qwen/qwen3.8-27b
CORS_ORIGINS=http://127.0.0.1:3000,http://localhost:3000
```

Put your real Groq key in `GROQ_API_KEY`, your real Tavily key in `TAVILY_API_KEY`, and your real Google key in `GOOGLE_API_KEY`. Never commit `.env`.

Frontend (`frontend/.env.local`), from Phase 8:

```
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Copy from `.env.example`. `.env` and `.env.local` are gitignored. If `NEXT_PUBLIC_API_URL` is missing, the frontend uses `http://127.0.0.1:8000`.

## Backend (from Phase 1)

```
cd backend
copy .env.example .env
uv sync
uv run fastapi dev app/main.py --host 127.0.0.1 --port 8000
```

On macOS or Linux, use `cp .env.example .env` instead of `copy`.

Local URL: `http://127.0.0.1:8000`

Health check: open `http://127.0.0.1:8000/health`. The response must be:

```json
{ "status": "ok" }
```

Conversation check: open `http://127.0.0.1:8000/docs`, create a conversation, list it, then restart the server and confirm it is still there. The database file is `backend/novaai.db`. It must stay gitignored.

Chat check: put `GROQ_API_KEY` and `TAVILY_API_KEY` in `backend/.env`, restart the server, then send `POST /chat`. `/docs` may show the full SSE body only after the stream ends. Confirm saved messages with `GET /conversations/{id}`. A normal question should answer with no tool. A current-events question should be able to use Tavily. A question about an older chat should be able to use memory recall.

Document check: put `GOOGLE_API_KEY` in `backend/.env`, restart the server, upload a TXT or PDF with `POST /documents`, then list it with `GET /documents`. Ask a question that only that file can answer. Ask another question that the file cannot answer and confirm the assistant says no document matches. Upload a `.docx` and confirm it is rejected. `backend/chroma_db` and `backend/uploads` are gitignored.

Document delete check, from Phase 9: upload a file with a unique fact, confirm `GET /documents` lists it, delete it with `DELETE /documents/{document_id}`, and confirm it is gone from `GET /documents`. Asking about that fact afterwards should no longer find the deleted file. An unknown id returns `404`.

## Frontend (from Phase 7)

```
cd frontend
copy .env.example .env.local
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

On macOS or Linux, use `cp .env.example .env.local` instead of `copy`.

Local URL: `http://127.0.0.1:3000`. English is the default. Switch to Roman Urdu from the sidebar. The URL stays the same, and the choice is stored in the `NEXT_LOCALE` cookie.

Phase 7 built the chat UI with mock data. Phase 8 replaced that mock data with live FastAPI calls. Confirm the sidebar, empty-state cards, composer, document button, and model selector. The default model is `openai/gpt-oss-120b`.

From Phase 7.5, check light/dark/system theme, English and Roman Urdu on the same URL, left-to-right layout, the logo in the sidebar, empty state, and browser tab, and the disclaimer `Nova AI can make mistakes. Check important info.` The Next.js development indicator is hidden with `devIndicators: false`.

## Run both (from Phase 8)

1. Start the backend on port 8000.
2. Start the frontend on port 3000.
3. Open the frontend. The sidebar should load saved conversations from `GET /conversations`.
4. Send a chat message and confirm tokens appear from `POST /chat`.
5. Refresh the page, open the same conversation, and confirm history loads.
6. Switch the model selector, send another message, and confirm a reply comes back.
7. Upload a PDF, TXT, or Markdown file and ask a question about it.
8. Stop the backend, reload the frontend, and confirm a clear error appears instead of a crash. The error must be localized text, with no internal code such as `BACKEND_UNREACHABLE`.
9. Upload a document, click remove/X, and confirm the chip stays until deletion succeeds. Then confirm `GET /documents` no longer lists it.
10. Start a new chat after an upload and confirm the document chip stays until you delete it.

## Deploy (Phase 10)

- Backend: Render
- Frontend: Vercel
- Set secrets in each host’s environment settings
- Point `NEXT_PUBLIC_API_URL` at the Render URL
- Allow the Vercel origin in backend CORS
