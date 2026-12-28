"use client"

import { Composer } from "@/components/composer"
import { EmptyChat } from "@/components/empty-chat"
import { MessageList } from "@/components/message-list"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { ChatModel } from "@/lib/models"
import type { ChatMessage } from "@/lib/types"

export function ChatWindow({
  title,
  messages,
  draft,
  onDraftChange,
  onSend,
  onSuggestion,
  model,
  onModelChange,
  fileName,
  onFileNameChange,
  sending,
}: {
  title: string
  messages: ChatMessage[]
  draft: string
  onDraftChange: (value: string) => void
  onSend: () => void
  onSuggestion: (prompt: string) => void
  model: ChatModel
  onModelChange: (model: ChatModel) => void
  fileName: string | null
  onFileNameChange: (name: string | null) => void
  sending: boolean
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-12 items-center gap-2 border-b px-3">
        <SidebarTrigger />
        <h1 className="truncate text-sm font-medium" dir="auto">
          {title}
        </h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        {messages.length === 0 ? (
          <EmptyChat onSuggestion={onSuggestion} />
        ) : (
          <MessageList messages={messages} />
        )}
        <Composer
          value={draft}
          onChange={onDraftChange}
          onSend={onSend}
          model={model}
          onModelChange={onModelChange}
          fileName={fileName}
          onFileNameChange={onFileNameChange}
          disabled={sending}
        />
      </div>
    </div>
  )
}
