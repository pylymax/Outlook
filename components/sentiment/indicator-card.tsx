"use client"

import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowRight } from "lucide-react"

export function IndicatorCard({
  title,
  value,
  subtitle,
  href,
  intent = "neutral",
}: {
  title: string
  value: string
  subtitle?: string
  href: string
  intent?: "fear" | "greed" | "neutral"
}) {
  const ring =
    intent === "fear"
      ? "ring-red-200 dark:ring-red-900/40"
      : intent === "greed"
        ? "ring-emerald-200 dark:ring-emerald-900/40"
        : "ring-muted"
  const dot = intent === "fear" ? "bg-red-500" : intent === "greed" ? "bg-emerald-500" : "bg-muted-foreground/40"

  return (
    <Link href={href} className="block">
      <Card className={`h-full transition hover:shadow-md ring-1 ${ring}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium">{title}</CardTitle>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{value}</span>
            {subtitle && <span className="text-sm text-muted-foreground">{subtitle}</span>}
            <span className={`ml-auto inline-block h-2.5 w-2.5 rounded-full ${dot}`} aria-hidden="true" />
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
