import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const symbol = (searchParams.get("symbol") || "").toUpperCase().trim()

  if (!symbol) {
    return NextResponse.json({ error: "symbol is required" }, { status: 400 })
  }
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: "ALPHA_VANTAGE_API_KEY is not configured on the server" }, { status: 500 })
  }

  const url = `https://www.alphavantage.co/query?function=EARNINGS&symbol=${encodeURIComponent(
    symbol,
  )}&apikey=${encodeURIComponent(apiKey)}`

  try {
    const res = await fetch(url, { cache: "no-store" })
    const data = await res.json()

    if (!res.ok || data?.Note || data?.Information || (!data?.annualEarnings && !data?.annualEarnings?.length)) {
      // AV returns 200 with "Note" on rate limit; surface a helpful error
      const msg = data?.Note || data?.Information || "Failed to fetch EARNINGS from Alpha Vantage"
      return NextResponse.json({ error: msg }, { status: 429 })
    }

    const annual: { year: number; eps: number | null }[] = (data.annualEarnings || [])
      .map((row: any) => {
        const year = Number(String(row.fiscalDateEnding).slice(0, 4))
        const eps = typeof row.reportedEPS === "string" ? Number(row.reportedEPS) : row.reportedEPS
        return {
          year: Number.isFinite(year) ? year : Number.NaN,
          eps: typeof eps === "number" && Number.isFinite(eps) ? eps : null,
        }
      })
      .filter((r: any) => Number.isFinite(r.year))
      .sort((a: any, b: any) => a.year - b.year)

    return NextResponse.json({ symbol, annual })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
