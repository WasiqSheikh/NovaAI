# Setup

Application code is not in the repo yet. Use this file as the setup target. Commands become real in the matching `PLAN.md` phase.

## Requirements

- Python 3.14, installed and usable by `uv`. The backend pins 3.14 because `onnxruntime` (needed later by ChromaDB) has no Python 3.15 wheel.
- `uv` for all Python packages. Do not use pip or conda.
- Node.js and npm for the frontend, starting in Phase 7
- Free API keys only:
  - `GROQ_API_KEY` — chat
  - `GOOGLE_API_KEY` — Gemini embeddings
  - `TAVILY_API_KEY` — web search

Never put real keys in code, docs, or git.

## Environment files

Backend (`backend/.env`), starting with the phase that needs each key:

```
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
GOOGLE_API_KEY=
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
TAVILY_API_KEY=
DATABASE_URL=sqlite:///./novaai.db
CHROMA_PATH=./chroma_db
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
uv sync
```

Start command will be written here when Phase 1 adds the FastAPI app. Planned local URL: `http://127.0.0.1:8000`.

Health check: `GET /health`.

## Frontend (from Phase 7)

```
cd frontend
npm install
npm run dev
```

Planned local URL: `http://127.0.0.1:3000`.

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
