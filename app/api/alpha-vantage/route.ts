import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const functionType = searchParams.get("function") // e.g., FEDERAL_FUNDS_RATE
  const interval = searchParams.get("interval") // e.g., monthly
  const outputsize = searchParams.get("outputsize") // e.g., full

  // Ensure the API key is set as an environment variable in Vercel
  const ALPHA_VANTAGE_API_KEY = process.env.ALPHA_VANTAGE_API_KEY

  if (!ALPHA_VANTAGE_API_KEY) {
    return NextResponse.json({ error: "Alpha Vantage API key not configured." }, { status: 500 })
  }
  if (!functionType) {
    return NextResponse.json({ error: "Missing 'function' parameter." }, { status: 400 })
  }

  try {
    // --- build query string safely ---
    const params = new URLSearchParams({ function: functionType, apikey: ALPHA_VANTAGE_API_KEY })

    // FEDERAL_FUNDS_RATE ignores interval/outputsize.  Other time-series
    // functions (e.g. TREASURY_YIELD) may need them, so only append when present.
    if (interval && functionType !== "FEDERAL_FUNDS_RATE") params.append("interval", interval)
    if (outputsize && functionType !== "FEDERAL_FUNDS_RATE") params.append("outputsize", outputsize)

    const alphaVantageUrl = `https://www.alphavantage.co/query?${params.toString()}`

    const response = await fetch(alphaVantageUrl)
    if (!response.ok) {
      throw new Error(`Alpha Vantage API request failed with status ${response.status}`)
    }

    const data = await response.json()

    if (data["Error Message"]) {
      throw new Error(`Alpha Vantage API error: ${data["Error Message"]}`)
    }
    // If the free tier is rate-limited Alpha Vantage responds with
    // { "Note": "..."} or { "Information": "..." }. In that case we do **not**
    // want to throw – we just return an empty array so the client can fall
    // back to the FOMC projection model without crashing the page.
    if (!Array.isArray(data.data)) {
      console.warn("Alpha Vantage returned no usable data (probably rate-limit).")
      return NextResponse.json({ observations: [] }) // graceful empty payload
    }

    // Alpha Vantage's FEDERAL_FUNDS_RATE returns an array of { date: "YYYY-MM-DD", value: "X.XX" }
    const observations = data.data.map((item: { date: string; value: string }) => ({
      date: item.date,
      value: item.value,
    }))

    return NextResponse.json({ observations })
  } catch (error) {
    console.error("Error fetching from Alpha Vantage:", error)
    return NextResponse.json(
      { error: `Failed to fetch data from Alpha Vantage: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 },
    )
  }
}
