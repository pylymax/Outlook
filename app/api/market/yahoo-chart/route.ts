import { NextResponse } from "next/server"
import { fetchYahooChart } from "@/lib/yahoo"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const symbol = searchParams.get("symbol")
  const range = searchParams.get("range") ?? "1d"
  const interval = searchParams.get("interval") ?? "1m"
  if (!symbol) return NextResponse.json({ error: "Missing symbol" }, { status: 400 })
  try {
    const { points, last, currency } = await fetchYahooChart(symbol, range, interval)
    return NextResponse.json(
      { symbol, range, interval, points, last, currency },
      { headers: { "Cache-Control": "no-store" } },
    )
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Yahoo error" }, { status: 500 })
  }
}
