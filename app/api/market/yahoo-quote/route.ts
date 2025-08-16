import { NextResponse } from "next/server"
import { fetchYahooQuotes } from "@/lib/yahoo"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const symbolsParam = searchParams.get("symbols")
  if (!symbolsParam) return NextResponse.json({ error: "Missing symbols" }, { status: 400 })
  try {
    const symbols = symbolsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const results = await fetchYahooQuotes(symbols)
    return NextResponse.json({ results }, { headers: { "Cache-Control": "no-store" } })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Yahoo error" }, { status: 500 })
  }
}
