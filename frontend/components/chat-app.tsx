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
  listDocuments,
  streamChat,
} from "@/lib/api"
import {
  chatErrorKey,
  isBackendUnreachable,
  logTechnicalError,
  streamErrorKey,
} from "@/lib/errors"
import { DEFAULT_MODEL, type ChatModel } from "@/lib/models"
import type { ChatMessage, ConversationSummary, UploadedDocument } from "@/lib/types"

export function ChatApp() {
  const t = useTranslations("App")
  const locale = useLocale()
  const direction = getLocaleDirection(locale)
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [activeTitle, setActiveTitle] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [model, setModel] = useState<ChatModel>(DEFAULT_MODEL)
  const [sending, setSending] = useState(false)
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [conversationsFailed, setConversationsFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const loadRequest = useRef(0)
  const documentsTouched = useRef(false)

  function updateDocuments(next: UploadedDocument[]) {
    documentsTouched.current = true
    setDocuments(next)
  }

  const refreshConversations = useCallback(async () => {
    const next = await listConversations()
    setConversations(next)
    return next
  }, [])

  const showChatError = useCallback(
    (caught: unknown) => {
      logTechnicalError("Chat request failed", caught)
      const key = chatErrorKey(caught)
      if (key === "unreachable") {
        setError(t("backendUnreachable"))
        return
      }
      if (key === "incomplete") {
        setError(t("chatIncomplete"))
        return
      }
      setError(t("chatError"))
    },
    [t]
  )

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
          logTechnicalError("Could not load conversations", caught)
          setConversationsFailed(true)
          setError(
            isBackendUnreachable(caught) ? t("backendUnreachable") : t("conversationsError")
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingConversations(false)
        }
      })

    listDocuments()
      .then((next) => {
        if (!cancelled && !documentsTouched.current) {
          setDocuments(next)
        }
      })
      .catch((caught: unknown) => {
        logTechnicalError("Could not load documents", caught)
      })

    return () => {
      cancelled = true
    }
  }, [locale, refreshConversations, t])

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
      logTechnicalError("Could not load conversation", caught)
      setError(
        isBackendUnreachable(caught) ? t("backendUnreachable") : t("conversationError")
      )
    } finally {
      if (loadRequest.current === requestId) {
        setLoadingMessages(false)
      }
    }
  }

  async function rememberConversation(conversationId: string) {
    setActiveId(conversationId)
    try {
      const next = await refreshConversations()
      const saved = next.find((conversation) => conversation.id === conversationId)
      if (saved) {
        setActiveTitle(saved.title)
      }
    } catch (caught) {
      logTechnicalError("Could not refresh conversations", caught)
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
          onMeta: (payload) => {
            savedConversationId = payload.conversation_id
            void rememberConversation(payload.conversation_id)
          },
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
          onError: (payload) => {
            if (payload.conversationId) {
              savedConversationId = payload.conversationId
              setActiveId(payload.conversationId)
            }
            logTechnicalError("Chat stream error", payload)
            const key = streamErrorKey(payload.code)
            setError(key === "incomplete" ? t("chatIncomplete") : t("chatError"))
          },
        }
      )
    } catch (caught) {
      if (caught instanceof ApiError && caught.conversationId) {
        savedConversationId = caught.conversationId
      }
      showChatError(caught)
    } finally {
      setSending(false)
    }

    try {
      if (savedConversationId) {
        const next = await refreshConversations()
        const saved = next.find((conversation) => conversation.id === savedConversationId)
        if (saved) {
          setActiveId(saved.id)
          setActiveTitle(saved.title)
        }
      }

      if (streamCompleted && savedConversationId) {
        const conversation = await getConversation(savedConversationId)
        setActiveTitle(conversation.title)
        setMessages(conversation.messages)
      }
    } catch (caught) {
      logTechnicalError("Could not refresh the saved conversation", caught)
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
          documents={documents}
          onDocumentsChange={updateDocuments}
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
