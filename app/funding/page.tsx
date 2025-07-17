import { Sidebar, SidebarContent, SidebarHeader, SidebarTrigger, NavItem } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { BarChart3, LayoutDashboard, TrendingUp, Users, DollarSign, PiggyBank, Banknote } from "lucide-react"

export default function FundingPage() {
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
          <h1 className="text-lg font-semibold">Funding</h1>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold mb-2">Funding</h1>
              <p className="text-muted-foreground">Manage your deposits and withdrawals</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Deposit Funds</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-muted-foreground">Select Asset</label>
                    <select className="w-full mt-1 p-2 bg-background border border-gray-600 rounded">
                      <option>USDC</option>
                      <option>USDT</option>
                      <option>ETH</option>
                      <option>BTC</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Amount</label>
                    <Input placeholder="0.00" className="mt-1" />
                  </div>
                  <Button className="w-full">Deposit</Button>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Withdraw Funds</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-muted-foreground">Select Asset</label>
                    <select className="w-full mt-1 p-2 bg-background border border-gray-600 rounded">
                      <option>USDC</option>
                      <option>USDT</option>
                      <option>ETH</option>
                      <option>BTC</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">Amount</label>
                    <Input placeholder="0.00" className="mt-1" />
                  </div>
                  <Button variant="outline" className="w-full bg-transparent">
                    Withdraw
                  </Button>
                </div>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Recent Transactions</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-800">
                  <div>
                    <div className="font-medium">Deposit USDC</div>
                    <div className="text-sm text-muted-foreground">2 hours ago</div>
                  </div>
                  <div className="text-green-500">+$5,000</div>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-800">
                  <div>
                    <div className="font-medium">Withdraw ETH</div>
                    <div className="text-sm text-muted-foreground">1 day ago</div>
                  </div>
                  <div className="text-red-500">-2.5 ETH</div>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
