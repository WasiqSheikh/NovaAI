"use client"

import Image from "next/image"
import { MessageSquareIcon, PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import type { ConversationSummary } from "@/lib/types"

export function ChatSidebar({
  conversations,
  activeId,
  loading,
  loadFailed,
  disabled,
  onSelect,
  onNewChat,
  side,
  dir,
}: {
  conversations: ConversationSummary[]
  activeId: string | null
  loading: boolean
  loadFailed: boolean
  disabled: boolean
  onSelect: (id: string) => void
  onNewChat: () => void
  side: "left" | "right"
  dir: "ltr" | "rtl"
}) {
  const t = useTranslations("App")

  return (
    <Sidebar side={side} dir={dir}>
      <SidebarHeader className="gap-3 p-3">
        <div className="flex items-center gap-2 px-1">
          <Image
            src="/logo.png"
            alt={t("logoAlt")}
            width={28}
            height={28}
            className="size-7 rounded-md"
          />
          <span className="text-sm font-semibold tracking-tight">{t("name")}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start"
          disabled={disabled}
          onClick={onNewChat}
        >
          <PlusIcon />
          {t("newChat")}
        </Button>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("chats")}</SidebarGroupLabel>
          <SidebarGroupContent>
            {loading ? (
              <p className="px-2 py-1 text-xs text-muted-foreground">
                {t("loadingConversations")}
              </p>
            ) : loadFailed ? (
              <p className="px-2 py-1 text-xs text-destructive">
                {t("conversationsError")}
              </p>
            ) : conversations.length === 0 ? (
              <p className="px-2 py-1 text-xs text-muted-foreground">
                {t("noConversations")}
              </p>
            ) : (
              <SidebarMenu>
                {conversations.map((conversation) => (
                  <SidebarMenuItem key={conversation.id}>
                    <SidebarMenuButton
                      isActive={conversation.id === activeId}
                      tooltip={conversation.title}
                      disabled={disabled}
                      onClick={() => onSelect(conversation.id)}
                    >
                      <MessageSquareIcon />
                      <span dir="auto">{conversation.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="gap-2 p-3">
        <ThemeToggle />
        <LanguageSwitcher />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
