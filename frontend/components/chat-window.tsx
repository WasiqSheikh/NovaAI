"use client"

import { useTranslations } from "next-intl"

import { Composer } from "@/components/composer"
import { EmptyChat } from "@/components/empty-chat"
import { MessageList } from "@/components/message-list"
import { SidebarTrigger } from "@/components/ui/sidebar"
import type { ChatModel } from "@/lib/models"
import type { ChatMessage, UploadedDocument } from "@/lib/types"

export function ChatWindow({
  title,
  messages,
  draft,
  onDraftChange,
  onSend,
  onSuggestion,
  model,
  onModelChange,
  documents,
  onDocumentsChange,
  sending,
  thinking,
  loadingMessages,
  disabled,
  error,
}: {
  title: string
  messages: ChatMessage[]
  draft: string
  onDraftChange: (value: string) => void
  onSend: () => void
  onSuggestion: (prompt: string) => void
  model: ChatModel
  onModelChange: (model: ChatModel) => void
  documents: UploadedDocument[]
  onDocumentsChange: (documents: UploadedDocument[]) => void
  sending: boolean
  thinking: boolean
  loadingMessages: boolean
  disabled: boolean
  error: string | null
}) {
  const t = useTranslations("App")

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header className="flex h-12 items-center gap-2 border-b px-3">
        <SidebarTrigger />
        <h1 className="truncate text-sm font-medium" dir="auto">
          {title}
        </h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        {loadingMessages ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">{t("loadingMessages")}</p>
        ) : messages.length === 0 && !thinking ? (
          <EmptyChat disabled={disabled} onSuggestion={onSuggestion} />
        ) : (
          <MessageList messages={messages} thinking={thinking} />
        )}
        {error ? (
          <p className="mx-auto w-full max-w-3xl px-4 pb-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <Composer
          value={draft}
          onChange={onDraftChange}
          onSend={onSend}
          model={model}
          onModelChange={onModelChange}
          documents={documents}
          onDocumentsChange={onDocumentsChange}
          disabled={disabled || sending}
        />
      </div>
    </div>
  )
}
