# API

Phase 1 health, Phase 2 conversations, and Phase 3 temporary JSON chat are live. Later endpoints are still the planned contract until their `PLAN.md` phase lands.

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

Phase 3 temporary JSON chat is live. It does not stream and does not save messages yet.

From Phase 3, the chat request may include an optional `model` field.

Allowed values:

- `openai/gpt-oss-120b` — default
- `openai/gpt-oss-20b`
- `qwen/qwen3.8-27b`

If `model` is missing or not in this list, the backend uses the default. The same `GROQ_API_KEY` is used for all three. Embeddings are not affected.

`POST /chat`

Phase 3 request:

```json
{
  "message": "user text",
  "model": "openai/gpt-oss-120b"
}
```

Phase 3 response:

```json
{
  "reply": "assistant text",
  "model": "openai/gpt-oss-120b"
}
```

`model` in the response is the model actually used after validation and fallback.

From Phase 4, chat uses SSE:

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

The response is an SSE stream. Planned event types:

- `token` — a piece of assistant text
- `done` — stream finished; includes `conversation_id`
- `error` — stream failed; includes a short message

The backend saves the user message and the full assistant message.

From Phase 4, if the conversation title is empty, the backend sets it from the first user message, trimmed to 60 characters.

## Documents

Available from Phase 6.

`POST /documents`

Multipart upload. Allowed types: PDF, TXT, Markdown.

`GET /documents`

Lists uploaded documents.

## Errors

From Phase 9, errors use one JSON shape:

```json
{ "detail": "short readable message" }
```

## CORS

From Phase 8, the local frontend origin `http://127.0.0.1:3000` is allowed. Production origins are set in Phase 10.
