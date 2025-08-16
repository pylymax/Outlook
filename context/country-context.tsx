"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

type Country = "us" | "ca"

interface CountryContextType {
  country: Country
  setCountry: (country: Country) => void
}

const CountryContext = createContext<CountryContextType | undefined>(undefined)

export const CountryProvider = ({ children }: { children: ReactNode }) => {
  const [country, setCountry] = useState<Country>("us") // Default to US

  return <CountryContext.Provider value={{ country, setCountry }}>{children}</CountryContext.Provider>
}

export const useCountry = () => {
  const context = useContext(CountryContext)
  if (context === undefined) {
    throw new Error("useCountry must be used within a CountryProvider")
  }
  return context
}
