# Architecture

## Workflow

User -> Next.js UI -> FastAPI -> LangGraph Agent
Agent decides: answer directly, or call a tool.
Tools: Tavily web search, RAG document search, memory recall.
Memory recall is a keyword search over past conversations. It skips the current conversation and returns at most 5 messages with title and date.
Agent loops until the answer is ready.
Tokens stream back to the UI via SSE.
Conversation is saved in SQLite via SQLAlchemy.
Each conversation has `user_id`, which defaults to `"local"` until login exists.
`DATABASE_URL` comes from `.env`. The SQLite file is gitignored.

Document upload flow:
Upload -> parse -> chunk -> embed (Gemini) -> store in ChromaDB.
On a question, the RAG tool retrieves matching chunks
and the agent answers from them.

History flow:
Sidebar lists conversations from the database.
Opening one loads its messages and gives the agent context.

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind, shadcn/ui
- Backend: FastAPI, LangGraph, LangChain
- LLM: Groq (chat), Gemini (embeddings) — free tiers only
- Tools: Tavily search, RAG over uploaded documents
- Memory: SQLAlchemy + SQLite
- Vector DB: ChromaDB
- Streaming: SSE
- Deployment: backend on Render, frontend on Vercel

## Folder structure

backend/app/
  main.py            FastAPI app entry
  api/               chat, conversations, documents endpoints
  core/config.py     environment and keys
  db/                SQLAlchemy session and models
  schemas/           Pydantic request/response shapes
  services/          agent, memory, rag, tools

frontend/
  Next.js app: chat window, sidebar, streaming UI.
  Talks only to FastAPI. No agent logic in Next.js.