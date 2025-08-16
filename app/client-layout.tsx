"use client"
import "@/styles/globals.css"
import { Inter } from "next/font/google"
import type React from "react"
import { useState, useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { useCountry } from "@/context/country-context"
import { useResizeObserverFix } from "@/hooks/use-resize-observer-fix"
import { AppSidebar } from "@/components/app-sidebar"
import { Sidebar, SidebarHeader, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Send } from "lucide-react"

const inter = Inter({ subsets: ["latin"] })

// Default export added
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return <LayoutContent>{children}</LayoutContent>
}

// Named export for LayoutContent
export function LayoutContent({ children }: { children: React.ReactNode }) {
  const { country, setCountry } = useCountry()
  const [pageTitle, setPageTitle] = useState("")
  const [showPageTitle, setShowPageTitle] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  useResizeObserverFix()

  const isCryptoPage = pathname === "/crypto"

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY
      const titleElement = document.querySelector("h1[data-page-title]") || document.querySelector("h1")

      if (titleElement) {
        const titleRect = titleElement.getBoundingClientRect()
        const titleText = titleElement.textContent || ""

        if (titleRect.bottom < 100 && titleText !== pageTitle) {
          setPageTitle(titleText)
          setShowPageTitle(true)
        } else if (titleRect.bottom >= 100) {
          setShowPageTitle(false)
        }
      }
    }

    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [pageTitle])

  const handleOutlookClick = () => {
    console.log("[v0] Outlook logo clicked, navigating to home")
    window.location.href = "/"
  }

  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <SidebarProvider>
          <div className="min-h-screen bg-black group/sidebar">
            <Sidebar className="fixed left-0 top-0 h-full bg-black z-50 shadow-lg border-r border-muted transition-all duration-300 ease-in-out data-[state=collapsed]:w-20">
              <SidebarHeader className="bg-black py-6 border-b border-muted transition-all duration-300 ease-in-out data-[state=collapsed]:py-4">
                <div
                  className="flex items-center gap-2 px-4 py-3 cursor-pointer hover:bg-gray-800 rounded-lg transition-all duration-200 ease-in-out data-[state=collapsed]/sidebar:justify-center data-[state=collapsed]/sidebar:p-3 data-[state=collapsed]/sidebar:aspect-square"
                  onClick={handleOutlookClick}
                >
                  <Send className="h-8 w-8 text-white flex-shrink-0 transition-all duration-300 ease-in-out" />
                  <div className="flex flex-col items-start group-data-[state=collapsed]/sidebar:hidden transition-all duration-300 ease-in-out">
                    <h1 className="text-xl font-bold text-white">Outlook</h1>
                    <p className="text-xs text-gray-400">by Maxim Pylypiuk</p>
                  </div>
                </div>
              </SidebarHeader>
              <AppSidebar />
            </Sidebar>

            <div className="ml-64 group-data-[state=collapsed]/sidebar:ml-20 transition-all duration-300 ease-in-out">
              <header className="sticky top-0 flex shrink-0 items-center gap-4 px-6 bg-black h-20 z-40 border-b border-muted transition-all duration-300 ease-in-out">
                <SidebarTrigger className="-ml-1 text-white hover:bg-gray-800 transition-colors duration-200" />

                <div
                  className={`text-lg font-semibold text-white transition-all duration-300 ease-in-out ${showPageTitle ? "opacity-100 transform translate-y-0" : "opacity-100"}`}
                >
                  {showPageTitle ? pageTitle : "Overview"}
                </div>

                {/* Country selector moved to header - hidden on crypto page */}
                {!isCryptoPage && (
                  <div className="ml-auto flex items-center gap-2 transition-all duration-300 ease-in-out">
                    <button
                      onClick={() => setCountry("us")}
                      className={`p-1 rounded-sm transition-all duration-200 ease-in-out transform scale-120 ${
                        country === "us" ? "ring-2 ring-white" : "hover:ring-1 hover:ring-gray-600"
                      }`}
                    >
                      <img src="/images/us-flag.png" alt="US Flag" className="h-10 rounded-sm object-contain" />
                    </button>
                    <button
                      onClick={() => setCountry("ca")}
                      className={`p-1 rounded-sm transition-all duration-200 ease-in-out transform scale-120 ${
                        country === "ca" ? "ring-2 ring-white" : "hover:ring-1 hover:ring-gray-600"
                      }`}
                    >
                      <img
                        src="/images/canada-flag.png"
                        alt="Canadian Flag"
                        className="h-10 rounded-sm object-contain"
                      />
                    </button>
                  </div>
                )}
              </header>

              <main className="flex-1 overflow-auto p-6 bg-black pt-6 min-h-screen transition-all duration-300 ease-in-out">
                {children}
              </main>
            </div>
          </div>
        </SidebarProvider>
      </body>
    </html>
  )
}
