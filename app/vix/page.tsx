import { Suspense } from "react"
import LiveVixDisplay from "@/components/vix/live-vix-display"
import { HistoricalVIXChart } from "@/components/vix/historical-vix-chart"
import VolatilityDashboard from "@/components/vix/volatility-dashboard"
import PortfolioRiskTranslator from "@/components/vix/portfolio-risk-translator"
import VixEducation from "@/components/vix/vix-education"
import { VIXDataPoint, VIXDashboardMetrics, VIXIntradayData } from "@/types/vix-data"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

// Helper function to fetch data on the server
async function fetchServerData<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 60 } }) // Revalidate every 60 seconds
    if (!res.ok) {
      const errorData = await res.json()
      console.error(`Failed to fetch data from ${url}: ${res.status} - ${errorData.error || res.statusText}`)
      return null
    }
    return res.json()
  } catch (error) {
    console.error(`Error fetching data from ${url}:`, error)
    return null
  }
}

export const metadata = {
  title: "VIX Dashboard",
}

export default async function VixPage() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.VERCEL_URL || "http://localhost:3000"

  // Fetch initial data for server components
  const initialLiveVIXMetrics = await fetchServerData<VIXDashboardMetrics>(`${baseUrl}/api/yahoo-finance-vix`)
  const initialIntradayVIXData = await fetchServerData<VIXIntradayData[]>(
    `${baseUrl}/api/alpha-vantage-vix?function=TIME_SERIES_INTRADAY&symbol=^VIX&interval=5min&outputsize=compact`,
  )
  const initialDailyVIXData = await fetchServerData<VIXDataPoint[]>(
    `${baseUrl}/api/alpha-vantage-vix?function=TIME_SERIES_DAILY&symbol=^VIX&outputsize=full`,
  )
  const initialDailySPXData = await fetchServerData<VIXDataPoint[]>(
    `${baseUrl}/api/alpha-vantage-vix?function=TIME_SERIES_DAILY&symbol=^GSPC&outputsize=full`,
  )

  const currentVIXValue = initialLiveVIXMetrics?.["^VIX"]?.currentPrice || null
  const lastUpdatedTimestamp = new Date().toLocaleTimeString() // Server-side render time

  // Determine if there's any overall error from server fetches
  const overallError = !initialLiveVIXMetrics || !initialIntradayVIXData || !initialDailyVIXData || !initialDailySPXData
    ? "Some initial data failed to load. Please check API keys and network connection."
    : null;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
      <h1 className="text-3xl font-bold">VIX Dashboard</h1>
      <p className="text-muted-foreground">
        Explore the Cboe Volatility Index and related metrics to gauge market sentiment and risk.
      </p>
      <Separator />

      {overallError && (
        <Card className="border-red-500 bg-red-50 text-red-800">
          <CardHeader>
            <CardTitle>Data Loading Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{overallError}</p>
            <p className="text-sm mt-2">Some data might be missing or outdated due to API issues.</p>
          </CardContent>
        </Card>
      )}

      {/* Desktop-only layout (simple guard) */}
      <div className="mx-auto max-w-7xl px-8 py-8 hidden md:block">
        <h1 className="mb-6 text-2xl font-semibold">VIX Dashboard</h1>
        <section className="grid grid-cols-3 gap-6">
          <div className="col-span-1">
            <Suspense
              fallback={
                <Card>
                  <CardContent className="h-48 flex items-center justify-center">Loading Live VIX...</CardContent>
                </Card>
              }
            >
              <LiveVixDisplay
                initialVIXData={initialLiveVIXMetrics?.["^VIX"] || null}
                initialIntradayData={initialIntradayVIXData || []}
                initialDailyData={initialDailyVIXData || []} // Pass daily data for regime calculation
              />
            </Suspense>
          </div>
          <div className="col-span-2">
            <Suspense
              fallback={
                <Card className="h-[400px] flex items-center justify-center">
                  Loading Historical VIX Chart...
                </Card>
              }
            >
              <HistoricalVIXChart
                initialVIXData={initialDailyVIXData}
                initialSPXData={initialDailySPXData}
              />
            </Suspense>
          </div>
        </section>

        <section className="mt-8 grid grid-cols-3 gap-6">
          <div className="col-span-2">
            {/* Placeholder for historical chart and overlays */}
            <div className="rounded-lg border p-6 text-sm text-muted-foreground">
              Historical VIX Chart with overlays (S&amp;P 500, realized vol, bands) — coming next.
            </div>
          </div>
          <div className="col-span-1">
            <Suspense
              fallback={
                <Card className="h-[300px] flex items-center justify-center">
                  Loading Portfolio Risk Translator...
                </Card>
              }
            >
              <PortfolioRiskTranslator initialVIX={currentVIXValue} />
            </Suspense>
          </div>
        </section>

        <section className="mt-8">
          <VixEducation />
        </section>
      </div>
    </main>
  )
}
