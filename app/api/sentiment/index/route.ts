import { NextResponse } from "next/server"
import type { FearGreedIndex } from "@/types/sentiment"

// Compose the index by calling the sibling endpoints on the same origin.
export async function GET(req: Request) {
  try {
    const origin = new URL(req.url).origin
    const [putCall, breadth, surveys, spreads, momentum, economic, flows, goldOil] = await Promise.all([
      fetch(`${origin}/api/sentiment/put-call`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/breadth`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/surveys`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/credit-spreads`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/momentum`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/economic`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/flows`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`${origin}/api/sentiment/gold-oil`, { cache: "no-store" }).then((r) => r.json()),
    ])

    const parts = [
      putCall?.score0to100,
      breadth?.score0to100,
      surveys?.score0to100,
      spreads?.score0to100,
      momentum?.score0to100,
      economic?.score0to100,
      flows?.score0to100,
      goldOil?.score0to100,
    ].filter((n: any) => typeof n === "number" && isFinite(n))

    const score0to100 =
      parts.length > 0 ? Math.round(parts.reduce((a: number, b: number) => a + b, 0) / parts.length) : 50

    const payload: FearGreedIndex = {
      score0to100,
      components: {
        putCall: putCall?.score0to100 ?? 50,
        breadth: breadth?.score0to100 ?? 50,
        surveys: surveys?.score0to100 ?? 50,
        creditSpreads: spreads?.score0to100 ?? 50,
        momentum: momentum?.score0to100 ?? 50,
        economic: economic?.score0to100 ?? 50,
        flows: flows?.score0to100 ?? 50,
        goldOil: goldOil?.score0to100 ?? 50,
      },
      updatedAt: new Date().toISOString(),
    }

    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
