export type ChatRole = "user" | "assistant"

export type ChatMessage = {
  id: string
  role: ChatRole
  content: string
}

export type ConversationSummary = {
  id: string
  title: string
}

export type ConversationDetail = ConversationSummary & {
  messages: ChatMessage[]
}
