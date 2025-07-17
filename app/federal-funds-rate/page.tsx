import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"
import { EconomicChart } from "@/components/economic-chart"

export default function FederalFundsRatePage() {
  return (
    <div className="flex min-h-screen w-full bg-black text-white">
      <Sidebar>
        <SidebarHeader />
        <SidebarContent>
          <nav className="grid gap-2 px-2">
            <NavItem href="/" icon={LayoutDashboard} label="Overview" />
            <NavItem href="/fed-liquidity" icon={BarChart3} label="Fed Liquidity" />
            <NavItem href="/federal-funds-rate" icon={TrendingUp} label="Federal Funds Rate" isActive />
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
          <h1 className="text-lg font-semibold">Federal Funds Rate</h1>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <EconomicChart
            series="FEDFUNDS"
            title="Federal Funds Rate"
            unit="%"
            description="The interest rate at which depository institutions lend reserve balances to other institutions overnight"
          />
        </main>
      </div>
    </div>
  )
}
