# Setup

Phase 1 through Phase 9 commands are real. Phase 10 is prepared here and has not been deployed yet.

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

Chat check: put `GROQ_API_KEY` and `TAVILY_API_KEY` in `backend/.env`, restart the server, then send `POST /chat`. `/docs` may show the full SSE body only after the stream ends. Confirm saved messages with `GET /conversations/{id}`. A normal question should answer with no tool. A current-events question should be able to use Tavily. A question about an older chat can use memory recall only when the keywords match. Memory recall is keyword-based, not a full profile or long-term memory.

Document check: put `GOOGLE_API_KEY` in `backend/.env`, restart the server, upload a TXT or PDF with `POST /documents`, then list it with `GET /documents`. Ask a question that only that file can answer. Ask another question that the file cannot answer and confirm the assistant says no document matches. Upload a `.docx` and confirm it is rejected. `backend/chroma_db` and `backend/uploads` are gitignored.

Document delete check, from Phase 9: upload a file with a unique fact, confirm `GET /documents` lists it, delete it with `DELETE /documents/{document_id}`, and confirm it is gone from `GET /documents`. Asking about that fact afterwards should no longer find the deleted file. An unknown id returns `404`.

## Frontend (from Phase 7)

```
cd frontend
copy .env.example .env.local
npm install
npm run dev -- --port 3000
```

On macOS or Linux, use `cp .env.example .env.local` instead of `copy`.

Local URL: `http://localhost:3000`. English is the default. Switch to Roman Urdu from the sidebar. The URL stays the same, and the choice is stored in the `NEXT_LOCALE` cookie. Do not use `--hostname 127.0.0.1` for local `next dev`; that host plus the language rewrite can cause a redirect loop.

Phase 7 built the chat UI with mock data. Phase 8 replaced that mock data with live FastAPI calls. Confirm the sidebar, empty-state cards, composer, document button, and model selector. The default model is `openai/gpt-oss-120b`.

From Phase 7.5, check light/dark/system theme, English and Roman Urdu on the same URL, left-to-right layout, the logo in the sidebar, empty state, and browser tab, and the disclaimer `Nova AI can make mistakes. Check important info.` The Next.js development indicator is hidden with `devIndicators: false`. Switching language keeps the open conversation selected.

## Run both (from Phase 8)

1. Start the backend on port 8000.
2. Start the frontend on port 3000.
3. Open `http://localhost:3000`. The sidebar should load saved conversations from `GET /conversations`.
4. Send a chat message and confirm tokens appear from `POST /chat`.
5. Refresh the page, open the same conversation, and confirm history loads.
6. Switch the model selector, send another message, and confirm a reply comes back.
7. Upload a PDF, TXT, or Markdown file and ask a question about it.
8. Stop the backend, reload the frontend, and confirm a clear error appears instead of a crash. The error must be localized text, with no internal code such as `BACKEND_UNREACHABLE`.
9. Upload a document, click remove/X, and confirm the chip stays until deletion succeeds. Then confirm `GET /documents` no longer lists it.
10. Start a new chat after an upload and confirm the document chip stays until you delete it.
11. Open a saved conversation, switch English and Roman Urdu, and confirm that conversation stays open.

## Known limitations

Memory recall is keyword-based. It uses SQLite `ILIKE` over past messages, excludes the current conversation, and returns at most 5 matches. A new chat does not automatically know facts from earlier chats.

Render free-tier storage is temporary. `novaai.db`, `chroma_db`, and `uploads` live on the web service filesystem. Render free web services have an ephemeral filesystem, so those files are lost on redeploy, restart, or idle spin-down. Free instances cannot attach a persistent disk.

## Deploy settings (Phase 10, not deployed yet)

Use free tiers only. Put secrets in each host’s environment settings. Do not commit `.env`, `.env.local`, database files, uploads, or Chroma data.

### Render backend

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Runtime | Python 3 |
| Build Command | `uv sync` |
| Start Command | `uv run fastapi run app/main.py --host 0.0.0.0` |
| Health Check Path | `/health` |
| Python version | `PYTHON_VERSION=3.14.10` |

`backend/uv.lock` must stay in the repo. Render enables `uv` when `uv.lock` is in the service root directory. `fastapi run` listens on `0.0.0.0` and reads the `PORT` environment variable. `backend/.python-version` is `3.14`. If you set `PYTHON_VERSION`, Render requires a fully qualified version such as `3.14.10`.

Required environment variable names:

- `GROQ_API_KEY`
- `TAVILY_API_KEY`
- `GOOGLE_API_KEY`
- `CORS_ORIGINS`

Set `CORS_ORIGINS` to the final Vercel origin, for example `https://your-app.vercel.app`. Add `http://localhost:3000` only if you also want the local frontend to call the deployed API. Do not hardcode the production origin in source.

Optional non-secret names, if you want to override the code defaults:

- `APP_NAME`
- `DATABASE_URL`
- `GEMINI_EMBEDDING_MODEL`
- `CHROMA_PATH`
- `GROQ_MODEL`
- `GROQ_ALLOWED_MODELS`

### Vercel frontend

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Next.js |
| Build Command | `npm run build` |
| Environment variable | `NEXT_PUBLIC_API_URL` |

Set `NEXT_PUBLIC_API_URL` to the Render backend URL, for example `https://your-service.onrender.com`, with no trailing slash. `NEXT_PUBLIC_` values are inlined at build time, so set this before the Vercel build and redeploy after changing it.

## Deployment checklist

Stop before any Render or Vercel account action until you are ready to deploy.

1. Confirm git does not track `.env`, `.env.local`, `novaai.db`, `uploads`, or `chroma_db`.
2. Confirm `backend/uv.lock` and `frontend/package-lock.json` are committed.
3. Create the Render web service with the backend settings above. Do not paste secret values into the repo.
4. After Render gives you a URL, open `https://your-service.onrender.com/health` and confirm `{ "status": "ok" }`.
5. Create the Vercel project with the frontend settings above. Set `NEXT_PUBLIC_API_URL` to the Render URL before the first production build.
6. Copy the final Vercel origin into Render `CORS_ORIGINS`, then redeploy the backend if that value changed.
7. Open the Vercel URL, send a chat message, and confirm streaming and saved history.
8. Confirm the browser bundle contains the public API URL and no API keys.
9. Remember that Render free-tier SQLite, ChromaDB, and uploads are temporary.
