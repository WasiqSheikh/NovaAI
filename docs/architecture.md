# Architecture

## Workflow

User -> Next.js UI -> FastAPI -> LangGraph Agent
The UI can choose a Groq chat model. FastAPI validates it and falls back to `openai/gpt-oss-120b` if needed.
Agent decides: answer directly, search the web with Tavily, or recall past conversations.
Tools: Tavily web search and memory recall. Document search comes in Phase 6.
Memory recall is a keyword search over past conversations. It skips the current conversation and returns at most 5 messages with title and date.
Agent loops until the answer is ready.
Tokens stream back to the UI via SSE. Tool results stay inside the agent loop. Only the final assistant reply is saved.
The user message is saved before streaming. The full assistant reply is saved after streaming.
Follow-up questions load earlier messages from the same conversation.
The assistant system prompt says it is Nova AI. It searches for current or time-sensitive information, recalls past conversations when the user refers to them, and otherwise answers directly.
Conversation is saved in SQLite via SQLAlchemy.
Each conversation has `user_id`, which defaults to `"local"` until login exists.
`DATABASE_URL`, `GROQ_API_KEY`, and `TAVILY_API_KEY` come from `.env`. The SQLite file is gitignored.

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
- LLM: Groq chat models `openai/gpt-oss-120b` (default), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`
- Embeddings: Gemini `gemini-embedding-001` only. The model selector does not change embeddings.
- Free tiers only
- Tools: Tavily search, memory recall. RAG over uploaded documents comes later.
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
  Next.js app: chat window, sidebar, model selector, streaming UI.
  Talks only to FastAPI. No agent logic in Next.js.
