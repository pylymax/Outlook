import { NextResponse } from "next/server"

const FRED_API_KEY = "1b2a219b3935cb18a09b155e0f650f54"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const series = searchParams.get("series")
  const start = searchParams.get("start")
  const end = searchParams.get("end")

  if (!series || !start || !end) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  }

  try {
    const fredUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${FRED_API_KEY}&file_type=json&observation_start=${start}&observation_end=${end}&sort_order=asc`

    const response = await fetch(fredUrl)
    if (!response.ok) {
      throw new Error(`FRED API request failed with status ${response.status}`)
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching from FRED:", error)
    return NextResponse.json({ error: "Failed to fetch data from FRED" }, { status: 500 })
  }
}
