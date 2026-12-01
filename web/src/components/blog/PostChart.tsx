import React, { useContext, useEffect, useRef, useState } from "react";
import { reducedMotion, revealClass, useReveal, type RevealPhase } from "@/lib/reveal";
import { StoryContext } from "./Story";

// A chart or diagram a post declares in a ```chart block of JSON. It draws in the site's chart frame (.af-chart) and
// colors, sized to its column so its text stays legible on a phone, with a hover and keyboard readout and a table of its
// numbers. It plays a short entrance once it scrolls into view; the markup it renders is always the final state.

type Tone = "p0" | "p1" | "p2" | "r1" | "r3" | "ink";

interface Base {
  title: string;
  sub?: string;
  caption?: string;
  // What the figure says, for a screen reader.
  label: string;
  // Breaks out of the text column on a wide screen.
  wide?: boolean;
  legend?: { tone: Tone; name: string; line?: boolean }[];
}

interface Plotted extends Base {
  // The x positions' names: short (axis) and long (readout and table).
  x: string[];
  xLong?: string[];
  // Which x positions the axis names, on a wide column and on a phone.
  xTicks: number[];
  xTicksPhone?: number[];
  digits?: number;
  unit?: string;
}

interface Columns extends Plotted {
  type: "columns";
  values: number[];
  // [first index, tone] pairs: each position takes the tone of the last pair at or before it.
  phases: [number, Tone][];
  yTicks: number[];
  ref?: { value: number; label: string; short?: string };
  // Numbered markers on the left edge of a column, tied to numbered text in the post.
  steps?: { at: number; n: number; name: string }[];
  labels?: number[];
  valueName: string;
}

interface Line extends Plotted {
  type: "line";
  values: number[];
  phases: [number, Tone][];
  yTicks: number[];
  log?: boolean;
  labels?: number[];
  valueName: string;
}

interface Pair extends Plotted {
  type: "pair";
  // Two lines on one axis, the area between them shaded.
  series: [{ name: string; tone: Tone; values: number[] }, { name: string; tone: Tone; values: number[] }];
  yTicks: number[];
}

interface Area extends Plotted {
  type: "area";
  // Stacked from the baseline up, first series lowest.
  series: { name: string; tone: Tone; values: number[] }[];
  yTicks: number[];
  // The top of the plot, when the data runs past the last tick.
  yMax?: number;
}

interface Heat extends Plotted {
  type: "heatmap";
  rows: { name: string; values: number[]; end: string }[];
  endName: string;
  // A rule over the columns from `from` to the end values, named by `label`.
  band?: { from: number; label: string };
}

interface Flow extends Base {
  type: "pipeline";
  steps: { name: string; role: string; gate?: boolean }[];
  // A path back from one step to an earlier one, drawn under them.
  back?: { from: number; to: number; label: string };
}

export type ChartSpec = Columns | Line | Pair | Area | Heat | Flow;

const TONE: Record<Tone, string> = {
  p0: "var(--predawn)",
  p1: "var(--dawn)",
  p2: "var(--accent)",
  r1: "var(--ramp-1)",
  r3: "var(--ramp-3)",
  ink: "var(--ink)",
};

const PHONE = 480;

// Coordinates rounded to 1/100 px, so the server's and the browser's floating point draw the same markup.
const px = (v: number) => Math.round(v * 100) / 100;

// A per-element CSS variable for the entrance's stagger.
const delay = (ms: number) => ({ "--d": `${Math.round(ms)}ms` }) as React.CSSProperties;

function toneAt(phases: [number, Tone][], i: number): Tone {
  let t = phases[0][1];
  for (const [at, tone] of phases) if (at <= i) t = tone;
  return t;
}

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

// .af-tip's max-width in af.css: the readout is clamped by its widest, so it never runs past the plot
const TIP_MAX = 200;

function Tip({ tip, width }: { tip: Readout | null; width: number }) {
  if (!tip) return null;
  const left = Math.max(0, Math.min(tip.left, width - TIP_MAX));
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

function linePath(pts: [number, number][]): string {
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");
}

function HeatPlot({ spec }: { spec: Heat }) {
  const [ref, width] = useWidth(720);
  const [at, setAt] = useState<number | null>(null);
  const [row, setRow] = useState(0);
  const phone = width < PHONE;
  const n = spec.x.length;
  const xLong = spec.xLong ?? spec.x;
  const ticks = phone && spec.xTicksPhone ? spec.xTicksPhone : spec.xTicks;
  const endW = 48;
  const gap = 2;
  const cell = px(Math.max(4, (width - endW - 8 - gap * (n - 1)) / n));
  const rowH = Math.max(18, Math.min(28, cell));
  const labelH = 26;
  const top = spec.band ? 30 : 8;
  const block = labelH + rowH + 6;
  const height = top + spec.rows.length * block + 22;
  const max = Math.max(...spec.rows.flatMap((r) => r.values)) || 1;
  const cx = (i: number) => px(i * (cell + gap));
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left) / (cell + gap));
    const k = Math.floor((e.clientY - r.top - top) / block);
    if (i < 0 || i >= n || k < 0 || k >= spec.rows.length) return setAt(null);
    setAt(i);
    setRow(k);
  };
  const tip: Readout | null = at === null ? null : {
    left: cx(at) - 60,
    top: top + row * block + block,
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
            <line className="af-c-axis" x1={cx(spec.band.from)} x2={width} y1={top - 10} y2={top - 10} />
            <text className="af-c-tick" x={width} y={top - 16} textAnchor="end">{spec.band.label}</text>
          </g>
        )}
        {spec.rows.map((r, k) => {
          const y = top + k * block;
          return (
            <g key={r.name}>
              <text className="af-c-row" x={0} y={y + 18}>{r.name}</text>
              {r.values.map((v, i) => (
                <g key={i}>
                  <rect x={cx(i)} y={y + labelH} width={cell} height={rowH} rx={3} className="af-c-cell" />
                  <rect x={cx(i)} y={y + labelH} width={cell} height={rowH} rx={3} className="af-c-heat af-a-fade"
                    style={{ fillOpacity: px(0.08 + 0.92 * (v / max) ** 0.8), ...delay(k * 140 + i * 12) }} />
                </g>
              ))}
              <text className="af-c-end af-a-pop" style={delay(k * 140 + 420)} x={width} y={y + labelH + rowH / 2 + 5} textAnchor="end">{r.end}</text>
            </g>
          );
        })}
        {at !== null && (
          <rect x={cx(at) - 1} y={top + row * block + labelH - 1} width={cell + 2} height={rowH + 2} rx={4}
            style={{ fill: "none", stroke: "var(--ink)", strokeWidth: 1.5 }} />
        )}
        {ticks.map((i) => (
          <text key={i} className="af-c-tick" x={cx(i)} y={height - 4}>{spec.x[i]}</text>
        ))}
      </svg>
      <Tip tip={tip} width={width} />
    </div>
  );
}

function XYPlot({ spec }: { spec: Columns | Line | Pair | Area }) {
  const [ref, width] = useWidth(720);
  // inside a story (Story.tsx) the chart is shorter, so it and the step being read fit on one screen
  const story = useContext(StoryContext);
  const [at, setAt] = useState<number | null>(null);
  const phone = width < PHONE;
  const digits = spec.digits ?? 0;
  const xLong = spec.xLong ?? spec.x;
  const n = spec.x.length;
  const ticks = phone && spec.xTicksPhone ? spec.xTicksPhone : spec.xTicks;

  const padL = 44;
  const padR = spec.type === "area" || spec.type === "pair" ? (phone ? 72 : 104) : 40;
  const padT = spec.type === "columns" && spec.steps ? 40 : 28;
  const padB = 26;
  const height = story ? (phone ? 190 : 330) : phone ? 250 : spec.wide ? 360 : 300;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const base = padT + plotH;
  const yMin = spec.yTicks[0];
  const yMax = spec.type === "area" && spec.yMax ? spec.yMax : spec.yTicks[spec.yTicks.length - 1];
  const log = spec.type === "line" && !!spec.log;
  const sy = (v: number) => {
    const t = log ? (Math.log10(v) - Math.log10(yMin)) / (Math.log10(yMax) - Math.log10(yMin)) : (v - yMin) / (yMax - yMin);
    return px(padT + plotH * (1 - Math.max(0, Math.min(1, t))));
  };
  const band = plotW / n;
  const sx = spec.type === "columns" ? (i: number) => px(padL + band * (i + 0.5)) : (i: number) => px(n > 1 ? padL + (plotW * i) / (n - 1) : padL + plotW / 2);
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const i = spec.type === "columns" ? Math.floor((x - padL) / band) : Math.round(((x - padL) / plotW) * (n - 1));
    setAt(i < 0 || i >= n ? null : i);
  };
  // the entrance's pace: a position's delay grows left to right across about 600 ms
  const lag = (i: number) => (i / Math.max(1, n - 1)) * 600;

  let tip: Readout | null = null;
  if (at !== null) {
    const rows = spec.type === "area" || spec.type === "pair"
      ? [...spec.series].reverse().map((s) => ({ tone: s.tone, value: spec.type === "area" ? compact(s.values[at]) : fmt(s.values[at], digits), name: s.name }))
      : [{ tone: toneAt(spec.phases, at), value: fmt(spec.values[at], digits), name: spec.valueName }];
    tip = { left: sx(at) > width / 2 ? sx(at) - 200 : sx(at) + 12, top: padT - 4, head: xLong[at], rows };
  }

  // a story's active step: its columns run from its marker to the column before the next step's
  let shown: ((i: number) => boolean) | null = null;
  if (story?.active != null && spec.type === "columns" && spec.steps) {
    const k = spec.steps.findIndex((t) => t.n === story.active);
    if (k >= 0) {
      const from = spec.steps[k].at;
      const to = k + 1 < spec.steps.length ? spec.steps[k + 1].at - 1 : n - 1;
      shown = (i) => i >= from && i <= to;
    }
  }
  const barW = px(Math.min(spec.wide ? 32 : 24, Math.max(3, band - 2)));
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
            textAnchor={spec.type === "columns" ? "middle" : k === 0 ? "start" : k === ticks.length - 1 ? "end" : "middle"}>
            {spec.x[i]}
          </text>
        ))}

        {at !== null && spec.type !== "columns" && (
          <line className="af-c-axis" x1={sx(at)} x2={sx(at)} y1={padT} y2={base} />
        )}

        {spec.type === "columns" && (
          <g>
            {spec.values.map((v, i) => {
              const x = px(sx(i) - barW / 2);
              const y = sy(v);
              const h = px(base - y);
              const rr = Math.min(r, h);
              const d = h <= 0 ? "" : `M${x},${base}V${px(y + rr)}Q${x},${y} ${px(x + rr)},${y}H${px(x + barW - rr)}Q${px(x + barW)},${y} ${px(x + barW)},${px(y + rr)}V${base}Z`;
              return <path key={i} d={d} className={`af-a-grow af-c-bar${shown && !shown(i) ? " af-c-dim" : ""}`}
                style={{ fill: TONE[toneAt(spec.phases, i)], opacity: at === null ? undefined : at === i ? 1 : 0.55, ...delay(lag(i)) }} />;
            })}
            {spec.ref && (
              <g className="af-a-pop" style={delay(700)}>
                <line x1={padL} x2={width - padR} y1={sy(spec.ref.value)} y2={sy(spec.ref.value)} style={{ stroke: "var(--ink)", strokeWidth: 1 }} />
                <text className="af-c-val af-c-halo" x={padL + 4} y={sy(spec.ref.value) - 6}>{phone && spec.ref.short ? spec.ref.short : spec.ref.label}</text>
              </g>
            )}
            {(spec.steps ?? []).map((s, k) => {
              const x = px(sx(s.at) - band / 2);
              const cy = padT - 22;
              const on = story?.active === s.n;
              return (
                <g key={s.n} className={`af-a-pop${on ? " af-c-mark--on" : ""}`} style={delay(800 + k * 160)}>
                  <line className="af-c-axis" x1={x} x2={x} y1={cy + 10} y2={sy(spec.values[s.at]) - 4} />
                  {on && story.arrival > 0 && <circle key={story.arrival} cx={x} cy={cy} r={10} className="af-c-pulse" />}
                  <circle cx={x} cy={cy} r={10} className="af-c-step" />
                  <text className="af-c-stepn" x={x} y={cy + 4} textAnchor="middle">{s.n}</text>
                  {story && <circle cx={x} cy={cy} r={20} className="af-c-hit" onClick={() => story.setActive(s.n)} />}
                </g>
              );
            })}
            {(spec.labels ?? []).map((i) => (
              <text key={i} className="af-c-val af-a-pop" style={delay(760)} x={sx(i)} y={sy(spec.values[i]) - 6} textAnchor="middle">{fmt(spec.values[i], digits)}</text>
            ))}
          </g>
        )}

        {spec.type === "line" && (
          <g>
            {spec.phases.map(([from, tone], k) => {
              const to = k + 1 < spec.phases.length ? spec.phases[k + 1][0] : n - 1;
              const lo = Math.max(0, from - 1);
              const pts = spec.values.slice(lo, to + 1).map((v, j) => [sx(lo + j), sy(v)] as [number, number]);
              return <path key={k} d={linePath(pts)} pathLength={1} className="af-a-draw"
                style={{ fill: "none", stroke: TONE[tone], strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round",
                  ...delay(lag(lo)), ["--t" as string]: `${Math.max(120, lag(to) - lag(lo))}ms` }} />;
            })}
            {spec.values.map((v, i) => (plotW / Math.max(1, n - 1) >= 24 || at === i || (spec.labels ?? []).includes(i)) && (
              <circle key={i} cx={sx(i)} cy={sy(v)} r={at === i ? 5 : 4} className="af-a-pop"
                style={{ fill: TONE[toneAt(spec.phases, i)], stroke: "var(--page)", strokeWidth: 2, ...delay(lag(i) + 120) }} />
            ))}
            {(spec.labels ?? []).map((i) => (
              <text key={i} className="af-c-val af-a-pop" style={delay(lag(i) + 200)} x={sx(i) + 8} y={sy(spec.values[i]) + 4}>{fmt(spec.values[i], digits)}</text>
            ))}
          </g>
        )}

        {spec.type === "pair" && (() => {
          const [a, b] = spec.series;
          const pa = a.values.map((v, i) => [sx(i), sy(v)] as [number, number]);
          const pb = b.values.map((v, i) => [sx(i), sy(v)] as [number, number]);
          const ends = [a, b].map((s) => sy(s.values[n - 1]));
          const apart = Math.abs(ends[0] - ends[1]) < 34 ? (34 - Math.abs(ends[0] - ends[1])) / 2 : 0;
          return (
            <g>
              <polygon points={[...pa, ...[...pb].reverse()].map((p) => p.join(",")).join(" ")} className="af-c-gap af-a-fade" style={delay(500)} />
              {[a, b].map((s, k) => (
                <path key={s.name} d={linePath(k ? pb : pa)} pathLength={1} className="af-a-draw"
                  style={{ fill: "none", stroke: TONE[s.tone], strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round", ...delay(k * 120), ["--t" as string]: "800ms" }} />
              ))}
              {[a, b].map((s, k) => {
                const above = ends[k] < ends[1 - k] || (ends[k] === ends[1 - k] && k === 0);
                const y = ends[k] + (above ? -apart : apart);
                return (
                  <g key={s.name} className="af-a-pop" style={delay(900)}>
                    <circle cx={sx(n - 1)} cy={ends[k]} r={4} style={{ fill: TONE[s.tone], stroke: "var(--page)", strokeWidth: 2 }} />
                    <text className="af-c-val" x={width - padR + 10} y={y}>{fmt(s.values[n - 1], digits)}</text>
                    <text className="af-c-tick" x={width - padR + 10} y={y + 15}>{s.name}</text>
                  </g>
                );
              })}
            </g>
          );
        })()}

        {spec.type === "area" && (() => {
          const tops = spec.series.map((_, s) => spec.x.map((__, i) => spec.series.slice(0, s + 1).reduce((acc, t) => acc + t.values[i], 0)));
          return (
            <g>
              <g className="af-a-rise">
                {spec.series.map((s, k) => {
                  const hi = tops[k].map((v, i) => `${sx(i)},${sy(v)}`);
                  const lo = (k === 0 ? spec.x.map(() => yMin) : tops[k - 1]).map((v, i) => `${sx(i)},${sy(v)}`).reverse();
                  return <polygon key={s.name} points={[...hi, ...lo].join(" ")} style={{ fill: TONE[s.tone] }} />;
                })}
                {spec.series.slice(0, -1).map((s, k) => (
                  <polyline key={s.name} points={tops[k].map((v, i) => `${sx(i)},${sy(v)}`).join(" ")}
                    style={{ fill: "none", stroke: "var(--page)", strokeWidth: 2 }} />
                ))}
              </g>
              {spec.series.map((s, k) => {
                const lo = k === 0 ? yMin : tops[k - 1][n - 1];
                const y = (sy(lo) + sy(tops[k][n - 1])) / 2;
                return (
                  <g key={s.name} className="af-a-pop" style={delay(800)}>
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

// The pipeline: a row of steps on a wide column, a column of them on a phone. A token walks the steps while the diagram
// is on screen, waits at the human gate, and now and then goes back from the approval to the plan.
function FlowPlot({ spec, phase }: { spec: Flow; phase: RevealPhase }) {
  const list = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(-1);
  const [back, setBack] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number; jump: boolean } | null>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === "undefined") return;
    let timer = 0;
    let running = false;
    let loop = 0;
    let i = -1;
    let backDone = false;
    const gate = spec.steps.findIndex((s) => s.gate);
    const next = () => {
      if (!running) return;
      let wait = 900;
      let jump = false;
      if (i === spec.back?.from && loop % 3 === 0 && !backDone) {
        i = spec.back.to;
        backDone = true;
        setBack(true);
        wait = 1100;
      } else if (i >= spec.steps.length - 1) {
        i = 0;
        jump = true;
        loop += 1;
        backDone = false;
        wait = 1000;
      } else {
        i += 1;
        setBack(false);
        if (i === gate) wait = 2200;
        if (i === spec.steps.length - 1) wait = 1500;
      }
      place(i, jump);
      timer = window.setTimeout(next, wait);
    };
    const place = (k: number, jump: boolean) => {
      const item = el.children[k] as HTMLElement | undefined;
      if (!item) return;
      const vertical = getComputedStyle(el).gridAutoFlow.startsWith("row");
      setAt(k);
      setPos(vertical
        ? { x: item.offsetLeft, y: item.offsetTop + item.offsetHeight / 2, jump }
        : { x: item.offsetLeft + item.offsetWidth / 2, y: item.offsetTop, jump });
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) {
        running = true;
        timer = window.setTimeout(next, 500);
      } else if (!e.isIntersecting && running) {
        running = false;
        window.clearTimeout(timer);
      }
    }, { threshold: 0.4 });
    io.observe(el);
    const onResize = () => { if (i >= 0) place(i, true); };
    window.addEventListener("resize", onResize);
    return () => {
      running = false;
      window.clearTimeout(timer);
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [spec]);

  return (
    <div className="af-chart-plot af-flow-wrap" role="img" aria-label={spec.label}>
      <ol ref={list} className="af-flow" aria-hidden="true">
        {spec.steps.map((s, i) => (
          <li key={s.name} className={`af-flow-step af-a-pop${s.gate ? " af-flow-gate" : ""}${at === i ? " af-flow-on" : ""}${at === i && s.gate ? " af-flow-wait" : ""}`}
            style={delay(i * 70)}>
            <span className="af-flow-name">{s.name}</span>
            <span className="af-flow-role">{s.role}</span>
          </li>
        ))}
        {spec.back && (
          <li className={`af-flow-back af-a-pop${back ? " af-flow-back--on" : ""}`} style={{ ...delay(spec.steps.length * 70), ["--from" as string]: spec.back.to + 1, ["--to" as string]: spec.back.from + 2, ["--n" as string]: spec.back.from - spec.back.to + 1 }}>
            <span>{spec.back.label}</span>
          </li>
        )}
      </ol>
      {pos && phase !== "armed" && (
        <span className={`af-flow-token${pos.jump ? " af-flow-token--jump" : ""}`} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }} aria-hidden="true" />
      )}
    </div>
  );
}

function Table({ spec }: { spec: Exclude<ChartSpec, Flow> }) {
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
  } else if (spec.type === "pair") {
    head = ["", ...spec.series.map((s) => s.name), "Difference"];
    body = spec.x.map((_, i) => [xLong[i], ...spec.series.map((s) => fmt(s.values[i], digits)), fmt(spec.series[0].values[i] - spec.series[1].values[i], digits)]);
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

function Figure({ spec }: { spec: ChartSpec }) {
  const [ref, phase] = useReveal<HTMLElement>(0.3);
  return (
    <figure ref={ref} className={`af-chart${spec.wide ? " af-chart--wide" : ""}${revealClass(phase)}`}>
      <p className="af-chart-title">{spec.title}{spec.sub && <> <span>{spec.sub}</span></>}</p>
      {spec.legend && (
        <ul className="af-legend">
          {spec.legend.map((l) => <li key={l.name}><i className={l.line ? "af-legend-line" : undefined} style={{ background: TONE[l.tone] }} />{l.name}</li>)}
        </ul>
      )}
      {spec.type === "pipeline" ? <FlowPlot spec={spec} phase={phase} />
        : spec.type === "heatmap" ? <HeatPlot spec={spec} />
        : <XYPlot spec={spec} />}
      {spec.caption && <figcaption>{spec.caption}</figcaption>}
      {spec.type !== "pipeline" && <Table spec={spec} />}
    </figure>
  );
}

export default function PostChart({ source }: { source: string }) {
  let spec: ChartSpec;
  try {
    spec = JSON.parse(source);
  } catch {
    return <pre className="af-code">{source}</pre>;
  }
  return <Figure spec={spec} />;
}
