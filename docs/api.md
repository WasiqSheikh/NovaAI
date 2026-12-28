# API

This is the planned contract. Endpoints are added as `PLAN.md` phases land. Until a phase is done, treat that part of this file as a target, not as live behavior.

Base URL (local): `http://127.0.0.1:8000`

The frontend talks only to this API. There is no agent logic in Next.js.

## Health

Available from Phase 1.

`GET /health`

Response:

```json
{ "status": "ok" }
```

## Conversations

Available from Phase 2.

`GET /conversations`

Returns conversations for `user_id = "local"`, newest first.

`POST /conversations`

Creates an empty conversation. Response includes `id`, `title`, `user_id`, and timestamps.

`GET /conversations/{id}`

Returns one conversation and its messages. Unknown IDs return an error.

## Chat

Phase 3 adds a temporary JSON chat endpoint for testing the agent.

From Phase 4, chat uses SSE:

`POST /chat`

Request:

```json
{
  "conversation_id": "optional-existing-id",
  "message": "user text"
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
