"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3,
  LayoutDashboard,
  TrendingUp,
  Users,
  DollarSign,
  PiggyBank,
  Banknote,
  Scale,
  Wallet,
  ArrowDownUp,
  LineChartIcon as ChartLine,
  Smile,
  Handshake,
  AreaChart,
  LineChart,
  Gauge,
  Clock,
  CalendarDays,
  Megaphone,
  Coins,
  Ratio,
  ReceiptText,
  Calculator,
  MessageSquare,
  UsersRound,
  UserCheck,
  BarChartBig,
  Target,
  Search,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"
import React from "react"

// Define menu items with their categories
const navigationCategories = [
  {
    label: "Sector Analysis",
    icon: Search,
    items: [
      {
        label: "Stocks",
        href: "/stock-screener",
        icon: BarChartBig,
      },
      {
        label: "Crypto",
        href: "/crypto",
        icon: Coins,
      },
    ],
  },
  {
    label: "Federal Liquidity Metrics",
    icon: Scale,
    items: [
      {
        label: "Fed Liquidity",
        href: "/fed-liquidity",
        icon: BarChart3,
      },
      {
        label: "Federal Reserve Balance Sheet",
        href: "/federal-reserve-balance-sheet",
        icon: Wallet,
      },
      {
        label: "Treasury General Account (TGA)",
        href: "/treasury-general-account",
        icon: PiggyBank,
      },
      {
        label: "Reverse Repo Operations (RRP)",
        href: "/reverse-repo-operations",
        icon: ArrowDownUp,
      },
    ],
  },
  {
    label: "Macroeconomic Indicators",
    icon: ChartLine,
    items: [
      {
        label: "GDP",
        href: "/gdp",
        icon: PiggyBank,
      },
      {
        label: "Inflation (CPI)",
        href: "/cpi",
        icon: DollarSign,
      },
      {
        label: "Unemployment Rate",
        href: "/unemployment-rate",
        icon: Users,
      },
      {
        label: "Consumer Confidence Index",
        href: "/consumer-confidence-index",
        icon: Smile,
      },
    ],
  },
  {
    label: "Market Liquidity",
    icon: AreaChart,
    items: [
      {
        label: "Bid-Ask Spreads",
        href: "/bid-ask-spreads",
        icon: Handshake,
      },
      {
        label: "Trading Volumes",
        href: "/trading-volumes",
        icon: AreaChart,
      },
      {
        label: "S&P 500, Nasdaq, Sector",
        href: "/equity-performance",
        icon: LineChart,
      },
      {
        label: "VIX (Volatility Index)",
        href: "/vix",
        icon: Gauge,
      },
    ],
  },
  {
    label: "Interest Rates & Bonds",
    icon: Banknote,
    items: [
      {
        label: "Federal Funds Rate",
        href: "/federal-funds-rate",
        icon: TrendingUp,
      },
      {
        label: "10-Year Treasury",
        href: "/treasury-rate",
        icon: Banknote,
      },
      {
        label: "Yield Curve Spreads",
        href: "/yield-curve-spreads",
        icon: BarChart3,
      },
      {
        label: "Corporate Bond Yields",
        href: "/corporate-bond-yields",
        icon: DollarSign,
      },
    ],
  },
  {
    label: "Company Fundamentals",
    icon: Coins,
    items: [
      {
        label: "Fundamental Value",
        href: "/fundamental-value",
        icon: Target,
      },
      {
        label: "Liquidity Ratios",
        href: "/liquidity-ratios",
        icon: Ratio,
      },
      {
        label: "Cash Flow Statements",
        href: "/cash-flow-statements",
        icon: ReceiptText,
      },
      {
        label: "Financial Ratios",
        href: "/financial-ratios",
        icon: Calculator,
      },
    ],
  },
  {
    label: "Sentiment Data",
    icon: UsersRound,
    items: [
      {
        label: "Fear & Greed",
        href: "/fear-greed",
        icon: Gauge,
      },
      {
        label: "Put/Call Ratio",
        href: "/sentiment/put-call-ratio",
        icon: Ratio,
      },
      {
        label: "Market Breadth",
        href: "/sentiment/market-breadth",
        icon: BarChart3,
      },
      {
        label: "Investor Surveys",
        href: "/sentiment/investor-surveys",
        icon: Users,
      },
      {
        label: "Credit Spreads",
        href: "/sentiment/credit-spreads",
        icon: Scale,
      },
      {
        label: "Momentum (MAs)",
        href: "/sentiment/momentum",
        icon: LineChart,
      },
      {
        label: "Economic Indicators",
        href: "/sentiment/economic-indicators",
        icon: LayoutDashboard,
      },
      {
        label: "Asset Flows",
        href: "/sentiment/asset-flows",
        icon: ArrowDownUp,
      },
      {
        label: "Gold & Oil",
        href: "/sentiment/gold-oil",
        icon: Banknote,
      },
      {
        label: "Social Media Sentiment",
        href: "/social-media-sentiment",
        icon: MessageSquare,
      },
      {
        label: "Commitment of Traders (COT)",
        href: "/cot-reports",
        icon: UsersRound,
      },
      {
        label: "Insider Trading Activity",
        href: "/insider-trading",
        icon: UserCheck,
      },
      {
        label: "DeFi & Crypto Liquidity",
        href: "/defi-crypto-liquidity",
        icon: BarChartBig,
      },
    ],
  },
  {
    label: "Economic Events",
    icon: Clock,
    items: [
      {
        label: "FOMC Meeting Dates",
        href: "/fomc-dates",
        icon: CalendarDays,
      },
      {
        label: "Economic Data Releases",
        href: "/data-releases",
        icon: LayoutDashboard,
      },
      {
        label: "Federal Reserve Announcements",
        href: "/fed-announcements",
        icon: Megaphone,
      },
    ],
  },
]

export function AppSidebar() {
  const { isCollapsed } = useSidebar()
  const pathname = usePathname()

  const [openCategory, setOpenCategory] = React.useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("sidebar-open-category")
      return saved || null
    }
    return null
  })

  const handleCategoryToggle = (categoryLabel: string) => {
    const newCategory = openCategory === categoryLabel ? null : categoryLabel
    setOpenCategory(newCategory)

    // Persist to localStorage
    if (typeof window !== "undefined") {
      if (newCategory) {
        localStorage.setItem("sidebar-open-category", newCategory)
      } else {
        localStorage.removeItem("sidebar-open-category")
      }
    }
  }

  return (
    <SidebarContent className="bg-black">
      <nav className="grid gap-1 px-2 pt-2">
        <TooltipProvider>
          {navigationCategories.map((category) => (
            <Collapsible
              key={category.label}
              open={openCategory === category.label}
              onOpenChange={() => handleCategoryToggle(category.label)}
              className="group/collapsible"
            >
              <SidebarGroup>
                <div className="transition-all">
                  <SidebarGroupLabel asChild>
                    <CollapsibleTrigger className="w-full">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className={cn(
                              "flex items-center gap-3 rounded-lg px-3 py-2 text-white transition-all hover:bg-gray-800",
                              isCollapsed && "justify-center !p-3 hover:bg-gray-800",
                              openCategory === category.label &&
                                "bg-gray-600 text-white border border-muted rounded-b-none",
                            )}
                          >
                            <category.icon className="h-6 w-6 flex-shrink-0" />
                            {!isCollapsed && (
                              <span className="truncate group-data-[state=open]/collapsible:font-semibold normal-case">
                                {category.label}
                              </span>
                            )}
                          </div>
                        </TooltipTrigger>
                        {isCollapsed && <TooltipContent side="right">{category.label}</TooltipContent>}
                      </Tooltip>
                    </CollapsibleTrigger>
                  </SidebarGroupLabel>
                  <CollapsibleContent>
                    {(openCategory === category.label || isCollapsed) && (
                      <div
                        className={cn(
                          "border-l border-r border-b border-muted rounded-b-lg",
                          isCollapsed ? "mx-1" : "mx-3",
                          isCollapsed && openCategory !== category.label && "border-none",
                        )}
                      >
                        <SidebarGroupContent className="pb-2">
                          <SidebarMenu>
                            {(isCollapsed ? category.items : openCategory === category.label ? category.items : []).map(
                              (item) => (
                                <SidebarMenuItem key={item.label}>
                                  <SidebarMenuButton
                                    asChild
                                    isActive={pathname === item.href}
                                    className={cn(
                                      "text-gray-300 hover:bg-gray-800 hover:text-white data-[active=true]:bg-gray-700 data-[active=true]:text-white",
                                      isCollapsed ? "mx-1 justify-center !p-2" : "ml-2 mr-2",
                                    )}
                                  >
                                    <Link href={item.href}>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <span
                                            className={cn("flex items-center gap-2", isCollapsed && "justify-center")}
                                          >
                                            <item.icon className="h-6 w-6 flex-shrink-0" />
                                            {!isCollapsed && (
                                              <span className="normal-case text-gray-400">{item.label}</span>
                                            )}
                                          </span>
                                        </TooltipTrigger>
                                        {isCollapsed && <TooltipContent side="right">{item.label}</TooltipContent>}
                                      </Tooltip>
                                    </Link>
                                  </SidebarMenuButton>
                                </SidebarMenuItem>
                              ),
                            )}
                          </SidebarMenu>
                        </SidebarGroupContent>
                      </div>
                    )}
                  </CollapsibleContent>
                </div>
              </SidebarGroup>
            </Collapsible>
          ))}
        </TooltipProvider>
      </nav>
    </SidebarContent>
  )
}
