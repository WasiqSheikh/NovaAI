export const ALLOWED_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
] as const

export type ChatModel = (typeof ALLOWED_MODELS)[number]

export const DEFAULT_MODEL: ChatModel = "openai/gpt-oss-120b"

export const MODEL_LABELS: Record<ChatModel, string> = {
  "openai/gpt-oss-120b": "GPT-OSS 120B",
  "openai/gpt-oss-20b": "GPT-OSS 20B",
  "qwen/qwen3.8-27b": "Qwen 3.8 27B",
}
