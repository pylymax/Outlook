"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function CciOverview() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Overview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-6">
        <p>
          The Consumer Confidence Index (CCI) measures households’ assessment of current conditions and expectations
          for the economy. It’s closely watched because consumer spending makes up a large share of GDP. When
          confidence rises, discretionary spending tends to improve; when it falls, consumers often shift toward
          essentials and savings.
        </p>
        <ul className="list-disc pl-5">
          <li>Higher CCI → stronger demand for travel, leisure, autos, home goods.</li>
          <li>Lower CCI → resilience in staples, discount retailers, and value-oriented categories.</li>
        </ul>
      </CardContent>
    </Card>
  )
}
