// Server Component (no "use client")
import StockDetailClient from "@/components/StockDetailClient";

type Params = { symbol: string };

export default async function Page({
  params,
}: {
  params: Promise<Params> | Params;
}) {
  // In Next 15, params may be a Promise—unwrap safely
  const p =
    (params as any)?.then
      ? await (params as Promise<Params>)
      : (params as Params);

  const symbol = decodeURIComponent(p.symbol).toUpperCase();

  // Key forces the client component to remount when symbol changes
  return <StockDetailClient key={symbol} symbol={symbol} />;
}