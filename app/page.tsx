import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import Link from "next/link" // Import Link for navigation

export default function Page() {
  return (
    <div className="flex min-h-screen w-full bg-black text-white">
      <Sidebar>
        <SidebarHeader />
        <SidebarContent>
          <nav className="grid gap-2 px-2">
            <NavItem href="/" icon={LayoutDashboard} label="Overview" isActive />
            <NavItem href="/fed-liquidity" icon={BarChart3} label="Fed Liquidity" />
            <NavItem href="/federal-funds-rate" icon={TrendingUp} label="Federal Funds Rate" />
            <NavItem href="/unemployment-rate" icon={Users} label="Unemployment Rate" />
            <NavItem href="/cpi" icon={DollarSign} label="Consumer Price Index" />
            <NavItem href="/gdp" icon={PiggyBank} label="GDP" />
            <NavItem href="/treasury-rate" icon={Banknote} label="10-Year Treasury" />
            <NavItem href="/m2-money-supply" icon={BarChart3} label="M2 Money Supply" />
          </nav>
        </SidebarContent>
      </Sidebar>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-background/50 px-6 backdrop-blur">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold">Overview</h1>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-6 space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Economic Indicators Overview</h1>
            <p className="text-lg leading-8 text-gray-400">
              A quick glance at key macroeconomic data and Federal Reserve policy.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Federal Reserve Liquidity</CardTitle>
                <CardDescription>Quadrant Analysis: Fed Funds Rate vs. Fed Balance Sheet</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Understand the current monetary policy stance and its implications for markets.
                </p>
                <Link href="/fed-liquidity" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Federal Funds Rate</CardTitle>
                <CardDescription>
                  The interest rate at which depository institutions lend reserve balances to other institutions
                  overnight
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Track the Fed's primary policy rate and its historical trends.
                </p>
                <Link href="/federal-funds-rate" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Unemployment Rate</CardTitle>
                <CardDescription>The number of unemployed as a percentage of the labor force</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Monitor labor market health and its impact on economic growth.
                </p>
                <Link href="/unemployment-rate" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Consumer Price Index</CardTitle>
                <CardDescription>
                  A measure of the average change over time in the prices paid by urban consumers for goods and services
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Keep an eye on inflation trends and their effect on purchasing power.
                </p>
                <Link href="/cpi" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Gross Domestic Product (GDP)</CardTitle>
                <CardDescription>
                  The total monetary or market value of all finished goods and services produced within a country
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Assess the overall economic output and growth of the nation.
                </p>
                <Link href="/gdp" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>10-Year Treasury Rate</CardTitle>
                <CardDescription>Market yield on U.S. Treasury securities at 10-year constant maturity</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Understand long-term interest rate benchmarks and market sentiment.
                </p>
                <Link href="/treasury-rate" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>M2 Money Supply</CardTitle>
                <CardDescription>
                  M2 includes M1 plus savings deposits, small-denomination time deposits, and retail money market funds
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Track the broad measure of money in circulation and its liquidity implications.
                </p>
                <Link href="/m2-money-supply" passHref>
                  <Button variant="outline" className="w-full bg-transparent">
                    View Details
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
