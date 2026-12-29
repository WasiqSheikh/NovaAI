"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { ChatSidebar } from "@/components/sidebar"
import { ChatWindow } from "@/components/chat-window"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { getLocaleDirection } from "@/i18n/routing"
import {
  ApiError,
  getConversation,
  listConversations,
  streamChat,
} from "@/lib/api"
import { DEFAULT_MODEL, type ChatModel } from "@/lib/models"
import type { ChatMessage, ConversationSummary } from "@/lib/types"

function errorMessage(error: unknown, fallback: string, unreachable: string) {
  if (error instanceof ApiError && error.message === "BACKEND_UNREACHABLE") {
    return unreachable
  }

  if (error instanceof ApiError && error.message && error.message !== fallback) {
    return `${fallback} ${error.message}`
  }

  return fallback
}

export function ChatApp() {
  const t = useTranslations("App")
  const locale = useLocale()
  const direction = getLocaleDirection(locale)
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeTitle, setActiveTitle] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [model, setModel] = useState<ChatModel>(DEFAULT_MODEL)
  const [fileName, setFileName] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [conversationsFailed, setConversationsFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadRequest = useRef(0)

  const refreshConversations = useCallback(async () => {
    const next = await listConversations()
    setConversations(next)
    return next
  }, [])

  useEffect(() => {
    let cancelled = false

    refreshConversations()
      .then(() => {
        if (!cancelled) {
          setConversationsFailed(false)
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setConversationsFailed(true)
          setError(errorMessage(caught, t("conversationsError"), t("backendUnreachable")))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingConversations(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [refreshConversations, t])

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [activeId, conversations]
  )

  function startNewChat() {
    if (sending) {
      return
    }

    loadRequest.current += 1
    setActiveId(null)
    setActiveTitle(null)
    setMessages([])
    setDraft("")
    setFileName(null)
    setError(null)
    setLoadingMessages(false)
  }

  async function selectConversation(conversationId: string) {
    if (sending || conversationId === activeId) {
      return
    }

    const requestId = loadRequest.current + 1
    loadRequest.current = requestId
    setActiveId(conversationId)
    setActiveTitle(null)
    setMessages([])
    setDraft("")
    setError(null)
    setLoadingMessages(true)

    try {
      const conversation = await getConversation(conversationId)
      if (loadRequest.current !== requestId) {
        return
      }
      setActiveTitle(conversation.title)
      setMessages(conversation.messages)
    } catch (caught) {
      if (loadRequest.current !== requestId) {
        return
      }
      setError(errorMessage(caught, t("conversationError"), t("backendUnreachable")))
    } finally {
      if (loadRequest.current === requestId) {
        setLoadingMessages(false)
      }
    }
  }

  async function sendMessage(text = draft) {
    const content = text.trim()
    if (!content || sending) {
      return
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
    }
    const assistantId = crypto.randomUUID()
    const conversationId = activeId

    setMessages((current) => [...current, userMessage])
    setDraft("")
    setError(null)
    setSending(true)

    let savedConversationId = conversationId
    let streamCompleted = false

    try {
      await streamChat(
        { message: content, conversationId, model },
        {
          onToken: (token) => {
            setMessages((current) => {
              const existing = current.find((message) => message.id === assistantId)
              if (!existing) {
                return [...current, { id: assistantId, role: "assistant", content: token }]
              }

              return current.map((message) =>
                message.id === assistantId
                  ? { ...message, content: `${message.content}${token}` }
                  : message
              )
            })
          },
          onDone: (payload) => {
            streamCompleted = true
            savedConversationId = payload.conversation_id
            setActiveId(payload.conversation_id)
          },
          onError: (message) => {
            setError(
              message === "CHAT_GENERATION_FAILED" || message === "CHAT_STREAM_INVALID"
                ? t("chatError")
                : `${t("chatError")} ${message}`
            )
          },
        }
      )
    } catch (caught) {
      setError(errorMessage(caught, t("chatError"), t("backendUnreachable")))
    } finally {
      setSending(false)
    }

    try {
      const next = await refreshConversations()
      const saved = next.find((conversation) => conversation.id === savedConversationId)
      if (saved) {
        setActiveId(saved.id)
        setActiveTitle(saved.title)
      }

      if (streamCompleted && savedConversationId) {
        const conversation = await getConversation(savedConversationId)
        setActiveTitle(conversation.title)
        setMessages(conversation.messages)
      }
    } catch {
      // A completed reply should stay visible even if the sidebar refresh fails.
    }
  }

  const thinking = sending && messages.at(-1)?.role !== "assistant"
  const busy = sending || loadingMessages

  return (
    <SidebarProvider className="h-svh overflow-hidden">
      <ChatSidebar
        conversations={conversations}
        activeId={activeId}
        loading={loadingConversations}
        loadFailed={conversationsFailed}
        disabled={sending}
        onSelect={selectConversation}
        onNewChat={startNewChat}
        side={direction === "rtl" ? "right" : "left"}
        dir={direction}
      />
      <SidebarInset className="h-svh min-h-0 overflow-hidden">
        <ChatWindow
          title={activeConversation?.title ?? activeTitle ?? t("newChat")}
          messages={messages}
          draft={draft}
          onDraftChange={setDraft}
          onSend={() => sendMessage()}
          onSuggestion={(prompt) => sendMessage(prompt)}
          model={model}
          onModelChange={setModel}
          fileName={fileName}
          onFileNameChange={setFileName}
          sending={sending}
          thinking={thinking}
          loadingMessages={loadingMessages}
          disabled={busy}
          error={error}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}
