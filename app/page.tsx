"use client"

import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function Page() {
  return (
    <div className="space-y-6">
      <div className="mb-6 space-y-2 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl" data-page-title>
          Economic Indicators Overview
        </h1>
        <p className="text-lg leading-8 text-gray-400">
          A quick glance at key macroeconomic data and Federal Reserve policy.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Federal Reserve Liquidity</CardTitle>
            <CardDescription className="text-gray-400">
              Quadrant Analysis: Fed Funds Rate vs. Fed Balance Sheet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">
              Understand the current monetary policy stance and its implications for markets.
            </p>
            <Link href="/fed-liquidity" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Federal Funds Rate</CardTitle>
            <CardDescription className="text-gray-400">
              The interest rate at which depository institutions lend reserve balances to other institutions overnight
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">Track the Fed's primary policy rate and its historical trends.</p>
            <Link href="/federal-funds-rate" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Unemployment Rate</CardTitle>
            <CardDescription className="text-gray-400">
              The number of unemployed as a percentage of the labor force
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">Monitor labor market health and its impact on economic growth.</p>
            <Link href="/unemployment-rate" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Consumer Price Index</CardTitle>
            <CardDescription className="text-gray-400">
              A measure of the average change over time in the prices paid by urban consumers for goods and services
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">
              Keep an eye on inflation trends and their effect on purchasing power.
            </p>
            <Link href="/cpi" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Gross Domestic Product (GDP)</CardTitle>
            <CardDescription className="text-gray-400">
              The total monetary or market value of all finished goods and services produced within a country
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">Assess the overall economic output and growth of the nation.</p>
            <Link href="/gdp" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">10-Year Treasury Rate</CardTitle>
            <CardDescription className="text-gray-400">
              Market yield on U.S. Treasury securities at 10-year constant maturity
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">
              Understand long-term interest rate benchmarks and market sentiment.
            </p>
            <Link href="/treasury-rate" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">M2 Money Supply</CardTitle>
            <CardDescription className="text-gray-400">
              M2 includes M1 plus savings deposits, small-denomination time deposits, and retail money market funds
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-400 mb-4">
              Track the broad measure of money in circulation and its liquidity implications.
            </p>
            <Link href="/m2-money-supply" passHref>
              <Button variant="outline" className="w-full bg-transparent border-gray-700 text-white hover:bg-gray-800">
                View Details
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
