# Architecture

## Workflow

User -> Next.js UI -> FastAPI -> LangGraph Agent
The UI can choose a Groq chat model. FastAPI validates it and falls back to `openai/gpt-oss-120b` if needed.
Agent decides: answer directly, search the web with Tavily, recall past conversations, or search uploaded documents.
Tools: Tavily web search, memory recall, and RAG document search.
Memory recall is a keyword search over past conversations. It skips the current conversation and returns at most 5 messages with title and date.
Agent loops until the answer is ready.
Tokens stream back to the UI via SSE. Tool results stay inside the agent loop. Only the final assistant reply is saved.
The user message is saved before streaming. The full assistant reply is saved after streaming.
Follow-up questions load earlier messages from the same conversation.
The assistant system prompt says it is Nova AI. It searches for current or time-sensitive information, recalls past conversations when the user refers to them, searches uploaded documents when asked, says so when no document matches, and otherwise answers directly.
Conversation is saved in SQLite via SQLAlchemy.
Each conversation has `user_id`, which defaults to `"local"` until login exists.
`DATABASE_URL`, `GROQ_API_KEY`, `TAVILY_API_KEY`, `GOOGLE_API_KEY`, `GEMINI_EMBEDDING_MODEL`, and `CHROMA_PATH` come from `.env`. The SQLite file, Chroma directory, and uploaded files are gitignored.

Document upload flow:
Upload -> parse -> chunk -> embed (Gemini `gemini-embedding-001`) -> store in ChromaDB.
Allowed types: PDF, TXT, and Markdown. Other types are rejected.
On a question, the RAG tool retrieves matching chunks and the agent answers from them.
If no chunk matches, the agent says that no document matches and does not invent an answer.

History flow:
Sidebar lists conversations from the database.
Opening one loads its messages and gives the agent context.

## Stack

- Frontend: Next.js (App Router), TypeScript, Tailwind, shadcn/ui
- Backend: FastAPI, LangGraph, LangChain
- LLM: Groq chat models `openai/gpt-oss-120b` (default), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`
- Embeddings: Gemini `gemini-embedding-001` only. The model selector does not change embeddings.
- Free tiers only
- Tools: Tavily search, memory recall, RAG over uploaded documents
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
  app/                 chat page and dark app shell
  components/          sidebar, chat window, composer, model selector
  lib/                 mock data now; FastAPI helpers in Phase 8
  Talks only to FastAPI. No agent logic in Next.js.
  Phase 7 uses local mock data and does not call the backend.
