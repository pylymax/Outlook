export interface VIXDataPoint {
  date: string;
  value: number;
}

export type VIXHistoricalData = {
  [key: string]: VIXDataPoint[];
}

export interface VIXDashboardMetric {
  currentPrice: number | null;
  change: number | null;
  percentChange: number | null;
  message?: string;
  error?: string;
}

export interface VIXDashboardMetrics {
  "^VIX": VIXDashboardMetric;
  "^VIX9D": VIXDashboardMetric;
  "^VIX3M": VIXDashboardMetric;
  "^VXMT": VIXDashboardMetric;
  "^VVIX": VIXDashboardMetric;
  "^SKEW": VIXDashboardMetric;
}

export type VIXRegime = "Normal" | "Elevated" | "Crisis" | "Low Volatility" | "Unknown";

export type PortfolioRiskOutput = {
  oneDayPercent: string;
  oneDayDollar: string;
  oneWeekPercent: string;
  oneWeekDollar: string;
  oneMonthPercent: string;
  oneMonthDollar: string;
};

export interface VIXIntradayData {
  timestamp: string;
  value: number;
}

export type AlphaVantageTimeSeries = {
  "1. open": string;
  "2. high": string;
  "3. low": string;
  "4. close": string;
  "5. volume": string;
}

export type AlphaVantageDailyData = {
  "Meta Data": {
    "1. Information": string;
    "2. Symbol": string;
    "3. Last Refreshed": string;
    "4. Output Size": string;
    "5. Time Zone": string;
  };
  "Time Series (Daily)": {
    [date: string]: AlphaVantageTimeSeries;
  };
}

export type AlphaVantageIntradayData = {
  "Meta Data": {
    "1. Information": string;
    "2. Symbol": string;
    "3. Last Refreshed": string;
    "4. Interval": string;
    "5. Output Size": string;
    "6. Time Zone": string;
  };
  "Time Series (5min)"?: {
    [datetime: string]: AlphaVantageTimeSeries;
  };
  "Time Series (1min)"?: {
    [datetime: string]: AlphaVantageTimeSeries;
  };
};
