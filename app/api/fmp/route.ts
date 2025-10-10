import { NextResponse } from "next/server"

const FMP_API_KEY = "wJfUa3FxouzxwGh1jrCHldkM5cjbLlwX"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const endpoint = searchParams.get("endpoint")
  const symbol = searchParams.get("symbol")
  const period = searchParams.get("period") || "annual"
  const limit = searchParams.get("limit") || "10"

  if (!endpoint || !symbol) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  }

  try {
    let fmpUrl = ""

    switch (endpoint) {
      case "historical-price":
        fmpUrl = `https://financialmodelingprep.com/api/v3/historical-price-full/${symbol}?apikey=${FMP_API_KEY}`
        break
      case "ratios":
        fmpUrl = `https://financialmodelingprep.com/api/v3/ratios-ttm/${symbol}?apikey=${FMP_API_KEY}`
        break
      case "income-statement":
        fmpUrl = `https://financialmodelingprep.com/api/v3/income-statement/${symbol}?limit=${limit}&apikey=${FMP_API_KEY}`
        break
      case "cash-flow-statement":
        fmpUrl = `https://financialmodelingprep.com/api/v3/cash-flow-statement/${symbol}?limit=${limit}&apikey=${FMP_API_KEY}`
        break
      case "key-metrics":
        fmpUrl = `https://financialmodelingprep.com/api/v3/key-metrics-ttm/${symbol}?apikey=${FMP_API_KEY}`
        break
      case "analyst-estimates":
        // This endpoint is premium. If requested, we'll explicitly state it's unavailable.
        return NextResponse.json({ error: "Analyst estimates are not available on the free tier." }, { status: 403 })
      case "dividends":
        fmpUrl = `https://financialmodelingprep.com/api/v3/historical-price-full/stock_dividend/${symbol}?apikey=${FMP_API_KEY}`
        break
      case "profile":
        fmpUrl = `https://financialmodelingprep.com/api/v3/profile/${symbol}?apikey=${FMP_API_KEY}`
        break
      case "quote":
        fmpUrl = `https://financialmodelingprep.com/api/v3/quote/${symbol}?apikey=${FMP_API_KEY}`
        break
      default:
        return NextResponse.json({ error: "Invalid endpoint" }, { status: 400 })
    }

    console.log(`Calling FMP URL: ${fmpUrl}`)

    const response = await fetch(fmpUrl)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`FMP API error response: ${errorText}`)
      throw new Error(`FMP API request failed with status ${response.status}: ${errorText}`)
    }

    const data = await response.json()

    if (data.error) {
      throw new Error(`FMP API error: ${data.error}`)
    }
    if (Array.isArray(data) && data.length === 0) {
      // For endpoints that return an empty array for no data
      return NextResponse.json({ message: "No data available for this endpoint." }, { status: 204 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching from FMP:", error)
    return NextResponse.json(
      { error: `Failed to fetch data from FMP: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 },
    )
  }
}
