/**
 * FastAPI client helpers.
 *
 * The frontend talks only to FastAPI. There is no agent logic here and
 * there are no Next.js API routes.
 */

import type { ChatMessage, ConversationDetail, ConversationSummary } from "@/lib/types"

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000"

export class ApiError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

type ConversationOut = {
  id: string
  title: string
}

type MessageOut = {
  id: string
  role: string
  content: string
}

type ConversationDetailOut = ConversationOut & {
  messages: MessageOut[]
}

type DocumentOut = {
  id: string
  filename: string
  content_type: string
  chunk_count: number
  created_at: string
}

type ChatStreamHandlers = {
  onToken: (text: string) => void
  onDone: (payload: { conversation_id: string; model: string }) => void
  onError: (message: string) => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload: unknown = await response.json()
    if (isRecord(payload) && typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail
    }
  } catch {
    // The body was not JSON. Fall through to the status text.
  }

  return response.statusText || `Request failed (${response.status})`
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch {
    throw new ApiError("BACKEND_UNREACHABLE")
  }

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status)
  }

  return response
}

function toSummary(conversation: ConversationOut): ConversationSummary {
  return { id: conversation.id, title: conversation.title }
}

function toMessage(message: MessageOut): ChatMessage | null {
  if (message.role !== "user" && message.role !== "assistant") {
    return null
  }

  return {
    id: message.id,
    role: message.role,
    content: message.content,
  }
}

export async function getHealth(): Promise<{ status: string }> {
  const response = await request("/health")
  return (await response.json()) as { status: string }
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const response = await request("/conversations")
  const payload = (await response.json()) as ConversationOut[]
  return payload.map(toSummary)
}

export async function getConversation(conversationId: string): Promise<ConversationDetail> {
  const response = await request(`/conversations/${conversationId}`)
  const payload = (await response.json()) as ConversationDetailOut
  return {
    ...toSummary(payload),
    messages: payload.messages
      .map(toMessage)
      .filter((message): message is ChatMessage => message !== null),
  }
}

export async function uploadDocument(file: File): Promise<DocumentOut> {
  const body = new FormData()
  body.append("file", file)
  const response = await request("/documents", {
    method: "POST",
    body,
  })
  return (await response.json()) as DocumentOut
}

function parseSseBlock(block: string): { event: string; data: string } | null {
  let event = "message"
  const dataLines: string[] = []

  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(":")) {
      continue
    }

    if (rawLine.startsWith("event:")) {
      event = rawLine.slice(6).trim()
      continue
    }

    if (rawLine.startsWith("data:")) {
      const value = rawLine.slice(5)
      dataLines.push(value.startsWith(" ") ? value.slice(1) : value)
    }
  }

  if (dataLines.length === 0 && event === "message") {
    return null
  }

  return { event, data: dataLines.join("\n") }
}

function readJsonObject(data: string): Record<string, unknown> | null {
  try {
    const payload: unknown = JSON.parse(data)
    return isRecord(payload) ? payload : null
  } catch {
    return null
  }
}

export async function streamChat(
  input: { message: string; conversationId: string | null; model: string },
  handlers: ChatStreamHandlers
): Promise<void> {
  const response = await request("/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      message: input.message,
      conversation_id: input.conversationId,
      model: input.model,
    }),
  })

  if (!response.body) {
    throw new ApiError("CHAT_STREAM_MISSING")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let sawTerminalEvent = false

  const consume = (block: string) => {
    const parsed = parseSseBlock(block)
    if (!parsed) {
      return
    }

    const payload = readJsonObject(parsed.data)

    if (parsed.event === "token") {
      const text = payload && typeof payload.text === "string" ? payload.text : ""
      if (text) {
        handlers.onToken(text)
      }
      return
    }

    if (parsed.event === "done") {
      const conversationId =
        payload && typeof payload.conversation_id === "string" ? payload.conversation_id : ""
      const model = payload && typeof payload.model === "string" ? payload.model : input.model
      if (!conversationId) {
        handlers.onError("CHAT_STREAM_INVALID")
        sawTerminalEvent = true
        return
      }
      sawTerminalEvent = true
      handlers.onDone({ conversation_id: conversationId, model })
      return
    }

    if (parsed.event === "error") {
      const message =
        payload && typeof payload.message === "string" && payload.message.trim()
          ? payload.message
          : "CHAT_GENERATION_FAILED"
      sawTerminalEvent = true
      handlers.onError(message)
    }
  }

  while (true) {
    const { value, done } = await reader.read()
    buffer += decoder.decode(value, { stream: !done })
    buffer = buffer.replace(/\r\n/g, "\n")

    let separator = buffer.indexOf("\n\n")
    while (separator !== -1) {
      consume(buffer.slice(0, separator))
      buffer = buffer.slice(separator + 2)
      separator = buffer.indexOf("\n\n")
    }

    if (done) {
      break
    }
  }

  if (buffer.trim()) {
    consume(buffer)
  }

  if (!sawTerminalEvent) {
    throw new ApiError("CHAT_STREAM_INCOMPLETE")
  }
}
