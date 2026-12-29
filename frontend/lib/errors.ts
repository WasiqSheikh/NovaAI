import { ApiError } from "@/lib/api"

export type UploadErrorKey = "unsupported" | "empty" | "unreachable" | "generic"
export type ChatErrorKey = "unreachable" | "incomplete" | "generic"

const UNSUPPORTED_DETAIL =
  "Unsupported file type. Upload a PDF, TXT, or Markdown file."
const EMPTY_DETAILS = new Set([
  "Could not extract text from this file.",
  "Could not read this file as text.",
])

export function logTechnicalError(context: string, error: unknown) {
  console.error(context, error)
}

export function isBackendUnreachable(error: unknown) {
  return error instanceof ApiError && error.code === "BACKEND_UNREACHABLE"
}

export function uploadErrorKey(error: unknown): UploadErrorKey {
  if (isBackendUnreachable(error)) {
    return "unreachable"
  }

  if (error instanceof ApiError && error.detail === UNSUPPORTED_DETAIL) {
    return "unsupported"
  }

  if (error instanceof ApiError && error.detail && EMPTY_DETAILS.has(error.detail)) {
    return "empty"
  }

  return "generic"
}

export function chatErrorKey(error: unknown): ChatErrorKey {
  if (isBackendUnreachable(error)) {
    return "unreachable"
  }

  if (error instanceof ApiError && error.code === "CHAT_STREAM_INCOMPLETE") {
    return "incomplete"
  }

  return "generic"
}

export function streamErrorKey(code: string): ChatErrorKey {
  if (code === "CHAT_STREAM_INCOMPLETE") {
    return "incomplete"
  }

  return "generic"
}
