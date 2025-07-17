import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { Card } from "@/components/ui/card"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"

export default function MarketPage() {
  return (
    <div className="flex min-h-screen w-full bg-black text-white">
      <Sidebar>
        <SidebarHeader />
        <SidebarContent>
          <nav className="grid gap-2 px-2">
            <NavItem href="/" icon={LayoutDashboard} label="Overview" />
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
          <h1 className="text-lg font-semibold">Market Overview</h1>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Market Overview</h1>
              <p className="text-muted-foreground">Real-time cryptocurrency market data and trends</p>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Bitcoin</div>
                <div className="text-xl font-bold">$43,250</div>
                <div className="text-sm text-green-500">+2.4%</div>
              </Card>
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Ethereum</div>
                <div className="text-xl font-bold">$2,680</div>
                <div className="text-sm text-green-500">+1.8%</div>
              </Card>
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Total Market Cap</div>
                <div className="text-xl font-bold">$1.7T</div>
                <div className="text-sm text-red-500">-0.5%</div>
              </Card>
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Fear & Greed</div>
                <div className="text-xl font-bold">72</div>
                <div className="text-sm text-yellow-500">Greed</div>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Top Gainers</h3>
              <div className="space-y-3">
                {["AVAX", "SOL", "MATIC", "DOT", "ADA"].map((token, i) => (
                  <div key={token} className="flex justify-between items-center">
                    <span>{token}</span>
                    <span className="text-green-500">+{(Math.random() * 10 + 5).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
