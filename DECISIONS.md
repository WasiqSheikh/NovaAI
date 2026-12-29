# Decisions

## 2026-12-30 — Phase 10 deployment

**Decision:** The backend is on Render at `https://novaai-backend-nton.onrender.com/`. The frontend is on Vercel at `https://novaai-frontend-mocha.vercel.app/`. Render uses root directory `backend`, build `uv sync`, and start `uv run fastapi run app/main.py --host 0.0.0.0`. Vercel uses root directory `frontend`, build `npm run build`, and `NEXT_PUBLIC_API_URL=https://novaai-backend-nton.onrender.com`. Render `CORS_ORIGINS` uses the Vercel origin `https://novaai-frontend-mocha.vercel.app`. Secrets stay in host environment settings.

**Reason:** Phase 10 deploys the free-tier app. The live URLs were confirmed after deploy.

## 2026-12-30 — Production-safe backend unreachable message

**Decision:** English and Roman Urdu unreachable-backend messages no longer name `http://127.0.0.1:8000`. They use generic retry wording and still keep internal codes out of the UI.

**Reason:** The deployed app must not show local addresses or internal error codes.

## 2026-12-29 — Hide the Next.js development indicator

**Decision:** `frontend/next.config.ts` sets `devIndicators: false`. The idle Next.js **N** badge is hidden during local development. Compile and runtime errors can still appear.

**Reason:** You asked to remove the Next.js icon from the UI. Current Next.js docs hide the idle indicator with `devIndicators: false`.

## 2026-12-29 — Language stays on one URL

**Decision:** The public chat URL is `/`. English and Roman Urdu are switched from the sidebar. `next-intl` uses `localePrefix: "never"` and stores the choice in the `NEXT_LOCALE` cookie for one year. The `[locale]` folder stays internal.

**Reason:** You asked not to change the URL when switching language. Current next-intl docs support cookie locale with `localePrefix: "never"`.

## 2026-12-29 — Phase 7.5 language is Roman Urdu

**Decision:** The second UI language is Roman Urdu, written in Latin letters. The page stays `dir="ltr"`. The language switcher shows `Roman Urdu`. Chat messages are still never translated.

**Reason:** You asked for Roman Urdu instead of Urdu script.

## 2026-12-29 — Phase 7.5 theme, language, logo, and palette

**Decision:** Phase 7.5 sits before Phase 8. Theme uses `next-themes`, with dark as the default and a light / dark / system toggle. Localization uses `next-intl` with English and Roman Urdu. The public URL stays `/`, and the language is stored in a cookie. Both locales use `dir="ltr"`. Chat messages are user content and are never translated. The final logo is `frontend/public/logo.png`, also copied to `frontend/app/icon.png`. The palette is near-black and charcoal in dark mode, warm off-white in light mode, and a vivid orange accent matched to the logo (`#FE6B1B`). No purple. No blue. Mock data stays until Phase 8.

**Reason:** You approved `next-themes` and `next-intl`. Current shadcn docs use `next-themes` for Next.js dark mode. Current next-intl docs use `proxy.ts` on Next.js 16. The logo file is already in `frontend/public/logo.png`. You later asked for Roman Urdu instead of Urdu script, and for language switching without changing the URL.

## 2026-12-29 — Phase 7 frontend packages and mock UI

**Decision:** Phase 7 uses npm, Next.js App Router, Tailwind, and current shadcn/ui with the Base UI default. Extra packages are `shadcn`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `@base-ui/react`, `@shadcn/react`, `react-markdown`, `remark-gfm`, and `shiki`. The UI uses local mock data only. Dark theme is set on the page. No `next-themes`.

**Reason:** You approved those packages. Current Next.js docs use `create-next-app`. Current shadcn docs default new projects to Base UI, `cn`, and chat components such as Message and Message Scroller. Phase 8 will connect the UI to FastAPI.

## 2026-12-29 — Phase 6 packages and RAG

**Decision:** Phase 6 adds `langchain-chroma`, `langchain-google-genai`, `langchain-text-splitters`, and `pypdf`. PDF text is extracted with `pypdf`. Chunks are embedded with Gemini `gemini-embedding-001` and stored in local ChromaDB. Document metadata is saved in SQLite so `GET /documents` can list uploads.

**Reason:** You approved those four packages. Current LangChain docs use `langchain-chroma`, `langchain-google-genai`, and `langchain-text-splitters`. Current docs say not to use sunset `langchain-community` PDF loaders, so PDF parsing uses `pypdf` directly.

## 2026-12-28 — Phase 5 packages and tools

**Decision:** Phase 5 adds `langchain-tavily`. The agent binds `web_search` and `recall_past_conversations`, then loops with LangGraph `ToolNode` until the final answer. Tool results are not saved as chat messages.

**Reason:** You approved `langchain-tavily`. Current LangChain docs use that package for Tavily search. Current LangGraph docs still use `bind_tools`, `ToolNode`, and `tools_condition` for a custom agent loop. Memory recall stays a SQLite keyword search, as already decided.

## 2026-12-28 — Project name is NovaAI

**Decision:** Docs and UI use the name NovaAI.

**Reason:** The project folder is `NovaAI`. The Cursor rules file now uses the same name.

## 2026-12-28 — Groq chat model

**Decision:** The default chat model is Groq `openai/gpt-oss-120b`. Later, the chat UI can switch among the allowed models in the model-selector decision.

**Reason:** You chose this model. Groq’s public models page lists it as a current production model. Llama chat models were not chosen.

## 2026-12-28 — Gemini embedding model

**Decision:** Document embeddings use `gemini-embedding-001`.

**Reason:** You chose this model. RAG in this project is text from PDF, TXT, and Markdown, so a text embedding model is enough.

## 2026-12-28 — Single local user, with `user_id` ready

**Decision:** No login. `Conversation.user_id` exists and defaults to `"local"`.

**Reason:** This keeps the first version simple and still allows real login later without redesigning the database.

## 2026-12-28 — Upload types

**Decision:** Phase 6 accepts PDF, TXT, and Markdown only.

**Reason:** These cover the first RAG use case. Other types, including DOCX, stay out until you approve them.

## 2026-12-28 — Memory recall tool

**Decision:** The memory recall tool does a keyword search over saved past conversations in SQLite. It excludes the current conversation. It returns at most 5 messages, each with the conversation title and date. This is not a profile store or semantic long-term memory. A new chat does not automatically load earlier facts.

**Reason:** Current-thread history is already loaded when a conversation is opened. The tool is for finding facts from earlier chats, without flooding the agent with matches. Keyword `ILIKE` search was the Phase 5 design.

## 2026-12-28 — Frontend package manager

**Decision:** The Next.js app will use npm unless you ask for a different tool.

**Reason:** The stack rules require `uv` for Python. They do not name a JavaScript package manager. npm is the default for a standard Next.js setup.

## 2026-12-29 — Local frontend URL is localhost:3000

**Decision:** Local backend stays `http://127.0.0.1:8000`. Local frontend is `http://localhost:3000`, started with `npm run dev -- --port 3000`. CORS still allows both `http://127.0.0.1:3000` and `http://localhost:3000`.

**Reason:** Starting Next.js with `--hostname 127.0.0.1` plus the next-intl rewrite caused `ERR_TOO_MANY_REDIRECTS`. `http://localhost:3000` loads correctly.

## 2026-12-28 — Local ports

**Decision:** Backend `http://127.0.0.1:8000`. Frontend `http://127.0.0.1:3000`.

**Reason:** These are the usual local defaults for FastAPI and Next.js, and they keep CORS simple in Phase 8.

## 2026-12-28 — Phase 4 streaming

**Decision:** Phase 4 uses FastAPI’s built-in SSE support. No new package was added. `POST /chat` now streams and saves messages.

**Reason:** FastAPI 0.170 already includes `EventSourceResponse` and `ServerSentEvent`. LangGraph `stream_mode="messages"` yields tokens from the existing Groq chat model.

## 2026-12-28 — Phase 3 packages

**Decision:** Phase 3 adds `langgraph`, `langchain`, and `langchain-groq`.

**Reason:** You approved those three packages. Current docs use LangGraph for the agent graph, LangChain for messages, and `langchain-groq` `ChatGroq` for Groq chat.

## 2026-12-28 — Phase 2 packages

**Decision:** Phase 2 adds only `sqlalchemy`.

**Reason:** You approved that package. SQLite support is already in Python, so no extra database driver is needed for this phase.

## 2026-12-28 — Phase 1 packages

**Decision:** Phase 1 adds only `fastapi[standard]` and `pydantic-settings`. `python-dotenv` is not listed as a direct dependency.

**Reason:** You approved those two packages. Current `pydantic-settings` already depends on `python-dotenv`, and `uv` installed it transitively.

## 2026-12-28 — Backend pins Python 3.14

**Decision:** From Phase 1, the backend pins Python 3.14.

**Reason:** This machine’s default Python is 3.15. ChromaDB itself publishes wheels that can install on 3.15, but ChromaDB depends on `onnxruntime`, and `onnxruntime` 1.32.0 has no Python 3.15 wheel. Pinning 3.14 keeps Phase 6 installable.

## 2026-12-28 — Chat model selector

**Decision:** The chat UI will have a model selector dropdown, like ChatGPT. Allowed Groq chat models, all using the same `GROQ_API_KEY`:

- `openai/gpt-oss-120b` — default, best quality
- `openai/gpt-oss-20b` — fast
- `qwen/qwen3.8-27b` — alternative

The backend validates the requested model against this list. If the model is missing or invalid, it falls back to the default. The Gemini key stays embeddings-only. The selector never touches embeddings.

**Reason:** You asked for a ChatGPT-style selector. These three IDs were checked on Groq’s official Supported Models page and Rate Limits page on 2026-12-28. `openai/gpt-oss-120b` and `openai/gpt-oss-20b` are production models. `qwen/qwen3.8-27b` is listed as a preview model, and it appears on the same rate-limit table as the other two.

## 2026-12-29 — Production CORS comes from CORS_ORIGINS

**Decision:** Production CORS is set with the `CORS_ORIGINS` environment variable. The Vercel origin is not hardcoded in source. `NEXT_PUBLIC_API_URL` on Vercel points at the Render URL. The live CORS value is `https://novaai-frontend-mocha.vercel.app`.

**Reason:** The final Vercel origin is known only after the frontend project exists. Host environment settings keep secrets out of git. The public frontend origin is not a secret.

## 2026-12-28 — Render free-tier storage is temporary

**Decision:** SQLite, ChromaDB, and uploaded files on Render free tier are temporary. They reset on redeploy, restart, or idle spin-down. This is accepted for now.

**Reason:** Render free web services have an ephemeral filesystem and cannot attach a persistent disk. Persistent storage can be added later if needed.
