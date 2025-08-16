export function formatDate(input: Date | number | string): string {
  const d = input instanceof Date ? input : new Date(input)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function epochToDate(ms: number): string {
  return formatDate(ms)
}

export function pctChange(prev: number, curr: number): number {
  if (!isFinite(prev) || !isFinite(curr) || prev === 0) return 0
  return ((curr - prev) / Math.abs(prev)) * 100
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function normalize(value: number, min: number, max: number): number {
  if (min === max) return 0
  const v = clamp(value, min, max)
  return (v - min) / (max - min)
}

type Dated = { date: string; value: number }

function joinByDate(a: Dated[], b: Dated[]): { date: string; a: number | null; b: number | null }[] {
  const ma = new Map(a.map((p) => [p.date, p.value]))
  const mb = new Map(b.map((p) => [p.date, p.value]))
  const dates = Array.from(new Set<string>([...ma.keys(), ...mb.keys()])).sort()
  return dates.map((d) => ({ date: d, a: ma.get(d) ?? null, b: mb.get(d) ?? null }))
}

function returnsFromSeries(series: { date: string; value: number }[]): { date: string; ret: number }[] {
  const out: { date: string; ret: number }[] = []
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1]?.value
    const curr = series[i]?.value
    if (isFinite(prev) && isFinite(curr) && prev !== 0) {
      out.push({ date: series[i].date, ret: (curr - prev) / prev })
    }
  }
  return out
}

export function rollingCorrelation(
  aSeries: Dated[],
  bSeries: Dated[],
  window: number,
): { date: string; value: number }[] {
  if (!aSeries.length || !bSeries.length || window <= 2) return []
  const aRet = returnsFromSeries(aSeries)
  const bRet = returnsFromSeries(bSeries)
  const joined = joinByDate(
    aRet.map((p) => ({ date: p.date, value: p.ret })),
    bRet.map((p) => ({ date: p.date, value: p.ret })),
  )

  const result: { date: string; value: number }[] = []
  const bufA: number[] = []
  const bufB: number[] = []

  for (const row of joined) {
    if (row.a == null || row.b == null) {
      // keep window continuity by clearing
      bufA.length = 0
      bufB.length = 0
      continue
    }
    bufA.push(row.a)
    bufB.push(row.b)
    if (bufA.length > window) {
      bufA.shift()
      bufB.shift()
    }
    if (bufA.length === window) {
      const corr = pearson(bufA, bufB)
      result.push({ date: row.date, value: corr })
    }
  }
  return result
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function mapTo01(value: number, min: number, max: number): number {
  if (min === max) return 0.5
  return clamp01((value - min) / (max - min))
}

export function rollingSMA(data: number[], window: number): number[] {
  if (window <= 0 || data.length === 0) return []

  const result: number[] = []
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - window + 1)
    const slice = data.slice(start, i + 1)
    const sum = slice.reduce((acc, val) => acc + val, 0)
    result.push(sum / slice.length)
  }
  return result
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}
function pearson(a: number[], b: number[]): number {
  const n = a.length
  if (n !== b.length || n === 0) return 0
  const ma = mean(a)
  const mb = mean(b)
  let num = 0
  let da = 0
  let db = 0
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma
    const xb = b[i] - mb
    num += xa * xb
    da += xa * xa
    db += xb * xb
  }
  const den = Math.sqrt(da) * Math.sqrt(db)
  return den === 0 ? 0 : num / den
}
