import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { VaultTable } from "@/components/vault-table"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"

export default function YieldVaultsPage() {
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
          <h1 className="text-lg font-semibold">Yield Vaults</h1>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">Yield Vaults</h1>
                <p className="text-muted-foreground">Maximize your returns with automated yield strategies</p>
              </div>
              <Button>Create New Vault</Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Total Value Locked</div>
                <div className="text-2xl font-bold">$2.4M</div>
                <div className="text-sm text-green-500 mt-1">+12.5% this month</div>
              </Card>
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Active Vaults</div>
                <div className="text-2xl font-bold">8</div>
                <div className="text-sm text-muted-foreground mt-1">Across 4 protocols</div>
              </Card>
              <Card className="p-4">
                <div className="text-sm text-muted-foreground mb-2">Average APY</div>
                <div className="text-2xl font-bold text-green-500">12.8%</div>
                <div className="text-sm text-muted-foreground mt-1">Weighted average</div>
              </Card>
            </div>

            <Card className="p-6">
              <VaultTable />
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
