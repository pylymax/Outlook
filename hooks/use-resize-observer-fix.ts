"use client"

import { useEffect } from "react"

/**
 * Suppresses the Chrome-only “ResizeObserver loop completed…” error that can be
 * thrown by libraries such as Recharts. It installs global listeners **once**.
 */
export function useResizeObserverFix() {
  useEffect(() => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const handler = (e: ErrorEvent) => {
      if (e?.message?.includes?.("ResizeObserver loop")) {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    }

    const rejection = (e: PromiseRejectionEvent) => {
      if ((e?.reason as any)?.message?.includes?.("ResizeObserver loop")) {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    }

    window.addEventListener("error", handler)
    window.addEventListener("unhandledrejection", rejection)

    return () => {
      window.removeEventListener("error", handler)
      window.removeEventListener("unhandledrejection", rejection)
    }
  }, [])
}
