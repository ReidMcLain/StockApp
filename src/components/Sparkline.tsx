"use client";
type Pt = { date: string; close: number };

export default function Sparkline({
  points,
  width = 320,
  height = 80,
  strokeWidth = 2,
}: {
  points: Pt[];
  width?: number;
  height?: number;
  strokeWidth?: number;
}) {
  if (!points?.length) return null;

  const ys = points.map(p => p.close);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanY = maxY - minY || 1;

  const stepX = width / Math.max(points.length - 1, 1);
  const toX = (i: number) => i * stepX;
  const toY = (v: number) => height - ((v - minY) / spanY) * height;

  const d = points
    .map((p, i) => `${i ? "L" : "M"} ${toX(i).toFixed(2)} ${toY(p.close).toFixed(2)}`)
    .join(" ");

  const up = points[points.length - 1].close >= points[0].close;
  const color = up ? "#22c55e" : "#ef4444"; // green/red

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-label="sparkline">
      <path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} />
      <path d={`${d} L ${width} ${height} L 0 ${height} Z`} fill={color} opacity="0.08" />
    </svg>
  );
}