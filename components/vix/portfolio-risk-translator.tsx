"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

function vixToDailyVol(vix: number | null) {
  // VIX is annualized implied vol (%). Convert to daily using sqrt(252).
  if (vix == null) return null
  return vix / 100 / Math.sqrt(252)
}

export default function PortfolioRiskTranslator() {
  const [portfolio, setPortfolio] = useState<number>(100000)
  const [proxy, setProxy] = useState<string>("SPX")
  const [vix, setVix] = useState<number | null>(20)

  const dailyVol = useMemo(() => vixToDailyVol(vix), [vix])

  const scenarios = useMemo(() => {
    if (dailyVol == null) return null
    const days = { "1D": 1, "1W": 5, "1M": 21 }
    const out: { label: string; pct: number; dollars: number }[] = []
    for (const [label, d] of Object.entries(days)) {
      const sigma = dailyVol * Math.sqrt(d) // scaling
      const pct = sigma * 1.0 * 100 // 1-sigma move
      const dollars = (pct / 100) * portfolio
      out.push({ label, pct, dollars })
    }
    return out
  }, [dailyVol, portfolio])

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Portfolio Risk Translator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label htmlFor="portfolio">Portfolio Value</Label>
            <Input
              id="portfolio"
              type="number"
              min={0}
              value={portfolio}
              onChange={(e) => setPortfolio(Number(e.target.value))}
            />
          </div>
          <div>
            <Label>Index Proxy</Label>
            <Select value={proxy} onValueChange={setProxy}>
              <SelectTrigger>
                <SelectValue placeholder="Select index" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SPX">SPX</SelectItem>
                <SelectItem value="TSX">TSX</SelectItem>
                <SelectItem value="NDX">NDX</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="vix">Current VIX</Label>
            <Input
              id="vix"
              type="number"
              min={0}
              step="0.01"
              value={vix ?? ""}
              onChange={(e) => setVix(e.target.value === "" ? null : Number(e.target.value))}
            />
          </div>
        </div>
        {scenarios ? (
          <div className="grid grid-cols-3 gap-4">
            {scenarios.map((s) => (
              <div key={s.label} className="rounded-md border p-3">
                <div className="text-xs text-muted-foreground">{s.label} 1σ move</div>
                <div className="text-xl font-semibold tabular-nums">{s.pct.toFixed(2)}%</div>
                <div className="text-sm tabular-nums">${s.dollars.toFixed(2)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">Enter a VIX value to estimate moves.</div>
        )}
        <div className="text-xs text-muted-foreground">Assumes lognormal scaling and uses implied vol as proxy.</div>
      </CardContent>
    </Card>
  )
}
