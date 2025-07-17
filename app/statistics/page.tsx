import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { Card } from "@/components/ui/card"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"

export default function StatisticsPage() {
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
          <h1 className="text-lg font-semibold">Statistics & Income</h1>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Statistics & Income</h1>
              <p className="text-muted-foreground">Track your portfolio performance and income streams</p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Total Income</h3>
                <div className="text-3xl font-bold text-green-500">$12,450</div>
                <p className="text-sm text-muted-foreground mt-2">+15.3% from last month</p>
              </Card>
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Active Positions</h3>
                <div className="text-3xl font-bold">24</div>
                <p className="text-sm text-muted-foreground mt-2">Across 8 protocols</p>
              </Card>
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Average APY</h3>
                <div className="text-3xl font-bold text-blue-500">8.7%</div>
                <p className="text-sm text-muted-foreground mt-2">Portfolio weighted</p>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Income Breakdown</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span>Staking Rewards</span>
                  <span className="font-semibold">$8,200</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Liquidity Mining</span>
                  <span className="font-semibold">$3,100</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Lending Interest</span>
                  <span className="font-semibold">$1,150</span>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
