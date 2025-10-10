import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol")?.toUpperCase()
  const metric = searchParams.get("metric")

  if (!symbol || !metric) {
    return NextResponse.json({ error: "Symbol and metric are required" }, { status: 400 })
  }

  if (!["BTC", "ETH"].includes(symbol)) {
    return NextResponse.json({ error: "Only BTC and ETH are supported" }, { status: 400 })
  }

  if (!["MVRV", "NUPL"].includes(metric)) {
    return NextResponse.json({ error: "Only MVRV and NUPL metrics are supported" }, { status: 400 })
  }

  const apiKey = process.env.COINGECKO_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: "CoinGecko API key not configured" }, { status: 500 })
  }

  try {
    const coinId = symbol === "BTC" ? "bitcoin" : "ethereum"
    const headers = {
      "x-cg-demo-api-key": apiKey,
    }

    // Get current price and market data
    const currentResponse = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
      {
        headers,
        next: { revalidate: 86400 }, // Cache for 1 day (24 hours)
      },
    )

    // Get 30-day price history for MVRV calculation
    const historyResponse = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=30&interval=daily`,
      {
        headers,
        next: { revalidate: 86400 }, // Cache for 1 day (24 hours)
      },
    )

    if (!currentResponse.ok || !historyResponse.ok) {
      throw new Error(`CoinGecko API error: Current ${currentResponse.status}, History ${historyResponse.status}`)
    }

    const currentData = await currentResponse.json()
    const historyData = await historyResponse.json()

    const currentPrice = currentData.market_data.current_price.usd
    const marketCap = currentData.market_data.market_cap.usd
    const volume24h = currentData.market_data.total_volume.usd
    const priceChange30d = currentData.market_data.price_change_percentage_30d

    // Calculate approximate MVRV using price momentum and volume
    let calculatedValue: number

    if (metric === "MVRV") {
      const prices = historyData.prices.map((p: [number, number]) => p[1])
      const avgPrice30d = prices.reduce((sum: number, price: number) => sum + price, 0) / prices.length
      const priceRatio = currentPrice / avgPrice30d

      // Adjust based on volume (higher volume = more realized value movement)
      const volumeRatio = volume24h / marketCap
      const mvrvApprox = priceRatio * (1 + volumeRatio * 10) // Scale volume impact

      calculatedValue = Math.max(0.5, Math.min(3.0, mvrvApprox)) // Clamp to realistic range
    } else {
      const priceChangeRatio = priceChange30d / 100
      const volumeRatio = volume24h / marketCap

      // NUPL approximation: positive when price up + high volume, negative when price down
      const nuplApprox = priceChangeRatio * (1 + volumeRatio * 5)

      calculatedValue = Math.max(-0.8, Math.min(0.8, nuplApprox)) // Clamp to realistic NUPL range
    }

    return NextResponse.json({
      symbol,
      metric,
      value: calculatedValue,
      timestamp: new Date().toISOString(),
      source: "coingecko_authenticated",
    })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch crypto metrics data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
