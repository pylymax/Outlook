type FredObs = { date: string; value: string }
export type FredObservation = { date: string; value: number }

const FRED_BASE = "https://api.stlouisfed.org/fred"

export function hasValidFredKey(): boolean {
  const key = process.env.FRED_API_KEY
  return !!key && /^[a-z0-9]{32}$/.test(key)
}

export async function getFredObservations(
  seriesId: string,
  params: Record<string, string | number | undefined> = {},
): Promise<FredObservation[]> {
  const apiKey = process.env.FRED_API_KEY
  if (!apiKey) {
    throw new Error("Missing FRED_API_KEY")
  }

  const search = new URLSearchParams()
  search.set("series_id", seriesId)
  search.set("api_key", apiKey)
  search.set("file_type", "json")
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) search.set(k, String(v))
  }

  const url = `${FRED_BASE}/series/observations?${search.toString()}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`FRED error (${res.status}): ${text}`)
  }
  const json = (await res.json()) as { observations?: FredObs[] }
  const obs = (json.observations ?? [])
    .map((o) => ({
      date: o.date.slice(0, 10),
      value: o.value === "." ? Number.NaN : Number(o.value),
    }))
    .filter((o) => Number.isFinite(o.value)) as FredObservation[]

  obs.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return obs
}

/**
 * Try multiple series IDs. Returns [] if all fail. Never throws.
 */
export async function tryFredSeries(
  ids: string[],
  params: Record<string, string | number | undefined> = {},
): Promise<FredObservation[]> {
  // If the key is invalid format, skip calling FRED to avoid 400s
  if (!hasValidFredKey()) return []
  for (const id of ids) {
    try {
      const data = await getFredObservations(id, params)
      if (data.length) return data
    } catch {
      // continue
    }
  }
  return []
}

export async function getFredLatest(
  seriesId: string,
  params: Record<string, string | number | undefined> = {},
): Promise<FredObservation | null> {
  try {
    const observations = await getFredObservations(seriesId, {
      ...params,
      limit: 1,
      sort_order: "desc",
    })
    return observations.length > 0 ? observations[0] : null
  } catch {
    return null
  }
}
