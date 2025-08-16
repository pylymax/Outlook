"use client"

import { CryptoAnalysis } from "@/components/crypto/crypto-analysis"

export default function CryptoPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl" data-page-title>
          Crypto Analysis
        </h1>
        <p className="text-lg leading-8 text-gray-400">
          Comprehensive cryptocurrency analysis with Bitcoin and Ethereum metrics
        </p>
      </div>

      <CryptoAnalysis />
    </div>
  )
}
