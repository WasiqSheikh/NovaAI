# NovaAI Implementation Plan

Work one phase at a time. Do not start the next phase until the current one is verified.

Status values: `not started` · `in progress` · `done`

---

## Phase 1 — Backend foundation

**Status:** done

**Goal:** A FastAPI app that starts, reads settings from `.env`, and answers a health check. No database, no LLM, no frontend.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/pyproject.toml` | Project metadata and dependencies, managed only with `uv`. |
| `backend/.python-version` | Pins Python 3.14 for `uv`. |
| `backend/app/__init__.py` | Marks `app` as a Python package. |
| `backend/app/main.py` | Creates the FastAPI app and includes the health route. |
| `backend/app/core/__init__.py` | Marks `core` as a package. |
| `backend/app/core/config.py` | Loads environment variables. No secrets in code. |
| `backend/app/api/__init__.py` | Marks `api` as a package. |
| `backend/app/api/health.py` | `GET /health` returns a simple OK payload. |
| `backend/.env.example` | Lists required variable **names** only. No real keys. |

**Docs to update:** `README.md`, `docs/setup.md`, `docs/api.md`, `PLAN.md`

**How you will verify**

1. From `backend/`, run `uv sync`.
2. Start the server with the command written in `docs/setup.md`.
3. Open `http://127.0.0.1:8000/health` and confirm an OK response.
4. Confirm `.env` is not committed.

---

## Phase 2 — Database and memory

**Status:** done

**Goal:** Save conversations and messages in SQLite with SQLAlchemy. Support one local user now, without blocking a future login.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/app/db/__init__.py` | Marks `db` as a package. |
| `backend/app/db/session.py` | Creates the SQLite engine and session dependency. |
| `backend/app/db/models.py` | `Conversation` and `Message` tables. `Conversation.user_id` defaults to `"local"`. |
| `backend/app/schemas/__init__.py` | Marks `schemas` as a package. |
| `backend/app/schemas/conversation.py` | Request and response shapes for conversations and messages. |
| `backend/app/api/conversations.py` | List conversations, create one, and load messages for one conversation. |
| `backend/app/main.py` | Include the conversations router and create tables on startup. |
| `backend/app/core/config.py` | Loads `DATABASE_URL` from `.env`. |
| `backend/.env.example` | Adds `DATABASE_URL=sqlite:///./novaai.db`. |

**Docs to update:** `docs/architecture.md` (only if a detail changed), `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`, `DECISIONS.md` if a new choice appears

**How you will verify**

1. Start the backend.
2. Create a conversation through the API docs at `http://127.0.0.1:8000/docs`.
3. List conversations and confirm the new one appears.
4. Open that conversation and confirm an empty message list.
5. Restart the server and confirm the conversation is still there.
6. Confirm the saved row has `user_id = "local"`.

---

## Phase 3 — LangGraph agent (no tools)

**Status:** done

**Goal:** Send a user message to a LangGraph agent that replies with a Groq chat model. The request may include an optional model name. The agent is built for the selected allowed model, with caching per model. Default is `openai/gpt-oss-120b`. No streaming, no tools, no document search.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/app/services/__init__.py` | Marks `services` as a package. |
| `backend/app/services/agent.py` | Builds a LangGraph agent for the selected allowed model, caches one agent per model, and returns one assistant reply. |
| `backend/app/schemas/chat.py` | Chat request and non-streaming response shapes. The request accepts an optional `model` field. |
| `backend/app/api/chat.py` | A simple chat endpoint for this phase only. Full reply in one JSON body. Validates `model` against the allowed list and falls back to the default if missing or invalid. |
| `backend/app/core/config.py` | Adds `GROQ_API_KEY`, the default Groq model, and the allowed model list. |
| `backend/pyproject.toml` | Adds LangGraph, LangChain, and the Groq integration after you approve the packages. |

**Docs to update:** `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Put `GROQ_API_KEY` in `backend/.env` (never in code).
2. Call the temporary chat endpoint with a short question and no `model`. Confirm a reply from the default model.
3. Call again with `openai/gpt-oss-20b` and confirm a reply.
4. Call with an invalid model name and confirm the backend falls back to the default instead of crashing.
5. Confirm the agent does not call search, RAG, or memory tools yet.

---

## Phase 4 — Streaming chat and saved messages

**Status:** done

**Goal:** Stream the assistant reply to the client with SSE, and save both the user message and the assistant message in the database. When a conversation has no title yet, set the title from the first user message, trimmed to 60 characters.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/app/api/chat.py` | Replace the Phase 3 JSON reply with an SSE stream. Keep the same optional `model` field, validation, and default fallback. |
| `backend/app/services/agent.py` | Yield tokens as they arrive, using the cached agent for the selected model. |
| `backend/app/services/memory.py` | Load conversation history and save new messages. If the conversation title is empty, set it from the first user message, trimmed to 60 characters. |
| `backend/app/schemas/chat.py` | Match the SSE contract in `docs/api.md`, including the optional `model` field. |

**Docs to update:** `docs/api.md`, `docs/architecture.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Create or reuse a conversation.
2. Send a chat message and watch tokens arrive over time, not as one block.
3. Reload that conversation from the conversations API and confirm both messages were saved.
4. Send a follow-up question and confirm the agent can use the earlier messages as context.
5. Start a new conversation, send a long first message, and confirm the saved title is that message trimmed to 60 characters.
6. Send a streaming chat request with `model` set to `qwen/qwen3.8-27b` and confirm tokens still arrive.

---

## Phase 5 — Tools: Tavily search and memory recall

**Status:** done

**Goal:** Let the agent choose to answer directly, search the web with Tavily, or recall matching messages from past conversations. Memory recall is a keyword search over past conversations. It excludes the current conversation and returns at most 5 messages, each with conversation title and date.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/app/services/tools.py` | Tavily search tool and memory-recall tool. Memory recall does a keyword search over past conversations, excludes the current conversation, and returns at most 5 messages with conversation title and date. |
| `backend/app/services/agent.py` | Give the agent those tools and let it loop until the answer is ready. |
| `backend/app/core/config.py` | Adds `TAVILY_API_KEY`. |
| `backend/pyproject.toml` | Adds Tavily after you approve the package. |

**Docs to update:** `docs/architecture.md`, `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Ask a current-events question and confirm the agent can use Tavily.
2. Save a fact in one conversation, start a new conversation, ask about that fact, and confirm memory recall can find it.
3. Confirm memory recall does not return messages from the current conversation, and never returns more than 5 matches.
4. Ask a simple question that needs no tool and confirm the agent can still answer directly.

---

## Phase 6 — Document upload and RAG

**Status:** done

**Goal:** Upload PDF, TXT, or Markdown files. Parse, chunk, embed with Gemini `gemini-embedding-001`, store in ChromaDB, and let the agent retrieve matching chunks.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/app/api/documents.py` | Upload a document and list uploaded documents. |
| `backend/app/schemas/document.py` | Upload and document-list shapes. |
| `backend/app/services/rag.py` | Parse, chunk, embed, store, and retrieve. Reject files that are not PDF, TXT, or Markdown. |
| `backend/app/services/tools.py` | Add the RAG document-search tool. |
| `backend/app/services/agent.py` | Allow the RAG tool in the agent loop. |
| `backend/app/core/config.py` | Adds `GOOGLE_API_KEY`, embedding model name, and Chroma path. |
| `backend/pyproject.toml` | Adds ChromaDB, Gemini embeddings, and parsers after you approve the packages. |

**Docs to update:** `docs/architecture.md`, `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Upload a short TXT or PDF that contains a unique fact.
2. Ask a question that can only be answered from that file.
3. Confirm the agent uses the document, not a guess.
4. Upload a `.docx` or other unsupported type and confirm it is rejected with a clear error.

---

## Phase 7 — Next.js frontend

**Status:** done

**Goal:** Build the chat UI: sidebar, chat window, streaming display, and a model selector dropdown. No agent logic in Next.js. Live API wiring is Phase 8.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `frontend/` Next.js app | App Router, TypeScript, Tailwind CSS, and shadcn/ui. |
| `frontend/app/[locale]/layout.tsx` | App shell and global styles. |
| `frontend/app/[locale]/page.tsx` | Main chat page. |
| `frontend/components/sidebar.tsx` | Conversation list and a way to start a new chat. Empty list is allowed in this phase. |
| `frontend/components/chat-window.tsx` | Message list, composer, and model selector dropdown. |
| `frontend/components/model-selector.tsx` | Dropdown of the three allowed Groq chat models. Default is `openai/gpt-oss-120b`. |
| `frontend/components/message-list.tsx` | Shows user and assistant messages, including tokens as they stream in a later phase. |
| `frontend/lib/api.ts` | Client helpers that will call FastAPI. In this phase they may be unused or stubbed. |
| `frontend/components/composer.tsx` | Message box, send button, upload button, and model selector. |
| `frontend/components/document-upload.tsx` | File picker UI only. No upload request yet. |
| `frontend/lib/mock-data.ts` | Local sample chats. Suggestion cards live in message files from Phase 7.5. |

**Docs to update:** `README.md`, `docs/setup.md`, `PLAN.md`

**How you will verify**

1. Start the Next.js app.
2. Confirm the sidebar and chat window render on desktop and mobile widths.
3. Type a message in the composer and confirm the UI accepts it.
4. Open the model selector and confirm the three allowed models are listed, with `openai/gpt-oss-120b` as the default.
5. Confirm there are no Next.js API routes for agent logic.

---

## Phase 7.5 — Theme, localization, and design polish

**Status:** done

**Goal:** Polish the Phase 7 chat UI before API wiring. Add light/dark theme, English and Roman Urdu localization, the final logo, and a portfolio-matched palette. Keep mock data. No API calls yet. Roman Urdu uses Latin letters and stays left-to-right.

**Files to create or change**

| File | What it must achieve |
| --- | --- |
| `frontend/components/theme-provider.tsx` | `next-themes` provider. Dark is the default. |
| `frontend/components/theme-toggle.tsx` | Light, dark, and system theme control in the sidebar footer. |
| `frontend/messages/en.json` and `frontend/messages/ur.json` | All UI strings. Roman Urdu uses Latin letters. No hardcoded English left in components. |
| `frontend/i18n/` and `frontend/proxy.ts` | `next-intl` with no public locale prefix. Language is stored in the `NEXT_LOCALE` cookie. |
| `frontend/app/[locale]/layout.tsx` and `page.tsx` | Locale layout and root html. Both locales use `dir="ltr"`. The public URL stays `/`. |
| `frontend/components/language-switcher.tsx` | Language control in the sidebar footer. |
| `frontend/public/logo.png` | Final logo. Do not generate or draw another logo. |
| `frontend/app/icon.png` | Same logo file, used as the browser tab icon. |
| Sidebar, empty state, composer, messages | Logo, copy button, 2-column suggestion cards, and the new disclaimer. |
| `frontend/app/globals.css` | Near-black / charcoal dark mode, warm off-white light mode, orange accent. No purple, no blue. |

**Docs to update:** `README.md`, `docs/setup.md`, `docs/architecture.md`, `DECISIONS.md`, `PLAN.md`

**How you will verify**

1. Toggle light, dark, and system. Dark is the first-load default. Code blocks stay readable in both themes.
2. Open `/` and switch between English and Roman Urdu. The URL stays `/`. Chat message text stays as written.
3. Confirm `dir="ltr"` and that the sidebar stays on the left.
4. Confirm the logo in the sidebar, empty state, and browser tab.
5. Confirm the composer disclaimer is `Nova AI can make mistakes. Check important info.`
6. Confirm mock data still works and the UI still makes no API calls.

---

## Phase 8 — Connect frontend and backend

**Status:** done

**Goal:** The browser talks only to FastAPI. Enable CORS. Match the API contract in `docs/api.md`. Sidebar loads real conversations. Chat streams real tokens. The chat UI must include a document upload control. The selected model is sent with every chat request.

**Files to create or change**

| File | What it must achieve |
| --- | --- |
| `backend/app/main.py` | CORS for the local frontend origin. |
| `backend/app/core/config.py` | Allowed frontend origin from settings. |
| `frontend/lib/api.ts` | Real calls for health, conversations, chat SSE, and document upload. Chat requests include the selected `model`. |
| `frontend/app/[locale]/page.tsx` and chat components | Load history, send messages, render the live stream, send the selected model, and show a required document upload control. |
| `frontend/components/document-upload.tsx` | Upload PDF, TXT, or Markdown to FastAPI and show success or a clear error. |
| `frontend/.env.example` | `NEXT_PUBLIC_API_URL` only. |

**Docs to update:** `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Run backend and frontend together.
2. Create a chat from the UI, send a message, and watch tokens appear.
3. Refresh the page, open the same conversation from the sidebar, and confirm history loads.
4. Upload a PDF, TXT, or Markdown file from the UI upload control and confirm the backend accepts it.
5. Try an unsupported file type from the same control and confirm the UI shows a clear error.
6. Switch the model selector to another allowed model, send a message, and confirm a reply comes back.

---

## Phase 9 — Polish

**Status:** done

**Goal:** Clear errors, loading states, and empty states. The app should stay usable when the API is slow, down, or has no data yet.

Phase 9 QA passed for lint, production build, backend import/start, empty chat, loading states, backend-down error, missing conversation 404, streaming, saved history, model switching, document upload/search/delete, theme, English and Roman Urdu, mobile sidebar, and cursor states. Language switching now keeps the open conversation selected.

**Files to change**

| File | What it must achieve |
| --- | --- |
| Frontend chat and sidebar components | Loading indicators, empty “no conversations yet”, and readable error messages. Internal codes such as `BACKEND_UNREACHABLE` stay out of the UI. |
| `backend/app/api/chat.py` | Send SSE `meta` with `conversation_id` and `model` after the user message is saved, and include `conversation_id` on the `error` event. |
| `backend/app/api/documents.py` | `DELETE /documents/{document_id}` removes the SQLite row, Chroma chunks, and saved file. Unknown ids return 404. |
| `frontend` interactive controls | Pointer cursors on clickable controls, not-allowed on disabled controls, text cursor on inputs, and resize cursor on the sidebar rail. |
| `docs/api.md` | Document the `meta` event, delete endpoint, and error shapes. |

**Docs to update:** `docs/api.md`, `docs/setup.md`, `README.md`, `PLAN.md`

**How you will verify**

1. Open the app with no conversations and confirm the empty state.
2. Send a message and confirm a loading or streaming state.
3. Stop the backend and confirm the UI shows a localized error, not a blank screen and not an internal code.
4. Request a missing conversation ID and confirm a clear 404-style error.
5. Interrupt a first chat stream after `meta` and confirm the new conversation stays selected with its title and user message.
6. Upload a document, delete it with remove/X, confirm it is absent from `GET /documents`, and confirm NovaAI no longer finds it.
7. Hover interactive controls and confirm pointer, disabled, text, and resize cursors.

---

## Phase 10 — Deployment

**Status:** done

**Deployed:** 2026-12-30

**Live URLs**

- Frontend: https://novaai-frontend-mocha.vercel.app/
- Backend: https://novaai-backend-nton.onrender.com/
- Backend health: https://novaai-backend-nton.onrender.com/health

**Goal:** Backend on Render, frontend on Vercel. Free tiers only. Secrets stay in host environment settings, not in git.

**Files to create**

| File | What it must achieve |
| --- | --- |
| `backend/` deploy config required by Render | Starts FastAPI with the production command from `docs/setup.md`. |
| Frontend deploy settings on Vercel | Builds the Next.js app and points `NEXT_PUBLIC_API_URL` at the Render URL. |
| `backend/app/core/config.py` | Production CORS origin for the Vercel URL. |

**Docs to update:** `README.md`, `docs/setup.md`, `PLAN.md`, `DECISIONS.md`

**How you will verify**

1. Open the Vercel URL.
2. Confirm health works on the Render URL.
3. Send a chat message from the live UI and confirm streaming and saved history.
4. Confirm no API keys appear in the repo or in browser source beyond the public API URL.
