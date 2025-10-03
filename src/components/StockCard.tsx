"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Sparkline from "@/components/Sparkline";
import { useInView } from "@/components/InView";

type Pt = { date: string; close: number };
type Quote = {
  symbol: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
};
type HistoryResp = {
  provider: "FINNHUB" | "STOOQ" | string;
  symbol: string;
  points: Pt[];
  granularity?: "5m" | "1d" | string;
};
type Profile = { symbol: string; name: string; logo: string | null; weburl?: string | null };

export default function StockCard({ symbol }: { symbol: string }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  const started = useRef(false); // start polling once per mount

  const [quote, setQuote] = useState<Quote | null>(null);
  const [history, setHistory] = useState<HistoryResp | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // small initial stagger to avoid spikes when many cards enter view together
  const STAGGER_MS = Math.min(150, 50 + Math.floor(Math.random() * 100));
  const POLL_MS = 60_000; // 60s

  useEffect(() => {
    if (!inView || started.current) return;
    started.current = true;

    let cancelled = false;
    let timer: any = null;

    const fetchOnce = async () => {
      try {
        setErr(null);

        // profile is static; fetch it only once then stop requesting it
        if (!profile) {
          const pr = await fetch(`/api/profile?symbol=${encodeURIComponent(symbol)}`);
          const pj = await pr.json();
          if (!pr.ok) throw new Error(pj?.error || "Profile error");
          if (!cancelled) setProfile(pj as Profile);
        }

        const [qr, hr] = await Promise.all([
          fetch(`/api/quote?symbol=${encodeURIComponent(symbol)}`),
          fetch(`/api/history?symbol=${encodeURIComponent(symbol)}&intraday=1`),
        ]);
        const [qj, hj] = await Promise.all([qr.json(), hr.json()]);

        if (!qr.ok) throw new Error(qj?.error || "Quote error");
        if (!hr.ok) throw new Error(hj?.error || "History error");

        if (!cancelled) {
          setQuote(qj as Quote);
          setHistory(hj as HistoryResp);
        }
      } catch (e: any) {
        if (!cancelled) setErr(String(e?.message || e));
      }
    };

    // initial (staggered) fetch, then poll
    const start = () => {
      fetchOnce();
      timer = setInterval(fetchOnce, POLL_MS);
    };
    const kickoff = setTimeout(start, STAGGER_MS);

    return () => {
      cancelled = true;
      clearTimeout(kickoff);
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, symbol]);

  const up = (quote?.change ?? 0) >= 0;
  const initials = symbol.replace(/[^A-Z]/g, "").slice(0, 2) || "?";

  return (
    <div ref={ref} className="rounded-2xl border p-4 shadow-sm hover:shadow-md transition">
      <div className="flex items-baseline justify-between">
        {/* Left: logo + name + price */}
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full overflow-hidden bg-gray-700 flex items-center justify-center text-xs text-white">
            {profile?.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.logo} alt={`${symbol} logo`} className="h-full w-full object-contain" loading="lazy" />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div>
            <Link href={`/stocks/${encodeURIComponent(symbol)}`}>
              <div className="text-lg font-semibold hover:underline">{profile?.name || symbol}</div>
            </Link>
            <div className="text-sm text-gray-500">
              Price: {quote?.price == null ? "—" : `$${quote.price.toFixed(2)}`}
            </div>
          </div>
        </div>

        {/* Right: change % */}
        <div className={`text-xl font-bold ${up ? "text-green-600" : "text-red-600"}`}>
          {up ? "↑" : "↓"} {quote?.changePct == null ? "—" : `${quote.changePct.toFixed(2)}%`}
        </div>
      </div>

      {/* Graph area */}
      <div className="mt-3">
        {err && <div className="text-sm text-red-600">Error: {err}</div>}
        {!err && !history && <div className="h-20 w-full animate-pulse rounded-md bg-gray-200/40" />}
        {history?.points && <Sparkline points={history.points} width={300} height={64} />}
        {history && (
          <div className="mt-1 text-[11px] text-gray-400 flex justify-between">
            <span>{history.granularity === "5m" ? "Live • 5m" : "EOD • 1d"}</span>
            <span>{history.provider === "FINNHUB" ? "● Finnhub" : "● Stooq"}</span>
          </div>
        )}
      </div>
    </div>
  );
}