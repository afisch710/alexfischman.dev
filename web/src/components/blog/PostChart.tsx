import React, { useEffect, useRef, useState } from "react";

// A chart a post declares in a ```chart block of JSON. It draws in the site's chart frame (.af-chart) and colors,
// sized to its column so its text stays 12px on a phone, with a hover and keyboard readout and a table of its numbers.

type Tone = "p0" | "p1" | "p2" | "r1" | "r3";

interface Base {
  title: string;
  sub?: string;
  caption?: string;
  // What the chart says, for a screen reader.
  label: string;
  // The x positions' names: short (axis) and long (readout and table).
  x: string[];
  xLong?: string[];
  // Which x positions the axis names, on a wide column and on a phone.
  xTicks: number[];
  xTicksPhone?: number[];
  legend?: { tone: Tone; name: string }[];
  digits?: number;
  unit?: string;
}

interface Columns extends Base {
  type: "columns";
  values: number[];
  // [first index, tone] pairs: each position takes the tone of the last pair at or before it.
  phases: [number, Tone][];
  yTicks: number[];
  ref?: { value: number; label: string; short?: string };
  marks?: { at: number; label: string }[];
  labels?: number[];
  valueName: string;
}

interface Line extends Base {
  type: "line";
  values: number[];
  phases: [number, Tone][];
  yTicks: number[];
  log?: boolean;
  labels?: number[];
  valueName: string;
}

interface Area extends Base {
  type: "area";
  // Stacked from the baseline up, first series lowest.
  series: { name: string; tone: Tone; values: number[] }[];
  yTicks: number[];
  // The top of the plot, when the data runs past the last tick.
  yMax?: number;
}

interface Heat extends Base {
  type: "heatmap";
  rows: { name: string; values: number[]; end: string }[];
  endName: string;
  // A rule over the columns from `from` to the end values, named by `label`.
  band?: { from: number; label: string };
}

export type ChartSpec = Columns | Line | Area | Heat;

const TONE: Record<Tone, string> = {
  p0: "var(--predawn)",
  p1: "var(--dawn)",
  p2: "var(--accent)",
  r1: "var(--ramp-1)",
  r3: "var(--ramp-3)",
};

const PHONE = 480;

function toneAt(phases: [number, Tone][], i: number): Tone {
  let t = phases[0][1];
  for (const [at, tone] of phases) if (at <= i) t = tone;
  return t;
}

// Coordinates rounded to 1/100 px, so the server's and the browser's floating point draw the same markup.
const px = (v: number) => Math.round(v * 100) / 100;

function fmt(v: number, digits = 0): string {
  return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function compact(v: number): string {
  if (v >= 1e6) return `${fmt(v / 1e6, v % 1e6 ? 1 : 0)}M`;
  if (v >= 1e4) return `${fmt(v / 1e3)}K`;
  return fmt(v);
}

function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

interface Readout {
  left: number;
  top: number;
  head: string;
  rows: { tone?: Tone; value: string; name: string }[];
}

function Tip({ tip, width }: { tip: Readout | null; width: number }) {
  if (!tip) return null;
  const left = Math.max(0, Math.min(tip.left, width - 180));
  return (
    <div className="af-tip" style={{ left, top: tip.top }} aria-hidden="true">
      <span className="af-tip-head">{tip.head}</span>
      {tip.rows.map((r) => (
        <span key={r.name} className="af-tip-row">
          {r.tone && <i style={{ background: TONE[r.tone] }} />}
          <b>{r.value}</b> {r.name}
        </span>
      ))}
    </div>
  );
}

// The plot: an SVG sized to the column, a readout that follows the pointer or the arrow keys.
function Plot({ spec }: { spec: ChartSpec }) {
  const [ref, width] = useWidth(720);
  const [at, setAt] = useState<number | null>(null);
  const [row, setRow] = useState(0);
  const phone = width < PHONE;
  const digits = spec.digits ?? 0;
  const xLong = spec.xLong ?? spec.x;
  const n = spec.x.length;
  const ticks = phone && spec.xTicksPhone ? spec.xTicksPhone : spec.xTicks;

  if (spec.type === "heatmap") {
    const endW = 44;
    const left = 0;
    const gap = 2;
    const cell = px(Math.max(4, (width - left - endW - 8 - gap * (n - 1)) / n));
    const rowH = Math.max(14, Math.min(22, cell));
    const labelH = 22;
    const top = spec.band ? 28 : 8;
    const block = labelH + rowH;
    const height = top + spec.rows.length * block + 24;
    const max = Math.max(...spec.rows.flatMap((r) => r.values));
    const cx = (i: number) => px(left + i * (cell + gap));
    const pick = (e: React.PointerEvent<SVGSVGElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const i = Math.floor((x - left) / (cell + gap));
      const k = Math.floor((y - top) / block);
      if (i < 0 || i >= n || k < 0 || k >= spec.rows.length) return setAt(null);
      setAt(i);
      setRow(k);
    };
    const tip: Readout | null = at === null ? null : {
      left: cx(at) - 60,
      top: top + row * block + block + 6,
      head: `${spec.rows[row].name}, ${xLong[at]}`,
      rows: [{ value: `${fmt(spec.rows[row].values[at] * 100, 1)}%`, name: spec.unit ?? "" }],
    };
    return (
      <div ref={ref} className="af-chart-plot af-plot" tabIndex={0} role="img" aria-label={spec.label}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setAt((a) => Math.min(n - 1, (a ?? -1) + 1));
          else if (e.key === "ArrowLeft") setAt((a) => Math.max(0, (a ?? 1) - 1));
          else if (e.key === "ArrowDown") { setRow((r) => Math.min(spec.rows.length - 1, r + 1)); setAt((a) => a ?? 0); }
          else if (e.key === "ArrowUp") { setRow((r) => Math.max(0, r - 1)); setAt((a) => a ?? 0); }
          else return;
          e.preventDefault();
        }}
        onBlur={() => setAt(null)}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true"
          onPointerMove={pick} onPointerLeave={() => setAt(null)}>
          {spec.band && (
            <g>
              <line className="af-c-axis" x1={cx(spec.band.from)} x2={width} y1={top - 8} y2={top - 8} />
              <text className="af-c-tick" x={width} y={top - 14} textAnchor="end">{spec.band.label}</text>
            </g>
          )}
          {spec.rows.map((r, k) => {
            const y = top + k * block;
            return (
              <g key={r.name}>
                <text className="af-c-tick" x={left} y={y + 15}>{r.name}</text>
                {r.values.map((v, i) => (
                  <g key={i}>
                    <rect x={cx(i)} y={y + labelH} width={cell} height={rowH} rx={2} style={{ fill: "var(--raised)" }} />
                    <rect x={cx(i)} y={y + labelH} width={cell} height={rowH} rx={2}
                      style={{ fill: "var(--ramp-3)", fillOpacity: v / max }} />
                  </g>
                ))}
                <text className="af-c-val" x={width} y={y + labelH + rowH / 2 + 4} textAnchor="end">{r.end}</text>
              </g>
            );
          })}
          {at !== null && (
            <rect x={cx(at) - 1} y={top + row * block + labelH - 1} width={cell + 2} height={rowH + 2} rx={3}
              style={{ fill: "none", stroke: "var(--ink)", strokeWidth: 1.5 }} />
          )}
          {ticks.map((i) => (
            <text key={i} className="af-c-tick" x={cx(i)} y={height - 6}>{spec.x[i]}</text>
          ))}
        </svg>
        <Tip tip={tip} width={width} />
      </div>
    );
  }

  const padL = 44;
  const padR = spec.type === "area" ? (phone ? 64 : 96) : 40;
  const padT = 28;
  const padB = 26;
  const height = phone ? 240 : 300;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const yMin = spec.yTicks[0];
  const yMax = spec.type === "area" && spec.yMax ? spec.yMax : spec.yTicks[spec.yTicks.length - 1];
  const log = spec.type === "line" && !!spec.log;
  const sy = (v: number) => {
    const t = log ? (Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin)) : (v - yMin) / (yMax - yMin);
    return px(padT + plotH * (1 - Math.max(0, Math.min(1, t))));
  };
  const band = plotW / n;
  const sx = spec.type === "columns" ? (i: number) => px(padL + band * (i + 0.5)) : (i: number) => px(padL + (plotW * i) / (n - 1));
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const i = spec.type === "columns" ? Math.floor((x - padL) / band) : Math.round(((x - padL) / plotW) * (n - 1));
    setAt(i < 0 || i >= n ? null : i);
  };

  let tip: Readout | null = null;
  if (at !== null) {
    const rows = spec.type === "area"
      ? [...spec.series].reverse().map((s) => ({ tone: s.tone, value: compact(s.values[at]), name: s.name }))
      : [{ tone: toneAt(spec.phases, at), value: fmt(spec.values[at], digits), name: spec.valueName }];
    tip = { left: sx(at) - 60, top: padT - 4, head: xLong[at], rows };
    if (sx(at) > width / 2) tip.left = sx(at) - 190;
    else tip.left = sx(at) + 12;
  }

  const barW = px(Math.min(24, Math.max(3, band - 2)));
  const r = Math.min(4, barW / 2);

  return (
    <div ref={ref} className="af-chart-plot af-plot" tabIndex={0} role="img" aria-label={spec.label}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setAt((a) => Math.min(n - 1, (a ?? -1) + 1));
        else if (e.key === "ArrowLeft") setAt((a) => Math.max(0, (a ?? n) - 1));
        else return;
        e.preventDefault();
      }}
      onBlur={() => setAt(null)}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true"
        onPointerMove={pick} onPointerLeave={() => setAt(null)}>
        {spec.yTicks.map((t) => (
          <g key={t}>
            <line className={t === yMin && !log ? "af-c-axis" : "af-c-grid"} x1={padL} x2={width - padR} y1={sy(t)} y2={sy(t)} />
            <text className="af-c-tick" x={padL - 8} y={sy(t) + 4} textAnchor="end">{compact(t)}</text>
          </g>
        ))}
        {ticks.map((i, k) => (
          <text key={i} className="af-c-tick" x={sx(i)} y={height - 6}
            textAnchor={k === 0 && spec.type !== "columns" ? "start" : k === ticks.length - 1 && spec.type !== "columns" ? "end" : "middle"}>
            {spec.x[i]}
          </text>
        ))}

        {at !== null && spec.type !== "columns" && (
          <line className="af-c-axis" x1={sx(at)} x2={sx(at)} y1={padT} y2={padT + plotH} />
        )}

        {spec.type === "columns" && (
          <g>
            {spec.values.map((v, i) => {
              const x = sx(i) - barW / 2;
              const y = sy(v);
              const h = padT + plotH - y;
              const rr = Math.min(r, h);
              const d = h <= 0 ? "" : `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + barW - rr}Q${x + barW},${y} ${x + barW},${y + rr}V${y + h}Z`;
              return <path key={i} d={d} style={{ fill: TONE[toneAt(spec.phases, i)], opacity: at === null || at === i ? 1 : 0.55 }} />;
            })}
            {spec.ref && (
              <g>
                <line x1={padL} x2={width - padR} y1={sy(spec.ref.value)} y2={sy(spec.ref.value)} style={{ stroke: "var(--ink)", strokeWidth: 1 }} />
                <text className="af-c-val af-c-halo" x={padL + 4} y={sy(spec.ref.value) - 6}>{phone && spec.ref.short ? spec.ref.short : spec.ref.label}</text>
              </g>
            )}
            {(spec.marks ?? []).map((m) => (
              <g key={m.label}>
                <line className="af-c-axis" x1={sx(m.at) - band / 2} x2={sx(m.at) - band / 2} y1={padT - 6} y2={sy(spec.values[m.at]) - 4} />
                <text className="af-c-tick" x={sx(m.at) - band / 2 - 4} y={padT + 2} textAnchor="end">{m.label}</text>
              </g>
            ))}
            {(spec.labels ?? []).map((i) => (
              <text key={i} className="af-c-val" x={sx(i)} y={sy(spec.values[i]) - 6} textAnchor="middle">{fmt(spec.values[i], digits)}</text>
            ))}
          </g>
        )}

        {spec.type === "line" && (
          <g>
            {spec.phases.map(([from, tone], k) => {
              const to = k + 1 < spec.phases.length ? spec.phases[k + 1][0] : n - 1;
              const pts = spec.values.slice(Math.max(0, from - 1), to + 1).map((v, j) => `${sx(Math.max(0, from - 1) + j)},${sy(v)}`);
              return <polyline key={tone} points={pts.join(" ")}
                style={{ fill: "none", stroke: TONE[tone], strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" }} />;
            })}
            {spec.values.map((v, i) => (plotW / (n - 1) >= 24 || at === i || (spec.labels ?? []).includes(i)) && (
              <circle key={i} cx={sx(i)} cy={sy(v)} r={at === i ? 5 : 4}
                style={{ fill: TONE[toneAt(spec.phases, i)], stroke: "var(--page)", strokeWidth: 2 }} />
            ))}
            {(spec.labels ?? []).map((i) => (
              <text key={i} className="af-c-val" x={sx(i) + 8} y={sy(spec.values[i]) + 4}>{fmt(spec.values[i], digits)}</text>
            ))}
          </g>
        )}

        {spec.type === "area" && (() => {
          const tops = spec.series.map((_, s) => spec.x.map((__, i) => spec.series.slice(0, s + 1).reduce((a, t) => a + t.values[i], 0)));
          return (
            <g>
              {spec.series.map((s, k) => {
                const hi = tops[k].map((v, i) => `${sx(i)},${sy(v)}`);
                const lo = (k === 0 ? spec.x.map(() => yMin) : tops[k - 1]).map((v, i) => `${sx(i)},${sy(v)}`).reverse();
                return <polygon key={s.name} points={[...hi, ...lo].join(" ")} style={{ fill: TONE[s.tone] }} />;
              })}
              {spec.series.slice(0, -1).map((s, k) => (
                <polyline key={s.name} points={tops[k].map((v, i) => `${sx(i)},${sy(v)}`).join(" ")}
                  style={{ fill: "none", stroke: "var(--page)", strokeWidth: 2 }} />
              ))}
              {spec.series.map((s, k) => {
                const lo = k === 0 ? yMin : tops[k - 1][n - 1];
                const y = (sy(lo) + sy(tops[k][n - 1])) / 2;
                return (
                  <g key={s.name}>
                    <text className="af-c-val" x={width - padR + 8} y={y}>{compact(s.values[n - 1])}</text>
                    <text className="af-c-tick" x={width - padR + 8} y={y + 15}>{s.name}</text>
                  </g>
                );
              })}
            </g>
          );
        })()}
      </svg>
      <Tip tip={tip} width={width} />
    </div>
  );
}

function Table({ spec }: { spec: ChartSpec }) {
  const xLong = spec.xLong ?? spec.x;
  const digits = spec.digits ?? 0;
  let head: string[];
  let body: string[][];
  if (spec.type === "heatmap") {
    head = ["", ...spec.rows.map((r) => r.name)];
    body = spec.x.map((_, i) => [xLong[i], ...spec.rows.map((r) => `${fmt(r.values[i] * 100, 1)}%`)]);
    body.push([spec.endName, ...spec.rows.map((r) => r.end)]);
  } else if (spec.type === "area") {
    head = ["", ...spec.series.map((s) => s.name), "Total"];
    body = spec.x.map((_, i) => [xLong[i], ...spec.series.map((s) => fmt(s.values[i])), fmt(spec.series.reduce((a, s) => a + s.values[i], 0))]);
  } else {
    head = ["", spec.valueName];
    body = spec.x.map((_, i) => [xLong[i], fmt(spec.values[i], digits)]);
  }
  return (
    <details className="af-data">
      <summary>Show the numbers</summary>
      <div className="af-data-scroll">
        <table>
          <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>{body.map((row) => <tr key={row[0]}>{row.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

export default function PostChart({ source }: { source: string }) {
  let spec: ChartSpec;
  try {
    spec = JSON.parse(source);
  } catch {
    return <pre className="af-code">{source}</pre>;
  }
  return (
    <figure className="af-chart">
      <p className="af-chart-title">{spec.title}{spec.sub && <> <span>{spec.sub}</span></>}</p>
      {spec.legend && (
        <ul className="af-legend">
          {spec.legend.map((l) => <li key={l.name}><i style={{ background: TONE[l.tone] }} />{l.name}</li>)}
        </ul>
      )}
      <Plot spec={spec} />
      {spec.caption && <figcaption>{spec.caption}</figcaption>}
      <Table spec={spec} />
    </figure>
  );
}
