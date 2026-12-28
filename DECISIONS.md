# Decisions

## 2026-12-28 — Project name is NovaAI

**Decision:** Docs and UI use the name NovaAI.

**Reason:** The project folder is `NovaAI`. The Cursor rules file still says WasiqGPT; that label is outdated.

## 2026-12-28 — Groq chat model

**Decision:** Chat uses Groq model `openai/gpt-oss-120b`.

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

**Decision:** The memory recall tool searches saved past conversations in SQLite and returns matching messages.

**Reason:** Current-thread history is already loaded when a conversation is opened. The tool is for finding facts from earlier chats.

## 2026-12-28 — Frontend package manager

**Decision:** The Next.js app will use npm unless you ask for a different tool.

**Reason:** The stack rules require `uv` for Python. They do not name a JavaScript package manager. npm is the default for a standard Next.js setup.

## 2026-12-28 — Local ports

**Decision:** Backend `http://127.0.0.1:8000`. Frontend `http://127.0.0.1:3000`.

**Reason:** These are the usual local defaults for FastAPI and Next.js, and they keep CORS simple in Phase 8.
