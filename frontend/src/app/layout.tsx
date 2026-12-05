import type { Metadata, Viewport } from "next"
import Script from "next/script"
import type { ReactNode } from "react"
import { AppHeader } from "@/components/layout/app-header"
import { Providers } from "@/components/layout/providers"
import { THEME_SCRIPT } from "@/lib/theme"
import "./globals.css"

export const metadata: Metadata = {
  title: "CNC Route Planner",
  description: "Machining route from a STEP model",
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafbfc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
  colorScheme: "light dark",
}

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="ru" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <Script id="theme" strategy="beforeInteractive">
          {THEME_SCRIPT}
        </Script>
        <Providers>
          <AppHeader />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
      </body>
    </html>
  )
}
