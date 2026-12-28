"use client"

import { useTheme } from "next-themes"
import { useTranslations } from "next-intl"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const THEMES = ["light", "dark", "system"] as const

type ThemeName = (typeof THEMES)[number]

export function ThemeToggle() {
  const t = useTranslations("Theme")
  const { theme, setTheme } = useTheme()
  const value = THEMES.includes(theme as ThemeName) ? (theme as ThemeName) : "dark"

  const items = THEMES.map((themeName) => ({
    label: t(themeName),
    value: themeName,
  }))

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next && THEMES.includes(next as ThemeName)) {
          setTheme(next)
        }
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
