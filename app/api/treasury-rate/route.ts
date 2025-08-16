import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Try to fetch from Alpha Vantage
    const response = await fetch(
      `https://www.alphavantage.co/query?function=TREASURY_YIELD&interval=monthly&maturity=10year&apikey=${process.env.ALPHA_VANTAGE_API_KEY}`,
      { next: { revalidate: 3600 } }, // Cache for 1 hour
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`Alpha Vantage API error response: ${errorText}`)
      throw new Error(`Failed to fetch Treasury rate from Alpha Vantage: ${response.status} - ${errorText}`)
    }

    const data = await response.json()

    if (data["Error Message"]) {
      throw new Error(`Alpha Vantage API error: ${data["Error Message"]}`)
    }
    if (!data.data || data.data.length === 0) {
      throw new Error("No Treasury yield data available from Alpha Vantage.")
    }

    const currentRate = Number.parseFloat(data.data[0].value)
    // For long-run average, we'll calculate from available data or throw if not enough
    const validRates = data.data
      .map((obs: any) => Number.parseFloat(obs.value))
      .filter((rate: number) => !isNaN(rate) && rate > 0)

    if (validRates.length < 120) {
      // Require at least 10 years of monthly data for a "long-run" average
      console.warn("Not enough historical data for a robust long-run average, using a shorter period average.")
    }

    const longRunAverage =
      validRates.length > 0 ? validRates.reduce((sum: number, rate: number) => sum + rate, 0) / validRates.length : 0

    if (longRunAverage === 0) {
      throw new Error("Could not calculate a meaningful long-run average for Treasury rates.")
    }

    // Calculate real rates (approximate, assuming 2.5% long-run inflation)
    const currentRealRate = Math.max(0.1, currentRate - 2.5)
    const longRunRealRate = Math.max(0.1, longRunAverage - 2.5)

    return NextResponse.json({
      currentRate,
      longRunAverage,
      currentRealRate,
      longRunRealRate,
      rateAdjustmentFactor: Math.min(1.4, longRunRealRate / currentRealRate), // Cap at 1.4
    })
  } catch (error) {
    console.error("Error in treasury-rate API:", error)
    return NextResponse.json(
      { error: `Failed to fetch Treasury rates: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 },
    )
  }
}
