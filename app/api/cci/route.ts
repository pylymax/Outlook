import { NextResponse } from "next/server"

type Obs = { date: string; value: number }
type FredObs = { date: string; value: string }

const SERIES = {
  // Headline candidates: try in order until one succeeds.
  headlineCandidates: [
    "UMCSENT", // University of Michigan: Consumer Sentiment (primary - this works)
    "CSCICP03USM665S", // OECD Consumer Confidence for US (backup)
    "CONCCONF", // Conference Board Consumer Confidence Index (keep as last fallback)
  ],
  umichSent: "UMCSENT", // Sentiment
  umichCurrent: "UMCSCA", // Current Conditions
  umichExpect: "UMCSM", // Expectations
  cpi: "CPIAUCSL", // CPI Index (level)
}

// Build URL to your internal /api/fred with multiple param names for compatibility.
function fredUrl(origin: string, seriesId: string, start?: string, end?: string) {
  const u = new URL("/api/fred", origin)
  u.searchParams.set("series_id", seriesId)
  u.searchParams.set("series", seriesId)
  if (start) {
    u.searchParams.set("start", start)
    u.searchParams.set("observation_start", start)
  }
  if (end) {
    u.searchParams.set("end", end)
    u.searchParams.set("observation_end", end)
  }
  return u.toString()
}

async function fetchFredSeries(origin: string, seriesId: string, start?: string, end?: string): Promise<Obs[]> {
  const url = fredUrl(origin, seriesId, start, end)
  const res = await fetch(url, { cache: "no-store" })
  const ct = res.headers.get("content-type") || ""
  const bodyText = await res.text()
  if (!ct.includes("application/json")) {
    throw new Error(`Upstream /api/fred non-JSON (${res.status}): ${bodyText.slice(0, 200)}`)
  }
  let json: any
  try {
    json = JSON.parse(bodyText)
  } catch {
    throw new Error(`/api/fred invalid JSON (${res.status}): ${bodyText.slice(0, 200)}`)
  }
  if (!res.ok) {
    throw new Error(json?.error || json?.error_message || `FRED HTTP ${res.status}`)
  }
  const obs: FredObs[] = Array.isArray(json?.observations) ? json.observations : []
  return obs
    .filter((o) => o.value !== "." && o.value != null && !Number.isNaN(Number.parseFloat(o.value)))
    .map((o) => ({ date: o.date, value: Number.parseFloat(o.value) }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

function rangeToDates(range: string | null): { start: string; end: string } {
  const now = new Date()
  const end = now.toISOString().slice(0, 10)
  const startDate = new Date(now)
  switch (range) {
    case "1Y":
      startDate.setFullYear(now.getFullYear() - 1)
      break
    case "5Y":
      startDate.setFullYear(now.getFullYear() - 5)
      break
    case "10Y":
      startDate.setFullYear(now.getFullYear() - 10)
      break
    default:
      startDate.setFullYear(now.getFullYear() - 15)
  }
  const start = startDate.toISOString().slice(0, 10)
  return { start, end }
}

function computeYoY(series: Obs[]): Obs[] {
  const out: Obs[] = []
  for (let i = 12; i < series.length; i++) {
    const cur = series[i]
    const prev = series[i - 12]
    if (!prev || prev.value === 0) continue
    out.push({ date: cur.date, value: ((cur.value - prev.value) / prev.value) * 100 })
  }
  return out
}

function toCsv(rows: { date: string; [k: string]: number | null | undefined }[]) {
  const keys = new Set<string>(["date"])
  rows.forEach((r) => Object.keys(r).forEach((k) => keys.add(k)))
  const cols = Array.from(keys)
  const lines = [cols.join(",")]
  for (const r of rows) {
    lines.push(cols.map((c) => (c === "date" ? r.date : ((r as any)[c] ?? ""))).join(","))
  }
  return lines.join("\n")
}

export async function GET(request: Request) {
  const u = new URL(request.url)
  const { origin, searchParams } = u
  const range = searchParams.get("range")
  const format = searchParams.get("format")
  const explicitStart = searchParams.get("start")
  const explicitEnd = searchParams.get("end")
  const { start, end } = explicitStart && explicitEnd ? { start: explicitStart, end: explicitEnd } : rangeToDates(range)

  const warnings: string[] = []
  let headline: Obs[] = []
  let headlineSeriesUsed: string | null = null

  // Try headline candidates in order; pick the first that returns data.
  for (const candidate of SERIES.headlineCandidates) {
    try {
      const arr = await fetchFredSeries(origin, candidate, start, end)
      if (arr.length) {
        headline = arr
        headlineSeriesUsed = candidate
        break
      } else {
        warnings.push(`No observations returned for ${candidate}`)
      }
    } catch (err: any) {
      warnings.push(`Headline ${candidate} failed: ${err?.message || "unknown error"}`)
      continue
    }
  }

  // Subcomponents and context
  let umichSent: Obs[] = []
  let umichCurrent: Obs[] = []
  let umichExpected: Obs[] = []
  let cpi: Obs[] = []

  try {
    // Fetch UMich Sentiment (should work based on logs)
    try {
      umichSent = await fetchFredSeries(origin, SERIES.umichSent, start, end)
    } catch (err: any) {
      warnings.push(`UMich Sentiment (${SERIES.umichSent}) failed: ${err?.message}`)
    }

    // Try UMich Current - may fail based on logs
    try {
      umichCurrent = await fetchFredSeries(origin, SERIES.umichCurrent, start, end)
    } catch (err: any) {
      warnings.push(`UMich Current (${SERIES.umichCurrent}) failed: ${err?.message}`)
    }

    // Try UMich Expectations - may fail based on logs
    try {
      umichExpected = await fetchFredSeries(origin, SERIES.umichExpect, start, end)
    } catch (err: any) {
      warnings.push(`UMich Expectations (${SERIES.umichExpect}) failed: ${err?.message}`)
    }

    // Fetch CPI (should work based on logs)
    try {
      cpi = await fetchFredSeries(origin, SERIES.cpi, start, end)
    } catch (err: any) {
      warnings.push(`CPI (${SERIES.cpi}) failed: ${err?.message}`)
    }
  } catch (e: any) {
    warnings.push(`Subcomponent fetch error: ${e?.message || "unknown error"}`)
  }

  // If we still have no headline, return a clear error
  if (!headline.length) {
    return NextResponse.json(
      {
        error: "Unable to load any headline consumer confidence series from FRED candidates.",
        tried: SERIES.headlineCandidates,
        warnings,
      },
      { status: 502 },
    )
  }

  // Build merged rows for CSV convenience
  const byDate = new Map<
    string,
    {
      date: string
      headline?: number
      umichSent?: number
      umichCurrent?: number
      umichExpect?: number
      cpi?: number
      cpiYoY?: number
    }
  >()
  function add(
    arr: Obs[],
    key:
      | keyof Omit<ReturnType<typeof Object>, "">
      | "headline"
      | "umichSent"
      | "umichCurrent"
      | "umichExpect"
      | "cpi"
      | "cpiYoY",
  ) {
    arr.forEach((o) => {
      const row = byDate.get(o.date) || { date: o.date }
      ;(row as any)[key] = o.value
      byDate.set(o.date, row)
    })
  }
  add(headline, "headline")
  add(umichSent, "umichSent")
  add(umichCurrent, "umichCurrent")
  add(umichExpected, "umichExpect")
  add(cpi, "cpi")
  const cpiYoY = computeYoY(cpi)
  add(cpiYoY, "cpiYoY" as any)

  const mergedRows = Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : 1))
  const payload = {
    meta: {
      start,
      end,
      range: range || (explicitStart ? "custom" : "15Y"),
      generatedAt: new Date().toISOString(),
      headlineSeriesUsed,
    },
    latest: {
      headline: headline.at(-1) || null,
      umichSent: umichSent.at(-1) || null,
      umichCurrent: umichCurrent.at(-1) || null,
      umichExpect: umichExpected.at(-1) || null,
      cpiYoY: cpiYoY.at(-1) || null,
    },
    series: {
      headline,
      umichSent,
      umichCurrent,
      umichExpect: umichExpected,
      cpi,
      cpiYoY,
    },
    warnings,
  }

  if (format === "csv") {
    const csv = toCsv(mergedRows as any)
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="cci_${start}_${end}.csv"`,
        "cache-control": "public, max-age=3600",
      },
    })
  }

  return NextResponse.json(payload, {
    headers: {
      "cache-control": "public, max-age=300, stale-while-revalidate=600",
    },
  })
}
