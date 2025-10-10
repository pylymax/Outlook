"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface OptionsChainProps {
  symbol: string
}

export function OptionsChain({ symbol }: OptionsChainProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedExpiration, setSelectedExpiration] = useState<string | null>(null)

  const fetchOptionsData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)
    setSelectedExpiration(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=options`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      if (!result || !result.expirations || !Array.isArray(result.expirations)) {
        throw new Error("Invalid options data structure received from API.")
      }

      setData(result)
      if (result.expirations.length > 0) {
        setSelectedExpiration(result.expirations[0]) // Select the first expiration by default
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Options data fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchOptionsData(symbol)
    }
  }, [symbol])

  const handleExpirationChange = (value: string) => {
    setSelectedExpiration(value)
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Options Chain</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading options data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Options Chain</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load options data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchOptionsData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || !data.expirations || data.expirations.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Options Chain</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No options data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const calls = data.chains?.calls || []
  const puts = data.chains?.puts || []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Options Chain - {symbol}</CardTitle>
          <Select onValueChange={handleExpirationChange} value={selectedExpiration || ""}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select Expiration" />
            </SelectTrigger>
            <SelectContent>
              {data.expirations.map((exp: string) => (
                <SelectItem key={exp} value={exp}>
                  {exp}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Calls</h3>
          <ScrollArea className="h-[300px] w-full rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Strike</TableHead>
                  <TableHead>Last Price</TableHead>
                  <TableHead>Vol</TableHead>
                  <TableHead>OI</TableHead>
                  <TableHead>IV</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {calls.length > 0 ? (
                  calls.map((option: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{option.strike?.toFixed(2) || "N/A"}</TableCell>
                      <TableCell>{option.lastPrice?.toFixed(2) || "N/A"}</TableCell>
                      <TableCell>{option.volume?.toLocaleString() || "N/A"}</TableCell>
                      <TableCell>{option.openInterest?.toLocaleString() || "N/A"}</TableCell>
                      <TableCell>{(option.impliedVolatility * 100)?.toFixed(2) || "N/A"}%</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No call options available for this expiration.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-3">Puts</h3>
          <ScrollArea className="h-[300px] w-full rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Strike</TableHead>
                  <TableHead>Last Price</TableHead>
                  <TableHead>Vol</TableHead>
                  <TableHead>OI</TableHead>
                  <TableHead>IV</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {puts.length > 0 ? (
                  puts.map((option: any, index: number) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{option.strike?.toFixed(2) || "N/A"}</TableCell>
                      <TableCell>{option.lastPrice?.toFixed(2) || "N/A"}</TableCell>
                      <TableCell>{option.volume?.toLocaleString() || "N/A"}</TableCell>
                      <TableCell>{option.openInterest?.toLocaleString() || "N/A"}</TableCell>
                      <TableCell>{(option.impliedVolatility * 100)?.toFixed(2) || "N/A"}%</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No put options available for this expiration.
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
