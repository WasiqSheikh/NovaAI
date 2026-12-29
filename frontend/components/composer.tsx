"use client"

import { ArrowUpIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { DocumentUpload } from "@/components/document-upload"
import { ModelSelector } from "@/components/model-selector"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import type { ChatModel } from "@/lib/models"
import type { UploadedDocument } from "@/lib/types"

export function Composer({
  value,
  onChange,
  onSend,
  model,
  onModelChange,
  documents,
  onDocumentsChange,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  model: ChatModel
  onModelChange: (model: ChatModel) => void
  documents: UploadedDocument[]
  onDocumentsChange: (documents: UploadedDocument[]) => void
  disabled?: boolean
}) {
  const t = useTranslations("Composer")
  const canSend = value.trim().length > 0 && !disabled

  return (
    <form
      className="mx-auto w-full max-w-3xl px-4 pb-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) {
          onSend()
        }
      }}
    >
      <InputGroup className="rounded-2xl bg-background">
        <InputGroupTextarea
          value={value}
          disabled={disabled}
          placeholder={t("placeholder")}
          rows={2}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              if (canSend) {
                onSend()
              }
            }
          }}
        />
        <InputGroupAddon align="block-end" className="justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <DocumentUpload
              documents={documents}
              onDocumentsChange={onDocumentsChange}
              disabled={disabled}
            />
            <ModelSelector value={model} onChange={onModelChange} />
          </div>
          <InputGroupButton
            type="submit"
            size="icon-sm"
            variant="default"
            disabled={!canSend}
            aria-label={t("send")}
          >
            <ArrowUpIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {t("disclaimer")}
      </p>
    </form>
  )
}
