import type React from "react"
import { CountryProvider } from "@/context/country-context"
import { LayoutContent } from "./client-layout"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <CountryProvider>
      <LayoutContent>{children}</LayoutContent>
    </CountryProvider>
  )
}


import './globals.css'

export const metadata = {
      generator: 'v0.app'
    };
