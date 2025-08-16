import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic" // Ensure this route is dynamic

const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const func = searchParams.get("function")
  const symbol = searchParams.get("symbol") || "^VIX" // Default to VIX
  const interval = searchParams.get("interval") || "5min" // For intraday
  const outputsize = searchParams.get("outputsize") || "compact" // For daily

  if (!ALPHA_VANTAGE_API_KEY) {
    return NextResponse.json({ error: "Alpha Vantage API key not configured." }, { status: 500 })
  }

  let apiUrl = ""
  let dataKey = ""
  let timeSeriesKey = ""

  switch (func) {
    case "TIME_SERIES_INTRADAY":
      apiUrl = `https://www.alphavantage.co/query?function=${func}&symbol=${symbol}&interval=${interval}&outputsize=${outputsize}&apikey=${ALPHA_VANTAGE_API_KEY}`
      dataKey = `Time Series (${interval})`
      timeSeriesKey = "4. close"
      break
    case "TIME_SERIES_DAILY":
      apiUrl = `https://www.alphavantage.co/query?function=${func}&symbol=${symbol}&outputsize=${outputsize}&apikey=${ALPHA_VANTAGE_API_KEY}`
      dataKey = "Time Series (Daily)"
      timeSeriesKey = "4. close"
      break
    default:
      return NextResponse.json({ error: "Invalid or missing function parameter." }, { status: 400 })
  }

  try {
    const response = await fetch(apiUrl)
    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Alpha Vantage API error: ${response.status} - ${errorText}`)
      return NextResponse.json(
        { error: `Failed to fetch data from Alpha Vantage: ${response.statusText}` },
        { status: response.status },
      )
    }

    const data = await response.json()

    if (data["Error Message"]) {
      console.error("Alpha Vantage Error Message:", data["Error Message"])
      return NextResponse.json({ error: data["Error Message"] }, { status: 400 })
    }
    if (data["Note"]) {
      console.warn("Alpha Vantage Note:", data["Note"])
      // This is often a rate limit message, but we'll still try to process if data exists
    }

    const timeSeries = data[dataKey]
    if (!timeSeries) {
      return NextResponse.json({ error: "No time series data found in Alpha Vantage response." }, { status: 404 })
    }

    const formattedData = Object.keys(timeSeries).map((date) => ({
      date: date,
      value: parseFloat(timeSeries[date][timeSeriesKey]),
    }))

    // Sort by date ascending for charting
    formattedData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    return NextResponse.json(formattedData, { status: 200 })
  } catch (error) {
    console.error("Error fetching Alpha Vantage VIX data:", error)
    return NextResponse.json(
      { error: "Internal server error fetching VIX data", details: (error as Error).message },
      { status: 500 },
    )
  }
}
