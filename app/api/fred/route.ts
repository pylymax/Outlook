import { NextResponse } from "next/server"

const FRED_API_KEY = "1b2a219b3935cb18a09b155e0f650f54"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const series = searchParams.get("series")
  const start = searchParams.get("start")
  const end = searchParams.get("end")

  console.log(`FRED API request: series=${series}, start=${start}, end=${end}`)

  if (!series || !start || !end) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
  }

  try {
    const fredUrl = `https://api.stlouisfed.org/fred/series/observations?series_id=${series}&api_key=${FRED_API_KEY}&file_type=json&observation_start=${start}&observation_end=${end}&sort_order=asc`

    console.log(`Calling FRED URL: ${fredUrl}`)

    const response = await fetch(fredUrl)

    console.log(`FRED response status: ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`FRED API error response: ${errorText}`)
      throw new Error(`FRED API request failed with status ${response.status}: ${errorText}`)
    }

    const data = await response.json()

    console.log(`FRED response data keys: ${Object.keys(data)}`)
    console.log(`FRED observations count: ${data.observations?.length || 0}`)

    // Check if FRED returned an error in the JSON response
    if (data.error_message) {
      console.error(`FRED API error message: ${data.error_message}`)
      throw new Error(`FRED API error: ${data.error_message}`)
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching from FRED:", error)
    return NextResponse.json({ error: "Failed to fetch data from FRED" }, { status: 500 })
  }
}
