# API

Phase 1 health, Phase 2 conversations, Phase 4 SSE chat, Phase 5 agent tools, Phase 6 documents, and Phase 8 frontend CORS are live. Later endpoints are still the planned contract until their `PLAN.md` phase lands.

Base URL (local): `http://127.0.0.1:8000`

The frontend talks only to this API. There is no agent logic in Next.js.

## Health

Live from Phase 1.

`GET /health`

Response:

```json
{ "status": "ok" }
```

## Conversations

Live from Phase 2.

`GET /conversations`

Returns conversations for `user_id = "local"`, newest first.

`POST /conversations`

Creates an empty conversation. The body may be empty, or `{ "title": "optional title" }`. If title is missing, it is `"New chat"`. Response includes `id`, `title`, `user_id`, and timestamps. `user_id` is always `"local"` in this phase.

`GET /conversations/{id}`

Returns one conversation and its `messages` list. A new conversation has an empty list. Unknown IDs return `404` with `{ "detail": "Conversation not found" }`.

## Chat

Live from Phase 4, with Phase 5 tools. `POST /chat` returns an SSE stream. The Phase 3 JSON reply is gone.

The agent may answer directly, call Tavily web search, call memory recall, or search uploaded documents. The client still receives only `token`, `done`, and `error` events. Tool results are not streamed as chat messages and are not saved in SQLite. The saved assistant message is the final reply only. If document search finds no match, the assistant says that no document matches.

The chat request may include an optional `model` field.

Allowed values:

- `openai/gpt-oss-120b` — default
- `openai/gpt-oss-20b`
- `qwen/qwen3.8-27b`

If `model` is missing or not in this list, the backend uses the default. The same `GROQ_API_KEY` is used for all three. Embeddings are not affected.

`POST /chat`

Request:

```json
{
  "conversation_id": "optional-existing-id",
  "message": "user text",
  "model": "openai/gpt-oss-120b"
}
```

If `conversation_id` is missing, the backend creates a new conversation.

The backend saves the user message before streaming starts. After the stream completes, it saves the full assistant message.

If the conversation title is still the default `"New chat"`, the backend sets it from the first user message, trimmed to 60 characters.

The response is `text/event-stream`. Event types:

- `token` — `data` is `{ "text": "piece of assistant text" }`
- `done` — `data` is `{ "conversation_id": "...", "model": "..." }`
- `error` — `data` is `{ "message": "Chat generation failed" }`

## Documents

Live from Phase 6.

`POST /documents`

Multipart upload. Form field name: `file`. Allowed types: PDF, TXT, and Markdown. Other types return `400` with `{ "detail": "Unsupported file type. Upload a PDF, TXT, or Markdown file." }`. A successful upload returns `id`, `filename`, `content_type`, `chunk_count`, and `created_at`.

`GET /documents`

Lists uploaded documents, newest first.

## Errors

From Phase 9, errors use one JSON shape:

```json
{ "detail": "short readable message" }
```

## CORS

From Phase 8, the browser calls FastAPI directly. Allowed origins come from `CORS_ORIGINS`. The default is `http://127.0.0.1:3000,http://localhost:3000`. Production origins are set in Phase 10.

The frontend reads the chat SSE stream with `fetch` and a readable-stream reader. It does not use `EventSource`, because chat is a `POST`.
