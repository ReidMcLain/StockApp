import { NextResponse } from "next/server";

/**
 * GET /api/quote?symbol=AAPL
 * Finnhub: { c: current, d: change, dp: change% }
 */
export async function GET(req: Request) {
  const token = process.env.FINNHUB_API_KEY;
  if (!token) {
    return NextResponse.json({ error: "Missing FINNHUB_API_KEY" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "AAPL").toUpperCase();

  const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${token}`;
  const res = await fetch(url, { next: { revalidate: 15 } });
  const json: any = await res.json();

  if (!res.ok || json?.error) {
    return NextResponse.json({ error: json?.error || `Upstream error ${res.status}` }, { status: 502 });
  }

  return NextResponse.json({
    symbol,
    price: num(json.c),
    change: num(json.d),
    changePct: num(json.dp), // e.g. 1.23 for +1.23%
  });
}

function num(v: any): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}