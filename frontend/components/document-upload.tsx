"use client"

import { PaperclipIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"

const ACCEPT = ".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"

export function DocumentUpload({
  fileName,
  onFileNameChange,
}: {
  fileName: string | null
  onFileNameChange: (name: string | null) => void
}) {
  const t = useTranslations("Upload")

  return (
    <div className="flex min-w-0 items-center gap-1">
      <input
        id="document-upload"
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          onFileNameChange(file ? file.name : null)
          event.target.value = ""
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={t("choose")}
        onClick={() => document.getElementById("document-upload")?.click()}
      >
        <PaperclipIcon />
      </Button>
      {fileName ? (
        <span className="flex max-w-40 items-center gap-1 truncate rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
          <span className="truncate">{fileName}</span>
          <button
            type="button"
            aria-label={t("remove")}
            className="text-foreground"
            onClick={() => onFileNameChange(null)}
          >
            <XIcon className="size-3" />
          </button>
        </span>
      ) : null}
    </div>
  )
}
