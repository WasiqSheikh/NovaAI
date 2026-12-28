"use client"

import type { Components } from "react-markdown"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { useTranslations } from "next-intl"

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@/components/ui/code-block"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"

function HighlightedCode({
  language,
  value,
}: {
  language: string
  value: string
}) {
  const t = useTranslations("Messages")
  const lines = useHighlightedCode(value, language)

  return (
    <CodeBlock className="my-3" dir="ltr">
      <CodeBlockCopyButton value={value} aria-label={t("copy")} />
      <CodeBlockContent>
        {lines.map((line, index) => (
          <span key={index} className="block">
            {line}
          </span>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}

const components: Components = {
  code({ className, children, ...props }) {
    const match = /language-(\w+)/.exec(className ?? "")
    const value = String(children).replace(/\n$/, "")

    if (match) {
      return <HighlightedCode language={match[1]} value={value} />
    }

    return (
      <code
        className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
        {...props}
      >
        {children}
      </code>
    )
  },
  pre({ children }) {
    return <>{children}</>
  },
  a({ href, children }) {
    return (
      <a
        href={href}
        className="text-primary underline underline-offset-2"
        target="_blank"
        rel="noreferrer"
      >
        {children}
      </a>
    )
  },
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="markdown-body text-sm leading-7" dir="auto">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
