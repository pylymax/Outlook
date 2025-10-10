export type DatedValue = {
  date: string // YYYY-MM-DD
  value: number
}

export type YahooPoint = {
  time: number // ms epoch
  close: number | null
}

export type YahooChartPayload = {
  points: YahooPoint[]
  last: number | null
  currency?: string
}

export type YahooQuote = {
  symbol: string
  price: number | null
  currency?: string
}

export type GoldOilData = {
  gold: {
    current: number | null
    currency?: string
    yahooIntraday?: YahooPoint[]
  }
  oil: {
    current: number | null
    currency?: string
    yahooIntraday?: YahooPoint[]
  }
  fred: {
    gold: DatedValue[]
    wti: DatedValue[]
    brent: DatedValue[]
  }
  correlation90d: DatedValue[]
  score0to100?: number
  source: string // "FRED+Yahoo" | "Yahoo"
}
