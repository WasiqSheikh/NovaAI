"use client"

import { SparklesIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { SUGGESTION_PROMPTS } from "@/lib/mock-data"

export function EmptyChat({
  onSuggestion,
}: {
  onSuggestion: (prompt: string) => void
}) {
  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SparklesIcon />
        </EmptyMedia>
        <EmptyTitle>How can I help you today?</EmptyTitle>
        <EmptyDescription>
          Ask a question, pick a sample chat, or try one of these prompts.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="w-full max-w-lg">
        <div className="flex flex-col gap-2">
          {SUGGESTION_PROMPTS.map((prompt) => (
            <Button
              key={prompt}
              type="button"
              variant="outline"
              className="h-auto justify-start whitespace-normal py-2 text-left"
              onClick={() => onSuggestion(prompt)}
            >
              {prompt}
            </Button>
          ))}
        </div>
      </EmptyContent>
    </Empty>
  )
}
