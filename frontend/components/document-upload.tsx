"use client"

import { useState } from "react"
import { PaperclipIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { ApiError, uploadDocument } from "@/lib/api"

const ACCEPT = ".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"]

type UploadState = "idle" | "uploading" | "success" | "error"

function isAllowedFile(file: File) {
  const name = file.name.toLowerCase()
  return ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension))
}

export function DocumentUpload({
  fileName,
  onFileNameChange,
  disabled,
}: {
  fileName: string | null
  onFileNameChange: (name: string | null) => void
  disabled?: boolean
}) {
  const t = useTranslations("Upload")
  const app = useTranslations("App")
  const [status, setStatus] = useState<UploadState>("idle")
  const [detail, setDetail] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file || disabled) {
      return
    }

    if (!isAllowedFile(file)) {
      setStatus("error")
      setDetail(t("unsupported"))
      onFileNameChange(null)
      return
    }

    setStatus("uploading")
    setDetail(null)
    onFileNameChange(file.name)

    try {
      const uploaded = await uploadDocument(file)
      onFileNameChange(uploaded.filename)
      setStatus("success")
    } catch (caught) {
      onFileNameChange(null)
      setStatus("error")
      if (caught instanceof ApiError && caught.message === "BACKEND_UNREACHABLE") {
        setDetail(app("backendUnreachable"))
      } else if (caught instanceof ApiError && caught.message) {
        setDetail(`${t("error")} ${caught.message}`)
      } else {
        setDetail(t("error"))
      }
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center gap-1">
        <input
          id="document-upload"
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={disabled || status === "uploading"}
          onChange={(event) => {
            const file = event.target.files?.[0]
            void handleFile(file)
            event.target.value = ""
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={disabled || status === "uploading"}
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
              disabled={status === "uploading"}
              onClick={() => {
                onFileNameChange(null)
                setStatus("idle")
                setDetail(null)
              }}
            >
              <XIcon className="size-3" />
            </button>
          </span>
        ) : null}
      </div>
      {status === "uploading" ? (
        <p className="px-1 text-xs text-muted-foreground">{t("uploading")}</p>
      ) : null}
      {status === "success" ? (
        <p className="px-1 text-xs text-muted-foreground">{t("success")}</p>
      ) : null}
      {status === "error" && detail ? (
        <p className="px-1 text-xs text-destructive" role="alert">
          {detail}
        </p>
      ) : null}
    </div>
  )
}
