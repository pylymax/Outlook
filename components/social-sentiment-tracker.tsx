"use client"

import { useEffect, useState } from "react"
import { Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Area, Legend } from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface SocialSentimentData {
  date: string
  redditMentions: number
  redditPositive: number
  redditNegative: number
  twitterMentions: number
  twitterPositive: number
  twitterNegative: number
}

export function SocialSentimentTracker() {
  const [ticker, setTicker] = useState("TSLA")
  const [sentimentData, setSentimentData] = useState<SocialSentimentData[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<"3M" | "6M" | "1Y">("3M")

  const fetchSentimentData = async (symbol: string, from: string, to: string) => {
    setLoading(true)
    setError(null)
    setSentimentData([])

    try {
      const params = new URLSearchParams({ symbol, from, to })
      const response = await fetch(`/api/finnhub?${params.toString()}`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to fetch social sentiment data.")
      }

      const data = await response.json()

      if (data.message === "No social sentiment data available for this symbol/period.") {
        setError("No social sentiment data available for this symbol/period.")
        return
      }

      const processedData: SocialSentimentData[] = []
      const redditMap = new Map(data.reddit.map((d: any) => [d.date, d]))
      const twitterMap = new Map(data.twitter.map((d: any) => [d.date, d]))

      const allDates = Array.from(new Set([...redditMap.keys(), ...twitterMap.keys()])).sort()

      allDates.forEach((date) => {
        const reddit = redditMap.get(date)
        const twitter = twitterMap.get(date)

        processedData.push({
          date,
          redditMentions: reddit?.mention || 0,
          redditPositive: reddit?.positiveMention || 0,
          redditNegative: reddit?.negativeMention || 0,
          twitterMentions: twitter?.mention || 0,
          twitterPositive: twitter?.positiveMention || 0,
          twitterNegative: twitter?.negativeMention || 0,
        })
      })

      setSentimentData(processedData)
    } catch (err) {
      const msg =
        (err as Error).message === "Finnhub: This endpoint requires a paid plan."
          ? "This Finnhub endpoint is paid-only. Social-sentiment data is unavailable with the current API key."
          : (err as Error).message
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const today = new Date()
    const toDate = today.toISOString().split("T")[0]
    const fromDate = new Date(today)

    switch (timeframe) {
      case "3M":
        fromDate.setMonth(today.getMonth() - 3)
        break
      case "6M":
        fromDate.setMonth(today.getMonth() - 6)
        break
      case "1Y":
        fromDate.setFullYear(today.getFullYear() - 1)
        break
    }
    const fromDateString = fromDate.toISOString().split("T")[0]

    fetchSentimentData(ticker, fromDateString, toDate)
  }, [ticker, timeframe])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
          <p className="font-bold mb-2">{label}</p>
          <p className="text-blue-400">Reddit Mentions: {data.redditMentions}</p>
          <p className="text-green-400">Reddit Positive: {data.redditPositive}</p>
          <p className="text-red-400">Reddit Negative: {data.redditNegative}</p>
          <p className="text-purple-400">Twitter Mentions: {data.twitterMentions}</p>
          <p className="text-green-300">Twitter Positive: {data.twitterPositive}</p>
          <p className="text-red-300">Twitter Negative: {data.twitterNegative}</p>
        </div>
      )
    }
    return null
  }

  const totalRedditMentions = sentimentData.reduce((sum, d) => sum + d.redditMentions, 0)
  const totalTwitterMentions = sentimentData.reduce((sum, d) => sum + d.twitterMentions, 0)

  return (
    <Card className={cn("w-full", "h-full")}>
      <CardHeader>
        <CardTitle>Social Sentiment Tracker</CardTitle>
        <CardDescription>Track social media mentions and sentiment for a given stock ticker.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
          <Input
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder="Enter ticker symbol (e.g., TSLA)"
            className="w-full sm:w-1/3"
          />
          <div className="flex gap-2">
            {["3M", "6M", "1Y"].map((window) => (
              <Button
                key={window}
                variant="ghost"
                onClick={() => setTimeframe(window as "3M" | "6M" | "1Y")}
                size="sm"
                className={cn(
                  "text-xs",
                  timeframe === window ? "bg-[hsl(var(--selected-bg))] text-[hsl(var(--background))]" : "",
                )}
              >
                {window}
              </Button>
            ))}
          </div>
          <Button
            onClick={() => {
              const today = new Date()
              const toDate = today.toISOString().split("T")[0]
              const fromDate = new Date(today)
              switch (timeframe) {
                case "3M":
                  fromDate.setMonth(today.getMonth() - 3)
                  break
                case "6M":
                  fromDate.setMonth(today.getMonth() - 6)
                  break
                case "1Y":
                  fromDate.setFullYear(today.getFullYear() - 1)
                  break
              }
              const fromDateString = fromDate.toISOString().split("T")[0]
              fetchSentimentData(ticker, fromDateString, toDate)
            }}
          >
            Load Data
          </Button>
        </div>
        {loading && <div className="text-center py-8">Loading sentiment data...</div>}
        {error && (
          <div className="text-center py-8 text-muted-foreground max-w-sm mx-auto">
            <p className="font-medium text-red-400 mb-2">Unable to load sentiment data</p>
            <p className="text-sm leading-relaxed">{error}</p>
          </div>
        )}
        {!loading && !error && sentimentData.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Card className="p-4">
                <CardTitle className="text-sm font-medium">Total Reddit Mentions</CardTitle>
                <CardContent className="text-2xl font-bold mt-2">{totalRedditMentions.toLocaleString()}</CardContent>
              </Card>
              <Card className="p-4">
                <CardTitle className="text-sm font-medium">Total Twitter Mentions</CardTitle>
                <CardContent className="text-2xl font-bold mt-2">{totalTwitterMentions.toLocaleString()}</CardContent>
              </Card>
            </div>
            <ResponsiveContainer width="100%" height={400}>
              <ComposedChart data={sentimentData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(str) => new Date(str).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                />
                <YAxis yAxisId="left" orientation="left" stroke="#8884d8" />
                <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="redditMentions"
                  stroke="#8884d8"
                  fill="#8884d8"
                  fillOpacity={0.3}
                  name="Reddit Mentions"
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="twitterMentions"
                  stroke="#82ca9d"
                  fill="#82ca9d"
                  fillOpacity={0.3}
                  name="Twitter Mentions"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="redditPositive"
                  stroke="#2ecc71"
                  dot={false}
                  name="Reddit Positive"
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="redditNegative"
                  stroke="#e74c3c"
                  dot={false}
                  name="Reddit Negative"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="twitterPositive"
                  stroke="#1abc9c"
                  dot={false}
                  name="Twitter Positive"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="twitterNegative"
                  stroke="#c0392b"
                  dot={false}
                  name="Twitter Negative"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}
        {!loading && !error && sentimentData.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            Enter a stock ticker and load data to see social sentiment.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
