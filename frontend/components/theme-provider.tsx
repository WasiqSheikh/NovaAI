"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  // next-themes renders an inline script to apply the theme before paint.
  // Language switches remount this provider on the client, and React 19 warns
  // about executable script tags created there. The client copy never runs, so
  // mark it inert and leave the server HTML script unchanged.
  const scriptProps =
    typeof window === "undefined"
      ? props.scriptProps
      : { ...props.scriptProps, type: "application/json" }

  return (
    <NextThemesProvider {...props} scriptProps={scriptProps}>
      {children}
    </NextThemesProvider>
  )
}
