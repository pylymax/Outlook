"use client"

import { Sidebar, SidebarTrigger, SidebarHeader } from "@/components/ui/sidebar"
import { SocialSentimentTracker } from "@/components/social-sentiment-tracker"
import { useCountry } from "@/context/country-context"
import { AppSidebar } from "@/components/app-sidebar"
import { Send } from "lucide-react"

export default function SocialMediaSentimentPage() {
  const { country, setCountry } = useCountry()

  return (
    <div className="flex min-h-screen w-full bg-black text-white">
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <Send className="h-6 w-6" />
            <div className="flex flex-col items-start">
              <h1 className="text-xl font-bold">Outlook</h1>
              <p className="text-xs text-muted-foreground">by Maxim Pylypiuk</p>
            </div>
          </div>
        </SidebarHeader>
        <AppSidebar />
      </Sidebar>
      <div className="flex flex-1 flex-col">
        <header className="flex h-20 items-center gap-4 border-b bg-background/50 px-6 backdrop-blur">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold">Social Media Sentiment</h1>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setCountry("us")}
              className={`p-1 rounded-sm ${country === "us" ? "ring-2 ring-primary" : ""}`}
            >
              <img src="/images/USA.png" alt="US Flag" className="h-8 rounded-sm object-contain" />
            </button>
            <button
              onClick={() => setCountry("ca")}
              className={`p-1 rounded-sm ${country === "ca" ? "ring-2 ring-primary" : ""}`}
            >
              <img src="/images/canada.png" alt="Canadian Flag" className="h-8 rounded-sm object-contain" />
            </button>
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <SocialSentimentTracker />
        </main>
      </div>
    </div>
  )
}
