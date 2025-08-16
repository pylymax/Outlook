"use client"

import useSWR from "swr"
import { useMemo, useState } from "react"
import {
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip as ReTooltip,
  Brush,
  ReferenceLine,
  Label,
} from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { GoldOilData, YahooPoint } from "@/types/sentiment"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"

const fetcher = async (url: string) => {
  const res = await fetch(url)
  const ct = res.headers.get("content-type") || ""
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    throw new Error(text || `Request failed with ${res.status}`)
  }
  if (ct.includes("application/json")) {
    return res.json()
  } else {
    const text = await res.text()
    try {
      return JSON.parse(text)
    } catch {
      throw new Error("Unexpected non-JSON response")
    }
  }
}

const EVENTS = [
  { date: "2020-03-16", label: "COVID crash" },
  { date: "2020-04-20", label: "WTI negative" },
  { date: "2022-02-24", label: "Ukraine invasion" },
]

function epochToDateStr(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function useGoldOil(range: string, live: boolean) {
  const { data, error, isLoading } = useSWR<GoldOilData | { error: string }>(
    `/api/sentiment/gold-oil?range=${encodeURIComponent(range)}`,
    fetcher,
    {
      refreshInterval: live && (range === "1D" || range === "1W") ? 10_000 : 0,
      revalidateOnFocus: live,
    },
  )
  const ok = (d: any): d is GoldOilData => d && d.gold && d.oil && d.fred
  return { data: ok(data) ? data : undefined, error: (data as any)?.error ?? (error as any)?.message, isLoading }
}

function toGoldSeries(data?: GoldOilData, range?: string) {
  if (!data) return []
  if (range === "1D" || range === "1W") {
    const arr = (data.gold.yahooIntraday ?? []) as YahooPoint[]
    return arr.map((p) => ({ date: epochToDateStr(p.time), price: p.close }))
  }
  const all = data.fred.gold
  const limit = range === "1M" ? 60 : range === "1Y" ? 365 : range === "5Y" ? 365 * 5 : range === "10Y" ? 365 * 10 : 365
  const sliced = all.slice(-limit)
  return sliced.map((p) => ({ date: p.date, price: p.value }))
}

function toOilSeries(data?: GoldOilData, range?: string) {
  if (!data) return []
  if (range === "1D" || range === "1W") {
    const arr = (data.oil.yahooIntraday ?? []) as YahooPoint[]
    return arr.map((p) => ({ date: epochToDateStr(p.time), price: p.close }))
  }
  const all = data.fred.wti.length ? data.fred.wti : data.fred.brent
  const limit = range === "1M" ? 60 : range === "1Y" ? 365 : range === "5Y" ? 365 * 5 : range === "10Y" ? 365 * 10 : 365
  const sliced = all.slice(-limit)
  return sliced.map((p) => ({ date: p.date, price: p.value }))
}

export default function GoldOilPage() {
  const [range, setRange] = useState<"1D" | "1W" | "1M" | "1Y" | "5Y" | "10Y">("1Y")
  const [live, setLive] = useState<boolean>(true)
  const { data, error, isLoading } = useGoldOil(range, live)

  const goldSeries = useMemo(() => toGoldSeries(data, range), [data, range])
  const oilSeries = useMemo(() => toOilSeries(data, range), [data, range])
  const corrSeries = useMemo(() => (data?.correlation90d ?? []).slice(-365 * 5), [data])

  const goldValue = data?.gold.current ?? null
  const oilValue = data?.oil.current ?? null
  const score = data?.score0to100

  const renderEvents = (series: { date: string }[]) =>
    EVENTS.filter((e) => series.some((p) => p.date >= e.date)).map((e) => (
      <ReferenceLine key={e.date} x={e.date} stroke="var(--muted-foreground)" strokeDasharray="4 3">
        <Label value={e.label} position="insideTop" offset={10} />
      </ReferenceLine>
    ))

  return (
    <SentimentPageLayout
      title="Gold and Oil Prices"
      description="Gold often rises with fear as a safe haven; oil strength can reflect economic optimism and risk-taking."
      whatItShows={
        <ul className="list-disc pl-5 space-y-1">
          <li>Rising gold ➝ fear (hedging against uncertainty, inflation, or geopolitical risk)</li>
          <li>Rising oil ➝ greed and growth optimism (strong demand tied to economic activity)</li>
        </ul>
      }
      insights={
        <div className="space-y-2">
          <p>
            Rising gold can precede or coincide with risk-off regimes. Long-term investors may consider hedges (gold,
            quality, cash buffers) when gold surges.
          </p>
          <p>
            Rising oil often tracks growth and inflation impulses. Energy, value, and inflation-linked assets may
            benefit when oil trends higher.
          </p>
        </div>
      }
      metric={
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">Real-time updates</div>
            <div className="flex items-center gap-2">
              <Switch checked={live} onCheckedChange={(v) => setLive(Boolean(v))} aria-label="Toggle live updates" />
              <Badge variant={live ? "default" : "secondary"}>{live ? "On" : "Off"}</Badge>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <div className="text-muted-foreground text-sm">Gold (GC=F)</div>
              <div className="text-xl font-semibold">
                {goldValue != null ? `$${Number(goldValue).toFixed(2)}` : isLoading ? "Loading..." : "—"}
              </div>
              <div className="text-xs text-muted-foreground">{data?.gold.currency ?? "USD"}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-sm">Oil WTI (CL=F)</div>
              <div className="text-xl font-semibold">
                {oilValue != null ? `$${Number(oilValue).toFixed(2)}` : isLoading ? "Loading..." : "—"}
              </div>
              <div className="text-xs text-muted-foreground">{data?.oil.currency ?? "USD"}</div>
            </div>
            <div>
              <div className="text-muted-foreground text-sm">Greed score</div>
              <div className="text-xl font-semibold">{score != null ? `${Math.round(score)}/100` : "—"}</div>
              <div className="text-xs text-muted-foreground">Oil up increases score; Gold up decreases score</div>
            </div>
          </div>
        </div>
      }
    >
      {error ? (
        <Alert variant="destructive" className="mb-4">
          <AlertTitle>Failed to load</AlertTitle>
          <AlertDescription>{String(error)}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mb-4 flex items-center justify-between gap-3">
        <Tabs value={range} onValueChange={(v) => setRange(v as any)}>
          <TabsList>
            <TabsTrigger value="1D">1D</TabsTrigger>
            <TabsTrigger value="1W">1W</TabsTrigger>
            <TabsTrigger value="1M">1M</TabsTrigger>
            <TabsTrigger value="1Y">1Y</TabsTrigger>
            <TabsTrigger value="5Y">5Y</TabsTrigger>
            <TabsTrigger value="10Y">10Y</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <ChartContainer
          config={{
            price: { label: "Gold", color: "hsl(var(--chart-4))" },
          }}
          className="h-[360px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={goldSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={24} />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              {renderEvents(goldSeries)}
              <Line
                type="monotone"
                dataKey="price"
                stroke="var(--color-price)"
                name="Gold"
                dot={false}
                isAnimationActive={!isLoading}
              />
              {range === "1Y" || range === "5Y" || range === "10Y" ? (
                <Brush dataKey="date" height={20} travellerWidth={8} />
              ) : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          config={{
            price: { label: "WTI Oil", color: "hsl(var(--chart-5))" },
          }}
          className="h-[360px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={oilSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={24} />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              {renderEvents(oilSeries)}
              <Line
                type="monotone"
                dataKey="price"
                stroke="var(--color-price)"
                name="WTI Oil"
                dot={false}
                isAnimationActive={!isLoading}
              />
              {range === "1Y" || range === "5Y" || range === "10Y" ? (
                <Brush dataKey="date" height={20} travellerWidth={8} />
              ) : null}
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>

        <ChartContainer
          config={{
            corr: { label: "90d correlation", color: "hsl(var(--chart-2))" },
          }}
          className="h-[280px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={corrSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" minTickGap={24} />
              <YAxis domain={[-1, 1]} />
              <ReTooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--color-corr)"
                name="90d Corr (Gold vs Oil)"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>
    </SentimentPageLayout>
  )
}
