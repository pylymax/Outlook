"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function RetailInvestorInsights() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Retail Investor Insights</CardTitle>
      </CardHeader>
      <CardContent className="text-sm space-y-3 leading-6">
        <p>
          Confidence shifts can drive sector rotation: when confidence rises, consumer discretionary stocks (travel,
          autos, apparel, restaurants) often outperform; when it falls, consumer staples (grocers, household products)
          and discount retailers can show relative strength.
        </p>
        <ul className="list-disc pl-5">
          <li>Improving CCI: watch discretionary ETFs and cyclical retail names.</li>
          <li>Falling CCI: staples, dollar stores, and warehouse clubs tend to be resilient.</li>
          <li>Extreme drops: consider balance sheet quality and cash flow durability.</li>
        </ul>
        <p className="text-xs text-muted-foreground">
          This is educational content, not investment advice. Do your own research.
        </p>
      </CardContent>
    </Card>
  )
}
