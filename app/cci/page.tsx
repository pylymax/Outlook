import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import CciOverview from "@/components/cci/cci-overview"
import CciLiveCard from "@/components/cci/cci-live-card"
import CciLineChart from "@/components/cci/cci-line-chart"
import CciTrends from "@/components/cci/cci-trends"
import CciBreakdown from "@/components/cci/cci-breakdown"
import CciForecast from "@/components/cci/cci-forecast"
import EconomicContext from "@/components/cci/economic-context"
import RetailInvestorInsights from "@/components/cci/retail-investor-insights"
import DataDownload from "@/components/cci/data-download"

export default function CciPage() {
  return (
    <main className="mx-auto max-w-[1400px] px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Consumer Confidence Index (CCI)</h1>
        <p className="text-muted-foreground mt-2 max-w-3xl">
          Track the latest Consumer Confidence Index (CCI), understand its drivers, and explore how changing confidence
          can impact retail spending and market performance.
        </p>
      </div>

      {/* Overview */}
      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-8">
          <CciOverview />
        </div>
        <div className="col-span-4">
          <CciLiveCard />
        </div>
      </section>

      {/* Historical charts and trends */}
      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>CCI Historical Chart</CardTitle>
            </CardHeader>
            <CardContent className="h-[420px]">
              <CciLineChart />
            </CardContent>
          </Card>
        </div>
        <div className="col-span-5">
          <CciTrends />
        </div>
      </section>

      {/* Breakdown and Economic Context */}
      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <CciBreakdown />
        </div>
        <div className="col-span-5">
          <EconomicContext />
        </div>
      </section>

      {/* Forecast and Insights */}
      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <CciForecast />
        </div>
        <div className="col-span-5">
          <RetailInvestorInsights />
        </div>
      </section>

      {/* Data download */}
      <section className="mt-8">
        <DataDownload />
      </section>

      {/* Data source */}
      <section className="mt-8">
        <Card>
          <CardContent className="py-4 text-sm text-muted-foreground">
            Data source: St. Louis FRED (OECD Consumer Confidence Index and University of Michigan consumer series) via
            app/api/fred. Last updated is shown per widget. Fetching and rendering follow Next.js App Router patterns
            with Route Handlers for a backend-for-frontend integration. [Docs: Route Handlers, App Router Examples] [^4][^2][^1]
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
