# Setup

Phase 1 through Phase 7.5 commands are real. Later sections stay as targets until that phase lands.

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
```

Put your real Groq key in `GROQ_API_KEY`, your real Tavily key in `TAVILY_API_KEY`, and your real Google key in `GOOGLE_API_KEY`. Never commit `.env`.

Later phases will add:

```
CORS_ORIGINS=http://127.0.0.1:3000
```

Frontend (`frontend/.env.local`), from Phase 8:

```
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Copy from `.env.example` when those files exist. `.env` is gitignored.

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

## Frontend (from Phase 7)

```
cd frontend
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Local URL: `http://127.0.0.1:3000`. English is the default. Switch to Roman Urdu from the sidebar. The URL stays the same, and the choice is stored in the `NEXT_LOCALE` cookie.

This phase uses mock conversations and mock replies. Confirm the sidebar, empty-state cards, composer, document button, and model selector. The default model is `openai/gpt-oss-120b`. The UI must not call FastAPI yet.

From Phase 7.5, check light/dark/system theme, English and Roman Urdu on the same URL, left-to-right layout, the logo in the sidebar, empty state, and browser tab, and the disclaimer `Nova AI can make mistakes. Check important info.` The Next.js development indicator is hidden with `devIndicators: false`.

## Run both (from Phase 8)

1. Start the backend on port 8000.
2. Start the frontend on port 3000.
3. Open the frontend and send a chat message.

## Deploy (Phase 10)

- Backend: Render
- Frontend: Vercel
- Set secrets in each host’s environment settings
- Point `NEXT_PUBLIC_API_URL` at the Render URL
- Allow the Vercel origin in backend CORS
