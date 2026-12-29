# Architecture

## Workflow

User -> Next.js UI -> FastAPI -> LangGraph Agent
The UI can choose a Groq chat model. FastAPI validates it and falls back to `openai/gpt-oss-120b` if needed.
Agent decides: answer directly, search the web with Tavily, recall past conversations, or search uploaded documents.
Tools: Tavily web search, memory recall, and RAG document search.
Memory recall is a keyword search over past conversations. It uses SQLite `ILIKE` matching, skips the current conversation, and returns at most 5 messages with title and date. A new chat does not load earlier facts unless the user asks and the keywords match.
Agent loops until the answer is ready.
Tokens stream back to the UI via SSE. Tool results stay inside the agent loop. Only the final assistant reply is saved.
The user message is saved before streaming. The full assistant reply is saved after streaming.
Follow-up questions load earlier messages from the same conversation.
The assistant system prompt says it is Nova AI. It searches for current or time-sensitive information, recalls past conversations when the user refers to them, searches uploaded documents when asked, says so when no document matches, and otherwise answers directly.
Conversation is saved in SQLite via SQLAlchemy.
Each conversation has `user_id`, which defaults to `"local"` until login exists.
`DATABASE_URL`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `GOOGLE_API_KEY`, `GEMINI_EMBEDDING_MODEL`, `CHROMA_PATH`, and `CORS_ORIGINS` come from `.env`. The SQLite file, Chroma directory, and uploaded files are gitignored. The frontend base URL comes from `NEXT_PUBLIC_API_URL`.

Document upload flow:
Upload -> parse -> chunk -> embed (Gemini `gemini-embedding-001`) -> store in ChromaDB.
Allowed types: PDF, TXT, and Markdown. Other types are rejected.
On a question, the RAG tool retrieves matching chunks and the agent answers from them.
If no chunk matches, the agent says that no document matches and does not invent an answer.

History flow:
Sidebar lists conversations from the database.
Opening one loads its messages and gives the agent context.

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind, shadcn/ui, next-themes, next-intl
- Backend: FastAPI, LangGraph, LangChain
- LLM: Groq chat models `openai/gpt-oss-120b` (default), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`
- Embeddings: Gemini `gemini-embedding-001` only. The model selector does not change embeddings.
- Free tiers only
- Tools: Tavily search, memory recall, RAG over uploaded documents
- Memory: SQLAlchemy + SQLite
- Vector DB: ChromaDB
- Streaming: SSE
- Deployment: backend on Render, frontend on Vercel
- Live frontend: `https://novaai-frontend-mocha.vercel.app/`
- Live backend: `https://novaai-backend-nton.onrender.com/`
- Render free-tier storage is temporary. SQLite, ChromaDB, and uploaded files reset on redeploy, restart, or idle spin-down.
- Memory recall is keyword-based. There is no profile long-term memory yet.

## Folder structure

backend/app/
  main.py            FastAPI app entry
  api/               chat, conversations, documents endpoints
  core/config.py     environment and keys
  db/                SQLAlchemy session and models
  schemas/           Pydantic request/response shapes
  services/          agent, memory, rag, tools

frontend/
  app/[locale]/        internal locale chat page; the public URL has no locale prefix
  app/icon.png         browser tab icon from public/logo.png
  components/          sidebar, chat window, composer, model selector, theme and language controls
  i18n/                next-intl cookie locale, request config, and navigation
  messages/            English and Roman Urdu UI strings
  lib/                 FastAPI helpers, including the chat SSE reader
  Talks only to FastAPI. No agent logic in Next.js.
  Phase 8 loads conversations, streams chat, and uploads documents from the browser.
  Phase 9 deletes uploaded documents, keeps errors user-safe, and restores the open conversation after a language switch.
  Chat messages are user content and are never translated.
  The public chat URL is `/`. English and Roman Urdu are chosen from the sidebar and stored in the `NEXT_LOCALE` cookie.
  `html` and `body` use `suppressHydrationWarning` so theme class changes and browser extensions that add attributes before React loads do not trip a hydration overlay.
