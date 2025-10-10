"use client"

import type * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export function SentimentPageLayout({
  title,
  description,
  whatItShows,
  insights,
  metric,
  children,
  className,
}: {
  title: string
  description: React.ReactNode
  whatItShows: React.ReactNode
  insights: React.ReactNode
  metric?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <main className={cn("mx-auto grid w-full max-w-6xl gap-6 p-4 md:p-6", className)}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-2xl">{title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground">{description}</p>
            {metric ? <div className="pt-1">{metric}</div> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>What it shows</CardTitle>
          </CardHeader>
          <CardContent>{whatItShows}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Actionable insights</CardTitle>
        </CardHeader>
        <CardContent>{insights}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Charts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">{children}</CardContent>
      </Card>
    </main>
  )
}
