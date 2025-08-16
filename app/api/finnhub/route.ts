import { NextResponse } from "next/server"

const FINNHUB_API_KEY = "d1skm3hr01qhe5rag29gd1skm3hr01qhe5rag2a0" // Your provided API key

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol")
  const from = searchParams.get("from") // YYYY-MM-DD
  const to = searchParams.get("to") // YYYY-MM-DD

  if (!symbol || !from || !to) {
    return NextResponse.json({ error: "Missing required parameters: symbol, from, or to." }, { status: 400 })
  }

  try {
    const finnhubUrl = `https://finnhub.io/api/v1/stock/social-sentiment?symbol=${symbol}&from=${from}&to=${to}&token=${FINNHUB_API_KEY}`

    console.log(`Calling Finnhub URL: ${finnhubUrl}`)

    const response = await fetch(finnhubUrl)

    // If Finnhub says we have no access, forward the 403 so the client can react.
    if (response.status === 403) {
      return NextResponse.json({ error: "Finnhub: This endpoint requires a paid plan." }, { status: 403 })
    }

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Finnhub API error response: ${errorText}`)
      throw new Error(`Finnhub API request failed with status ${response.status}: ${errorText}`)
    }

    const data = await response.json()

    if (data.error) {
      throw new Error(`Finnhub API error: ${data.error}`)
    }
    if (!data.reddit || !data.twitter) {
      return NextResponse.json(
        { message: "No social sentiment data available for this symbol/period." },
        { status: 204 },
      )
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching from Finnhub:", error)
    return NextResponse.json(
      { error: `Failed to fetch data from Finnhub: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 },
    )
  }
}
