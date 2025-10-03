"use client";

import { useEffect, useState } from "react";
import Sparkline from "@/components/Sparkline";

type Pt = { date: string; close: number };
type Quote = { symbol: string; price: number | null; changePct: number | null };
type HistoryResp = { provider: "FINNHUB" | "STOOQ" | string; symbol: string; points: Pt[] };

export default function StockDetailClient({ symbol }: { symbol: string }) {
  const [history, setHistory] = useState<HistoryResp | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    setErr(null);
    setHistory(null);
    setQuote(null);

    const fetchHistory = fetch(
      `/api/history?symbol=${encodeURIComponent(symbol)}&days=90`,
      { signal: controller.signal }
    ).then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "History error");
      return j as HistoryResp;
    });

    const fetchQuote = fetch(
      `/api/quote?symbol=${encodeURIComponent(symbol)}`,
      { signal: controller.signal }
    ).then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || "Quote error");
      return j as Quote;
    });

    Promise.all([fetchHistory, fetchQuote])
      .then(([h, q]) => {
        setHistory(h);
        setQuote(q);
      })
      .catch((e: any) => {
        // Ignore aborts on route change
        if (e?.name === "AbortError") return;
        setErr(String(e?.message || e));
      });

    return () => controller.abort();
  }, [symbol]);

  const points = history?.points ?? null;

  return (
    <main className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{symbol} — Daily (90d)</h1>
        {history && (
          <span className="text-xs text-gray-500 border rounded-full px-2 py-0.5">
            {history.provider === "FINNHUB" ? "● Finnhub" : "● Stooq"}
          </span>
        )}
      </div>

      {err && <div className="text-red-600">Error: {err}</div>}
      {!err && !points && <div>Loading…</div>}

      {points && (
        <div className="rounded-2xl border p-4">
          <Sparkline points={points} width={640} height={160} />
          <div className="text-sm text-gray-500 mt-2">
            {points[0].date} → {points[points.length - 1].date}
          </div>
        </div>
      )}

      {quote && (
        <div className="text-sm text-gray-600">
          Last: {quote.price == null ? "—" : `$${quote.price.toFixed(2)}`} ·{" "}
          Change: {quote.changePct == null ? "—" : `${quote.changePct.toFixed(2)}%`}
        </div>
      )}
    </main>
  );
}