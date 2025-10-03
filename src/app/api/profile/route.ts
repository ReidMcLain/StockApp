import { NextResponse } from "next/server";

/**
 * GET /api/profile?symbol=AAPL
 * Finnhub company profile (includes "logo", "name", "weburl").
 * Cached for 24h. If Finnhub has no logo but has a website, we fall back to Clearbit.
 */
export async function GET(req: Request) {
  const token = process.env.FINNHUB_API_KEY;
  if (!token) {
    return NextResponse.json({ error: "Missing FINNHUB_API_KEY" }, { status: 500 });
  }

  const { searchParams } = new URL(req.url);
  const symbol = (searchParams.get("symbol") || "AAPL").toUpperCase();

  const url = `https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(
    symbol
  )}&token=${token}`;

  // Cache generously (24h)
  const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
  const j: any = await res.json();

  if (!res.ok || j?.error) {
    return NextResponse.json(
      { error: j?.error || `Upstream error ${res.status}` },
      { status: 502 }
    );
  }

  let logo: string | null =
    j.logo && typeof j.logo === "string" && j.logo.startsWith("http") ? j.logo : null;
  const weburl: string | null = j.weburl || null;

  // Fallback: Clearbit based on company website
  if (!logo && weburl) {
    try {
      const u = new URL(weburl);
      logo = `https://logo.clearbit.com/${u.hostname}`;
    } catch {
      // ignore parse error
    }
  }

  const data = {
    symbol,
    name: j.name || symbol,
    logo,
    weburl,
  };

  return NextResponse.json(data);
}