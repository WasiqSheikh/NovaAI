"use client"

import { useMemo, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { ChatSidebar } from "@/components/sidebar"
import { ChatWindow } from "@/components/chat-window"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getLocaleDirection } from "@/i18n/routing"
import { MOCK_ASSISTANT_REPLY, MOCK_CONVERSATIONS } from "@/lib/mock-data"
import { DEFAULT_MODEL, type ChatModel } from "@/lib/models"
import type { ChatMessage, Conversation } from "@/lib/types"

function titleFromMessage(message: string) {
  const trimmed = message.trim()
  return trimmed.length > 40 ? `${trimmed.slice(0, 40)}…` : trimmed
}

export function ChatApp() {
  const t = useTranslations("App")
  const locale = useLocale()
  const direction = getLocaleDirection(locale)
  const [conversations, setConversations] = useState<Conversation[]>(MOCK_CONVERSATIONS)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [model, setModel] = useState<ChatModel>(DEFAULT_MODEL)
  const [fileName, setFileName] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [activeId, conversations]
  )

  function startNewChat() {
    setActiveId(null)
    setDraft("")
    setFileName(null)
  }

  function sendMessage(text = draft) {
    const content = text.trim()
    if (!content || sending) {
      return
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    }

    let conversationId = activeId
    if (!conversationId) {
      conversationId = crypto.randomUUID()
      const conversation: Conversation = {
        id: conversationId,
        title: titleFromMessage(content),
        messages: [userMessage],
      }
      setConversations((current) => [conversation, ...current])
      setActiveId(conversationId)
    } else {
      setConversations((current) =>
        current.map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, messages: [...conversation.messages, userMessage] }
            : conversation
        )
      )
    }

    setDraft("")
    setSending(true)

    const assistantId = crypto.randomUUID()
    const reply = MOCK_ASSISTANT_REPLY
    let index = 0

    const timer = window.setInterval(() => {
      index += 3
      const partial = reply.slice(0, index)
      setConversations((current) =>
        current.map((conversation) => {
          if (conversation.id !== conversationId) {
            return conversation
          }
          const withoutAssistant = conversation.messages.filter(
            (message) => message.id !== assistantId
          )
          return {
            ...conversation,
            messages: [
              ...withoutAssistant,
              { id: assistantId, role: "assistant", content: partial },
            ],
          }
        })
      )

      if (index >= reply.length) {
        window.clearInterval(timer)
        setSending(false)
      }
    }, 16)
  }

  return (
    <SidebarProvider>
      <ChatSidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNewChat={startNewChat}
        side={direction === "rtl" ? "right" : "left"}
        dir={direction}
      />
      <SidebarInset className="min-h-svh">
        <ChatWindow
          title={activeConversation?.title ?? t("newChat")}
          messages={activeConversation?.messages ?? []}
          draft={draft}
          onDraftChange={setDraft}
          onSend={() => sendMessage()}
          onSuggestion={(prompt) => sendMessage(prompt)}
          model={model}
          onModelChange={setModel}
          fileName={fileName}
          onFileNameChange={setFileName}
          sending={sending}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
