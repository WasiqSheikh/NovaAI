# NovaAI

NovaAI is a learning project: a chat app with an agent that can reply, search the web, recall past conversations, and answer from uploaded documents.

## Current status

Phases 1 through 8 are done. Phase 9 polish is in progress. The Next.js chat UI talks only to FastAPI. Conversations, streamed replies, model choice, and document upload are live. Theme, English and Roman Urdu, and the logo from Phase 7.5 are unchanged. This Phase 9 slice keeps error text user-safe, selects a new conversation as soon as chat `meta` arrives, deletes an uploaded document from the remove control, and uses pointer cursors on interactive controls.

## Stack

- Frontend: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui
- Backend: FastAPI, LangGraph, LangChain, SQLAlchemy, SQLite, ChromaDB
- Chat models: Groq `openai/gpt-oss-120b` (default), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`
- Embeddings: Gemini `gemini-embedding-001`
- Search: Tavily
- Streaming: SSE
- Deploy: Render (backend), Vercel (frontend)
- Python: 3.14, packages via `uv` only

## Run the backend

```
cd backend
copy .env.example .env
uv sync
uv run fastapi dev app/main.py --host 127.0.0.1 --port 8000
```

## Run the frontend

```
cd frontend
copy .env.example .env.local
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). The language switcher keeps the same URL and remembers English or Roman Urdu in a cookie. The frontend calls `NEXT_PUBLIC_API_URL`, which defaults to `http://127.0.0.1:8000`.

Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

Add `GROQ_API_KEY`, `TAVILY_API_KEY`, and `GOOGLE_API_KEY` to `backend/.env` before testing chat, web search, and documents. Restart the server after changing `.env`.

The SQLite file `backend/novaai.db` is created on first start and is gitignored. Chroma data in `backend/chroma_db` and uploaded files in `backend/uploads` are also gitignored.

## How it works

The Next.js UI talks only to FastAPI. FastAPI runs a LangGraph agent. The agent answers directly or calls a tool. Tokens stream back to the UI. Conversations are saved in SQLite.

From Phase 7, the chat UI has a model selector. From Phase 7.5, it also has light/dark theme, English and Roman Urdu, and the NovaAI logo. From Phase 8, the sidebar loads saved conversations, chat streams from `POST /chat`, every chat request sends the selected Groq model, and the composer uploads PDF, TXT, or Markdown files. The Gemini key is used only for embeddings. From Phase 9, remove/X deletes that document from SQLite, ChromaDB, and `backend/uploads`. UI errors stay localized and do not show internal codes.

There is no login. Every conversation uses `user_id = "local"` so real accounts can be added later without redesigning the database.

On Render free tier, SQLite and ChromaDB files are temporary and reset on redeploy. That limit is accepted for now.

## Docs

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Setup](docs/setup.md)
- [Plan](PLAN.md)
- [Decisions](DECISIONS.md)

## Rules

See `.cursor/rules/project.mdc`.
