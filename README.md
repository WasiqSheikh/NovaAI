# NovaAI

NovaAI is a learning project: a chat app with an agent that can reply, search the web, recall past conversations, and answer from uploaded documents.

![NovaAI chat interface](docs/images/novaai-screenshot.jpg)

## Current status

Phases 1 through 10 are done. NovaAI is deployed on 2026-12-30.

- Live demo: [https://novaai-frontend-mocha.vercel.app/](https://novaai-frontend-mocha.vercel.app/)
- Backend health: [https://novaai-backend-nton.onrender.com/health](https://novaai-backend-nton.onrender.com/health)

The Next.js chat UI talks only to FastAPI. Conversations, streamed replies, model choice, document upload, and document delete are live. Theme, English and Roman Urdu, and the logo from Phase 7.5 are unchanged.

## Features

- Streaming chat with saved conversation history
- Model selector: Groq `openai/gpt-oss-120b` (default), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`
- Tavily web search
- Keyword memory recall from earlier conversations
- PDF, TXT, and Markdown upload, search, and delete
- Light, dark, and system theme
- English and Roman Urdu on the same URL
- Localized loading, empty, and error states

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
npm run dev -- --port 3000
```

Open [http://localhost:3000](http://localhost:3000). Do not start the local frontend with `--hostname 127.0.0.1`; that host plus the language rewrite can cause a redirect loop. The language switcher keeps the same URL and remembers English or Roman Urdu in a cookie. Changing language keeps the open conversation selected. The frontend calls `NEXT_PUBLIC_API_URL`, which defaults to `http://127.0.0.1:8000`.

Health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

API docs: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

Add `GROQ_API_KEY`, `TAVILY_API_KEY`, and `GOOGLE_API_KEY` to `backend/.env` before testing chat, web search, and documents. Restart the server after changing `.env`.

The SQLite file `backend/novaai.db` is created on first start and is gitignored. Chroma data in `backend/chroma_db` and uploaded files in `backend/uploads` are also gitignored. `backend/.env` and `frontend/.env.local` are gitignored.

## Architecture

The Next.js UI talks only to FastAPI. FastAPI runs a LangGraph agent. The agent answers directly or calls a tool. Tokens stream back to the UI. Conversations are saved in SQLite.

From Phase 7, the chat UI has a model selector. From Phase 7.5, it also has light/dark theme, English and Roman Urdu, and the NovaAI logo. From Phase 8, the sidebar loads saved conversations, chat streams from `POST /chat`, every chat request sends the selected Groq model, and the composer uploads PDF, TXT, or Markdown files. The Gemini key is used only for embeddings. From Phase 9, remove/X deletes that document from SQLite, ChromaDB, and `backend/uploads`. UI errors stay localized and do not show internal codes.

There is no login. Every conversation uses `user_id = "local"` so real accounts can be added later without redesigning the database.

## Known limitations

Memory recall is keyword-based. It searches saved past messages with a SQLite `ILIKE` match, skips the current conversation, and returns at most 5 messages. A new chat does not load earlier facts on its own. The agent uses recall only when the user refers to a past conversation, and only if the keywords match.

NovaAI does not have profile long-term memory yet. It does not keep a user profile, and a new chat does not automatically know facts such as your name.

On Render free tier, local files are temporary. SQLite, ChromaDB, and uploaded files reset when the service redeploys, restarts, or spins down after idle time. Free web services cannot attach a persistent disk. That limit is accepted for now.

## Deploy

The frontend is on Vercel and the backend is on Render. Secrets stay in host environment settings, not in git. Exact Render and Vercel settings are in [Setup](docs/setup.md).

## Docs

- [Architecture](docs/architecture.md)
- [API](docs/api.md)
- [Setup](docs/setup.md)
- [Plan](PLAN.md)
- [Decisions](DECISIONS.md)

## Rules

See `.cursor/rules/project.mdc`.
