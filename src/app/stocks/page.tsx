"use client";

import StockCard from "@/components/StockCard";

const DEFAULTS = ["AAPL","MSFT","NVDA","AMZN","GOOGL","META","TSLA","BRK.B","AVGO","JPM"];

export default function StocksPage() {
  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Popular Stocks</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEFAULTS.map((sym) => (
          <StockCard key={sym} symbol={sym} />
        ))}
      </div>
    </main>
  );
}