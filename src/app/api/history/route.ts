import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "AAPL").toUpperCase();
  const days = Number(searchParams.get("days") || 90);
  const intraday = searchParams.get("intraday") === "1";

  const token = process.env.FINNHUB_API_KEY;

  // ---------- FINNHUB ----------
  if (token) {
    try {
      if (intraday) {
        // Try last ~10 hours of 5-minute bars (covers RTH + some pre/after-hours)
        const to = Math.floor(Date.now() / 1000);
        const from = to - 60 * 60 * 10;

        const url = `https://finnhub.io/api/v1/stock/candle?symbol=${encodeURIComponent(
          symbol
        )}&resolution=5&from=${from}&to=${to}&token=${token}`;

        // No cache for intraday
        const r = await fetch(url, { cache: "no-store" });
        const j: any = await r.json();

        if (r.ok && j?.s === "ok" && Array.isArray(j.t) && j.t.length > 0) {
          const points = j.t.map((ts: number, i: number) => ({
            date: new Date(ts * 1000).toISOString(), // full ISO (intraday)
            close: Number(j.c[i]),
          }));
          return NextResponse.json({
            provider: "FINNHUB",
            symbol,
            points,
            granularity: "5m",
          });
        }

        // If no intraday data (closed/holiday), continue to daily below
      }

      // Daily bars (EOD), lightly cached
      const now = Math.floor(Date.now() / 1000);
      const fromDaily = now - 60 * 60 * 24 * days;
      const dailyUrl = `https://finnhub.io/api/v1/stock/candle?symbol=${encodeURIComponent(
        symbol
      )}&resolution=D&from=${fromDaily}&to=${now}&token=${token}`;

      const dr = await fetch(dailyUrl, { next: { revalidate: 60 } });
      const dj: any = await dr.json();

      if (dr.ok && dj?.s === "ok" && Array.isArray(dj.t) && dj.t.length > 0) {
        const points = dj.t.map((ts: number, i: number) => ({
          date: new Date(ts * 1000).toISOString().slice(0, 10),
          close: Number(dj.c[i]),
        }));
        return NextResponse.json({
          provider: "FINNHUB",
          symbol,
          points,
          granularity: "1d",
        });
      }
      // fall through to Stooq if Finnhub daily failed
    } catch {
      // fall through to Stooq on network/429
    }
  }

  // ---------- STOOQ (DAILY ONLY) ----------
  function stooqSymbol(sym: string) {
    const base = sym.replace(/\./g, "-");
    return `${base}.US`.toLowerCase();
  }

  const stooq = stooqSymbol(symbol);
  const stooqUrl = `https://stooq.com/q/d/l/?s=${encodeURIComponent(stooq)}&i=d`;
  const res = await fetch(stooqUrl, { next: { revalidate: 300 } });
  if (!res.ok) {
    return NextResponse.json({ error: `Stooq error ${res.status}` }, { status: 502 });
  }

  const csv = await res.text();
  const lines = csv.trim().split("\n");
  if (lines.length <= 1) {
    return NextResponse.json({ error: "No data" }, { status: 404 });
  }

  const rows = lines.slice(1).map((line) => {
    const [date, , , , close] = line.split(",");
    return { date, close: Number(close) };
  });

  const points = rows.sort((a, b) => a.date.localeCompare(b.date)).slice(-days);
  return NextResponse.json({ provider: "STOOQ", symbol, points, granularity: "1d" });
}