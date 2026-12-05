import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { AppHeader } from "@/components/layout/app-header"
import { Providers } from "@/components/layout/providers"
import "./globals.css"

export const metadata: Metadata = {
  title: "CNC Route Planner",
  description: "Machining route from a STEP model",
}

export const viewport: Viewport = { themeColor: "#0b0b0d", colorScheme: "dark" }

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="ru" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Providers>
          <AppHeader />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
      </body>
    </html>
  )
}
