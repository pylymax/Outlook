"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMemo, useState } from "react"

export default function DataDownload() {
  const [range, setRange] = useState<"1Y" | "5Y" | "10Y">("10Y")
  const url = useMemo(() => `/api/cci?range=${range}&format=csv`, [range])

  return (
    <Card>
      <CardHeader>
        <CardTitle>CSV Download</CardTitle>
      </CardHeader>
      <CardContent className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">Export historical CCI and related series</div>
        <div className="flex items-center gap-2">
          <select
            className="h-9 rounded-md border bg-transparent px-2 text-sm"
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
          >
            <option value="1Y">1Y</option>
            <option value="5Y">5Y</option>
            <option value="10Y">10Y</option>
          </select>
          <Button asChild>
            <a href={url}>Download CSV</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
