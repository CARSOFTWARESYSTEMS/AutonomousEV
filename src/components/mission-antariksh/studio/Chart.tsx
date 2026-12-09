"use client";
// A small, dependency-free line chart: labelled axes with units, a playhead, optional limit line,
// and a data table alternative for screen readers.
import { useId } from "react";
import type { Series } from "./sims";

const COLORS = ["#9cc7ff", "#ffa071", "#a5e86d", "#ffb454"];

function ticks(lo: number, hi: number, n = 4) {
  if (hi - lo < 1e-12) return [lo];
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

const fmt = (v: number) => (Math.abs(v) >= 1000 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : Math.abs(v) >= 1 ? v.toFixed(2) : v.toFixed(3));

export default function Chart({ series, xLabel = "Time (s)", playhead, height = 190 }: { series: Series; xLabel?: string; playhead?: number; height?: number }) {
  const id = useId();
  const W = 560;
  const H = height;
  const m = { l: 52, r: 12, t: 12, b: 34 };
  const pts = series.points;
  if (pts.length < 2) return null;
  const xs = pts.map((p) => p.t);
  const ys = pts.map((p) => p.v).concat(series.limit !== undefined ? [series.limit] : []);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  let y0 = Math.min(...ys);
  let y1 = Math.max(...ys);
  if (y1 - y0 < 1e-9) {
    y0 -= 1;
    y1 += 1;
  }
  const pad = (y1 - y0) * 0.08;
  y0 -= pad;
  y1 += pad;
  // Coordinates are rounded to 0.01 px: the server and the browser can differ in the last digit
  // of the same float, and an unrounded attribute then fails hydration.
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const sx = (x: number) => r2(m.l + ((x - x0) / (x1 - x0 || 1)) * (W - m.l - m.r));
  const sy = (y: number) => r2(H - m.b - ((y - y0) / (y1 - y0)) * (H - m.t - m.b));
  const step = Math.max(1, Math.floor(pts.length / 400));
  const d = pts.filter((_, i) => i % step === 0 || i === pts.length - 1).map((p, i) => `${i ? "L" : "M"}${sx(p.t).toFixed(1)},${sy(p.v).toFixed(1)}`).join("");
  const color = COLORS[0];
  return (
    <figure style={{ margin: 0 }}>
      <figcaption style={{ fontSize: 12.5, color: "#c3cddb", margin: "0 0 4px" }}>
        {series.name} {series.unit && <span style={{ color: "#93a1b5" }}>({series.unit})</span>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-labelledby={`${id}-t`} style={{ display: "block" }}>
        <title id={`${id}-t`}>{`${series.name} against ${xLabel}`}</title>
        {ticks(y0, y1).map((v) => (
          <g key={`y${v}`}>
            <line x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} stroke="rgba(148,163,184,0.14)" />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" fontSize="10.5" fill="#93a1b5" fontFamily="ui-monospace, monospace">
              {fmt(v)}
            </text>
          </g>
        ))}
        {ticks(x0, x1, 5).map((v) => (
          <text key={`x${v}`} x={sx(v)} y={H - m.b + 15} textAnchor="middle" fontSize="10.5" fill="#93a1b5" fontFamily="ui-monospace, monospace">
            {fmt(v)}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="#93a1b5">
          {xLabel}
        </text>
        {series.limit !== undefined && <line x1={m.l} x2={W - m.r} y1={sy(series.limit)} y2={sy(series.limit)} stroke="#ffb454" strokeDasharray="5 4" strokeWidth={1.2} />}
        <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
        {playhead !== undefined && playhead >= x0 && playhead <= x1 && <line x1={sx(playhead)} x2={sx(playhead)} y1={m.t} y2={H - m.b} stroke="rgba(248,250,252,0.55)" strokeWidth={1} />}
      </svg>
    </figure>
  );
}
