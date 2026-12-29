"use client"

import { useTranslations } from "next-intl"

import { CopyMessageButton } from "@/components/copy-message-button"
import { MarkdownMessage } from "@/components/markdown-message"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import {
  Message,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import type { ChatMessage } from "@/lib/types"

export function MessageList({
  messages,
  thinking,
}: {
  messages: ChatMessage[]
  thinking: boolean
}) {
  const t = useTranslations("App")

  return (
    <MessageScrollerProvider>
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent className="mx-auto w-full max-w-3xl px-4 py-6">
            {messages.map((message, index) => (
              <MessageScrollerItem
                key={message.id}
                messageId={message.id}
                scrollAnchor={index === messages.length - 1 && !thinking}
              >
                <Message align={message.role === "user" ? "end" : "start"}>
                  <MessageContent>
                    <MessageHeader>
                      {message.role === "user" ? t("you") : t("assistant")}
                    </MessageHeader>
                    {message.role === "user" ? (
                      <Bubble align="end" variant="secondary">
                        <BubbleContent dir="auto">{message.content}</BubbleContent>
                      </Bubble>
                    ) : (
                      <Bubble variant="ghost" className="max-w-full">
                        <BubbleContent className="w-full">
                          <MarkdownMessage content={message.content} />
                        </BubbleContent>
                      </Bubble>
                    )}
                    {message.role === "assistant" && message.content ? (
                      <MessageFooter>
                        <CopyMessageButton value={message.content} />
                      </MessageFooter>
                    ) : null}
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ))}
            {thinking ? (
              <MessageScrollerItem messageId="thinking" scrollAnchor>
                <Message align="start">
                  <MessageContent>
                    <MessageHeader>{t("assistant")}</MessageHeader>
                    <p className="text-sm text-muted-foreground">{t("thinking")}</p>
                  </MessageContent>
                </Message>
              </MessageScrollerItem>
            ) : null}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
