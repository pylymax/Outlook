import { NextResponse } from "next/server"
import { spawn } from "child_process"

// Simple in-memory cache
const cache = new Map<string, { data: any; timestamp: number; ttl: number }>()

function getCachedData(key: string) {
  const cached = cache.get(key)
  if (cached && Date.now() - cached.timestamp < cached.ttl) {
    return cached.data
  }
  cache.delete(key)
  return null
}

function setCachedData(key: string, data: any, ttlMinutes: number) {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl: ttlMinutes * 60 * 1000,
  })
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol")?.toUpperCase().trim()
  const endpoint = searchParams.get("endpoint")?.toLowerCase().trim() || "info"

  // Validate inputs
  if (!symbol) {
    return NextResponse.json({ error: "Symbol is required" }, { status: 400 })
  }

  if (symbol.length > 10) {
    return NextResponse.json({ error: "Invalid symbol format" }, { status: 400 })
  }

  const validEndpoints = ["info", "history", "dividends", "earnings", "options", "holders", "sustainability"]
  if (!validEndpoints.includes(endpoint)) {
    return NextResponse.json(
      { error: `Invalid endpoint. Must be one of: ${validEndpoints.join(", ")}` },
      { status: 400 },
    )
  }

  const cacheKey = `${symbol}-${endpoint}`
  const cached = getCachedData(cacheKey)
  if (cached) {
    return NextResponse.json(cached)
  }

  try {
    const pythonProcess = spawn("python3", ["scripts/yfinance-data.py", symbol, endpoint], {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30000,
    })

    let stdoutData = ""
    let stderrData = ""

    pythonProcess.stdout.on("data", (chunk) => {
      stdoutData += chunk.toString()
    })

    pythonProcess.stderr.on("data", (chunk) => {
      stderrData += chunk.toString()
    })

    const exitCode = await new Promise<number>((resolve, reject) => {
      pythonProcess.on("close", resolve)
      pythonProcess.on("error", (error) => {
        reject(new Error(`Process spawn error: ${error.message}`))
      })

      setTimeout(() => {
        pythonProcess.kill()
        reject(new Error("Python script execution timed out"))
      }, 30000)
    })

    if (process.env.NODE_ENV === "development") {
      console.log(`Python script exit code: ${exitCode}`)
      console.log(`Python stdout (first 500 chars): ${stdoutData.substring(0, 500)}`)
      if (stderrData) {
        console.warn(`Python stderr: ${stderrData}`)
      }
    }

    if (exitCode !== 0) {
      return NextResponse.json(
        {
          error: `Python script failed with exit code ${exitCode}. Required libraries (yfinance, pandas) may not be installed.`,
        },
        { status: 500 },
      )
    }

    let parsedPythonOutput: { data?: any; error?: string; stderr_output?: string }
    try {
      const trimmedOutput = stdoutData.trim()
      if (!trimmedOutput) {
        return NextResponse.json({ error: "Python script returned empty output" }, { status: 500 })
      }

      // Check if output looks like JSON (starts with { or [)
      if (!trimmedOutput.startsWith("{") && !trimmedOutput.startsWith("[")) {
        console.error("Non-JSON output from Python script:", trimmedOutput.substring(0, 200))
        return NextResponse.json(
          { error: "Python script returned non-JSON output. Required libraries may not be installed." },
          { status: 500 },
        )
      }

      parsedPythonOutput = JSON.parse(trimmedOutput)
    } catch (parseError) {
      console.error("Failed to parse Python stdout as JSON:", parseError)
      console.error("Raw output:", stdoutData.substring(0, 500))
      return NextResponse.json(
        {
          error: `Invalid JSON response from Python script. This usually indicates missing dependencies (yfinance, pandas).`,
        },
        { status: 500 },
      )
    }

    if (parsedPythonOutput.error) {
      if (process.env.NODE_ENV === "development") {
        console.error(`Python script reported error: ${parsedPythonOutput.error}`)
        if (parsedPythonOutput.stderr_output) {
          console.error(`Python script internal stderr: ${parsedPythonOutput.stderr_output}`)
        }
      }
      return NextResponse.json({ error: parsedPythonOutput.error }, { status: 400 })
    }

    if (parsedPythonOutput.data !== undefined) {
      const ttl = endpoint === "history" ? 60 : 1440
      setCachedData(cacheKey, parsedPythonOutput.data, ttl)
      return NextResponse.json(parsedPythonOutput.data)
    } else {
      return NextResponse.json({ error: "Python script returned no data or an unexpected structure." }, { status: 500 })
    }
  } catch (error) {
    console.error("API route caught an exception:", error)
    return NextResponse.json(
      { error: `Server error: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 },
    )
  }
}
