"use client"

import Image from "next/image"
import {
  CodeIcon,
  FileTextIcon,
  GlobeIcon,
  HistoryIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

const SUGGESTIONS = [
  {
    icon: GlobeIcon,
    titleKey: "webSearchTitle",
    promptKey: "webSearchPrompt",
  },
  {
    icon: FileTextIcon,
    titleKey: "documentTitle",
    promptKey: "documentPrompt",
  },
  {
    icon: CodeIcon,
    titleKey: "codeTitle",
    promptKey: "codePrompt",
  },
  {
    icon: HistoryIcon,
    titleKey: "memoryTitle",
    promptKey: "memoryPrompt",
  },
] as const

export function EmptyChat({
  disabled,
  onSuggestion,
}: {
  disabled?: boolean
  onSuggestion: (prompt: string) => void
}) {
  const t = useTranslations("Empty")
  const app = useTranslations("App")

  return (
    <Empty className="border-0">
      <EmptyHeader className="max-w-lg">
        <EmptyMedia>
          <Image
            src="/logo.png"
            alt={app("logoAlt")}
            width={72}
            height={72}
            className="size-18 rounded-2xl"
          />
        </EmptyMedia>
        <EmptyTitle>{t("title")}</EmptyTitle>
        <EmptyDescription>{t("description")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="w-full max-w-2xl">
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((suggestion) => {
            const Icon = suggestion.icon
            const prompt = t(suggestion.promptKey)

            return (
              <Button
                key={suggestion.titleKey}
                type="button"
                variant="outline"
                className="h-auto items-start justify-start gap-3 whitespace-normal px-3 py-3 text-start"
                disabled={disabled}
                onClick={() => onSuggestion(prompt)}
              >
                <Icon className="mt-0.5 size-4 text-primary" />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium">{t(suggestion.titleKey)}</span>
                  <span className="text-xs text-muted-foreground">{prompt}</span>
                </span>
              </Button>
            )
          })}
        </div>
      </EmptyContent>
    </Empty>
  )
}
