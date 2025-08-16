const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY

export type AlphaDailyPoint = { date: string; close: number; volume: number }

export async function getDailyAdjusted(symbol: string, outputsize: "compact" | "full" = "compact") {
  if (!ALPHA_VANTAGE_API_KEY) throw new Error("Missing ALPHA_VANTAGE_API_KEY")
  const search = new URLSearchParams({
    function: "TIME_SERIES_DAILY_ADJUSTED",
    symbol,
    apikey: ALPHA_VANTAGE_API_KEY,
    outputsize,
  })
  const url = `https://www.alphavantage.co/query?${search.toString()}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error(`AlphaVantage ${symbol} ${res.status}`)
  const json = await res.json()
  const key = "Time Series (Daily)"
  const series = json[key]
  if (!series) throw new Error(`AlphaVantage: missing series for ${symbol}`)
  const points: AlphaDailyPoint[] = Object.entries(series)
    .map(([date, v]: [string, any]) => ({
      date,
      close: Number.parseFloat(v["5. adjusted close"] ?? v["4. close"]),
      volume: Number.parseFloat(v["6. volume"] ?? v["5. volume"]),
    }))
    .filter((p) => Number.isFinite(p.close) && Number.isFinite(p.volume))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
  return points
}
