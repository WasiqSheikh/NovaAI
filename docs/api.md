# API

Phase 1 health, Phase 2 conversations, Phase 4 SSE chat, Phase 5 agent tools, Phase 6 documents, Phase 8 frontend CORS, and Phase 9 document delete plus the early chat `meta` event are live. Memory recall is a keyword search, not a semantic profile store.

Base URL (local): `http://127.0.0.1:8000`

Base URL (deployed): `https://novaai-backend-nton.onrender.com`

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

The agent may answer directly, call Tavily web search, call memory recall, or search uploaded documents. Memory recall is keyword-based: it matches past message text with SQLite `ILIKE`, excludes the current conversation, and returns at most 5 messages. The client still receives `meta`, `token`, `done`, and `error` events. Tool results are not streamed as chat messages and are not saved in SQLite. The saved assistant message is the final reply only. If document search finds no match, the assistant says that no document matches.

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

- `meta` — sent immediately after the conversation is created or found and the user message is saved, before model tokens. `data` is `{ "conversation_id": "...", "model": "..." }`
- `token` — `data` is `{ "text": "piece of assistant text" }`
- `done` — `data` is `{ "conversation_id": "...", "model": "..." }`
- `error` — `data` is `{ "message": "Chat generation failed", "conversation_id": "..." }`

The frontend uses `meta` to select the conversation before the reply finishes. If generation fails after `meta`, the conversation stays selected and the saved user message remains available.

## Documents

Live from Phase 6.

`POST /documents`

Multipart upload. Form field name: `file`. Allowed types: PDF, TXT, and Markdown. Other types return `400` with `{ "detail": "Unsupported file type. Upload a PDF, TXT, or Markdown file." }`. A successful upload returns `id`, `filename`, `content_type`, `chunk_count`, and `created_at`.

`GET /documents`

Lists uploaded documents, newest first.

`DELETE /documents/{document_id}`

Deletes the SQLite document row, every ChromaDB chunk for that `document_id`, and the saved file in `backend/uploads`. Success returns `204` with an empty body. An unknown id returns `404` with `{ "detail": "Document not found" }`. If chunk, file, or database deletion fails in a way that could leave the document searchable, the response is `500` with `{ "detail": "Could not delete the document" }` and the API does not report success.

Uploaded documents are global to NovaAI. Starting a new chat does not delete them.

## Errors

HTTP errors use one JSON shape:

```json
{ "detail": "short readable message" }
```

The frontend keeps machine-readable codes such as `BACKEND_UNREACHABLE` and `CHAT_STREAM_INCOMPLETE` out of the UI. It shows localized English or Roman Urdu text instead. The unreachable-backend message does not include a local address. Safe validation details, such as an unsupported file type or a file with no extractable text, may be mapped to localized messages. Raw backend or internal details are not appended to UI errors.

## CORS

From Phase 8, the browser calls FastAPI directly. Allowed origins come from `CORS_ORIGINS`. The default is `http://127.0.0.1:3000,http://localhost:3000`. The deployed backend uses `CORS_ORIGINS=https://novaai-frontend-mocha.vercel.app`. Do not hardcode that origin in source.

The frontend reads the chat SSE stream with `fetch` and a readable-stream reader. It does not use `EventSource`, because chat is a `POST`.
