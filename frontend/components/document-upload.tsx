"use client"

import { useState } from "react"
import { PaperclipIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { deleteDocument, uploadDocument } from "@/lib/api"
import { logTechnicalError, uploadErrorKey } from "@/lib/errors"
import type { UploadedDocument } from "@/lib/types"

const ACCEPT = ".pdf,.txt,.md,.markdown,application/pdf,text/plain,text/markdown"
const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md", ".markdown"]

type UploadState = "idle" | "uploading" | "success" | "error"

function isAllowedFile(file: File) {
  const name = file.name.toLowerCase()
  return ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension))
}

export function DocumentUpload({
  documents,
  onDocumentsChange,
  disabled,
}: {
  documents: UploadedDocument[]
  onDocumentsChange: (documents: UploadedDocument[]) => void
  disabled?: boolean
}) {
  const t = useTranslations("Upload")
  const app = useTranslations("App")
  const [status, setStatus] = useState<UploadState>("idle")
  const [detail, setDetail] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function showUploadError(caught: unknown) {
    logTechnicalError("Document upload failed", caught)
    const key = uploadErrorKey(caught)
    if (key === "unreachable") {
      setDetail(app("backendUnreachable"))
      return
    }
    if (key === "unsupported") {
      setDetail(t("unsupported"))
      return
    }
    if (key === "empty") {
      setDetail(t("empty"))
      return
    }
    setDetail(t("error"))
  }

  async function handleFile(file: File | undefined) {
    if (!file || disabled || deletingId) {
      return
    }

    if (!isAllowedFile(file)) {
      setStatus("error")
      setDetail(t("unsupported"))
      return
    }

    setStatus("uploading")
    setDetail(null)

    try {
      const uploaded = await uploadDocument(file)
      onDocumentsChange([uploaded, ...documents.filter((document) => document.id !== uploaded.id)])
      setStatus("success")
    } catch (caught) {
      setStatus("error")
      showUploadError(caught)
    }
  }

  async function handleRemove(documentId: string) {
    if (disabled || deletingId || status === "uploading") {
      return
    }

    setDeletingId(documentId)
    setDetail(null)

    try {
      await deleteDocument(documentId)
      onDocumentsChange(documents.filter((document) => document.id !== documentId))
      setStatus("idle")
    } catch (caught) {
      logTechnicalError("Document delete failed", caught)
      setStatus("error")
      setDetail(
        uploadErrorKey(caught) === "unreachable" ? app("backendUnreachable") : t("deleteError")
      )
    } finally {
      setDeletingId(null)
    }
  }

  const busy = disabled || status === "uploading" || deletingId !== null

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <input
          id="document-upload"
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={busy}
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
          disabled={busy}
          aria-label={t("choose")}
          onClick={() => document.getElementById("document-upload")?.click()}
        >
          <PaperclipIcon />
        </Button>
        {documents.map((uploaded) => (
          <span
            key={uploaded.id}
            className="flex max-w-40 items-center gap-1 truncate rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
          >
            <span className="truncate">{uploaded.filename}</span>
            <button
              type="button"
              aria-label={t("remove")}
              className="text-foreground disabled:cursor-not-allowed"
              disabled={busy}
              onClick={() => {
                void handleRemove(uploaded.id)
              }}
            >
              <XIcon className="size-3" />
            </button>
          </span>
        ))}
      </div>
      {status === "uploading" ? (
        <p className="px-1 text-xs text-muted-foreground">{t("uploading")}</p>
      ) : null}
      {deletingId ? (
        <p className="px-1 text-xs text-muted-foreground">{t("deleting")}</p>
      ) : null}
      {status === "success" && !deletingId ? (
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
