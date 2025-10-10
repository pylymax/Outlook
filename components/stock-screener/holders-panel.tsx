"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface HoldersPanelProps {
  symbol: string
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#AF19FF", "#FF196B"]

export function HoldersPanel({ symbol }: HoldersPanelProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchHoldersData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=holders`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      // Check if data is empty or missing expected keys
      if (!result || (!result.institutional && !result.insider)) {
        throw new Error("No institutional or insider holders data found.")
      }

      setData(result)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Holders data fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchHoldersData(symbol)
    }
  }, [symbol])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Institutional & Insider Holders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading holders data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Institutional & Insider Holders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load holders data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchHoldersData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || (!data.institutional && !data.insider)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Institutional & Insider Holders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No institutional or insider holders data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const institutionalHolders = data.institutional || []
  const insiderTransactions = data.insider || []

  // Prepare data for Pie Chart (Top 5 institutional holders by percentage)
  const pieChartData = institutionalHolders
    .sort((a: any, b: any) => (b.percentage || 0) - (a.percentage || 0))
    .slice(0, 5)
    .map((holder: any) => ({
      name: holder.holder,
      value: holder.percentage,
    }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Institutional & Insider Holders - {symbol}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Top Institutional Holders</h3>
          {pieChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
                >
                  {pieChartData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `${value.toFixed(2)}%`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-muted-foreground py-4">No institutional holder data for chart.</div>
          )}
          <ScrollArea className="h-[200px] w-full rounded-md border mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Holder</TableHead>
                  <TableHead>Shares</TableHead>
                  <TableHead>% Out</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {institutionalHolders.length > 0 ? (
                  institutionalHolders.map((holder: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{holder.holder || "N/A"}</TableCell>
                      <TableCell>{holder.shares?.toLocaleString() || "N/A"}</TableCell>
                      <TableCell>{((holder.percentage || 0) * 100)?.toFixed(2) || "N/A"}%</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                      No institutional holders data available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-3">Recent Insider Transactions</h3>
          <ScrollArea className="h-[500px] w-full rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Owner</TableHead>
                  <TableHead>Relation</TableHead>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Shares</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {insiderTransactions.length > 0 ? (
                  insiderTransactions.map((tx: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{tx.Owner || "N/A"}</TableCell>
                      <TableCell>{tx.Relationship || "N/A"}</TableCell>
                      <TableCell>{tx.Transaction || "N/A"}</TableCell>
                      <TableCell>{tx.Date || "N/A"}</TableCell>
                      <TableCell>{tx.Shares?.toLocaleString() || "N/A"}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No recent insider transactions available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  )
}
