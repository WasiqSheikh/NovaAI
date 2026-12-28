"use client"

import { useTransition } from "react"
import { hasLocale, useLocale, useTranslations } from "next-intl"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { usePathname, useRouter } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"

export function LanguageSwitcher() {
  const t = useTranslations("Language")
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const items = routing.locales.map((value) => ({
    label: t(value),
    value,
  }))

  return (
    <Select
      items={items}
      value={locale}
      disabled={isPending}
      onValueChange={(next) => {
        if (!hasLocale(routing.locales, next) || next === locale) {
          return
        }

        startTransition(() => {
          router.replace(pathname, { locale: next })
        })
      }}
    >
      <SelectTrigger size="sm" aria-label={t("label")} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
