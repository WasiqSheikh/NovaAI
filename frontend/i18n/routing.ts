import { defineRouting } from "next-intl/routing"

export const routing = defineRouting({
  locales: ["en", "ur"],
  defaultLocale: "en",
  localePrefix: "never",
  localeCookie: {
    maxAge: 60 * 60 * 24 * 365,
  },
})

export const rtlLocales = [] as const

export function getLocaleDirection(locale: string) {
  return rtlLocales.includes(locale as (typeof rtlLocales)[number]) ? "rtl" : "ltr"
}

export function getHtmlLang(locale: string) {
  return locale === "ur" ? "ur-Latn" : locale
}
