import React, { useEffect, useId, useRef, useState } from "react";
import githubProfileData from "@/data/github-profile.json";
import { Section } from "@/components/af/Entry";
import { CountUp } from "@/components/af/Stats";
import { reducedMotion } from "@/lib/reveal";
import { site } from "@/lib/site";
import { WEEKDAYS, longDate, monthName, readCalendar, shortDate, yearOf, type Day } from "./calendar";
import { DotField } from "./dotField";

// Home's GitHub section: the year's total, a line on how the days add up, and a calendar of every day (a week per
// column, Sunday at the top) as a dot sized by its count and shaded by which quarter of the active days it falls in.
// Hover, tap or arrow keys give a day's count in the readout line above the dots; hovering a month's name gives its total
// and picks out its days. The grid is the markup a reader without JavaScript (or printing) sees, dots and all, and stays
// the layer for semantics and pointer and keyboard input; with JavaScript its dots start in a cloud (af.css) and a canvas
// (dotField.ts) takes them over there, once it has drawn, and gathers them. On a narrow column it shows the last 26 weeks.

const cal = readCalendar(githubProfileData.contributionCalendar);
const last = cal.days[cal.days.length - 1];
// the weeks a narrow column shows, and the first week it shows
const PHONE_WEEKS = 26;
const phoneFrom = Math.max(0, cal.weeks - PHONE_WEEKS);
const phoneFirst = cal.days.find((d) => d.week >= phoneFrom) ?? cal.days[0];

const n = (v: number) => v.toLocaleString("en-US");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const counted = (v: number) => (v === 0 ? "No contributions" : plural(v, "contribution", "contributions"));

function range(from: string, to: string, long = false): string {
  const fmt = long ? longDate : (d: string, y?: number) => shortDate(d, y).slice(5);
  return yearOf(from) === yearOf(to) ? `${fmt(from)} to ${fmt(to)}, ${yearOf(to)}` : `${fmt(from, -1)} to ${fmt(to, -1)}`;
}

// a month is named over the first week whose Sunday falls in it, when the next name is at least 3 weeks on
const labels = (() => {
  const starts: { key: string; week: number }[] = [];
  for (const d of cal.days) {
    if (d.dow !== 0 && d.i !== 0) continue;
    if (starts[starts.length - 1]?.key !== d.month) starts.push({ key: d.month, week: d.week });
  }
  return starts.filter((s, k) => (starts[k + 1]?.week ?? cal.weeks) - s.week >= 3);
})();

const LEVELS = [
  { name: "None" },
  { name: `1–${n(cal.cuts[0])}` },
  { name: `${n(cal.cuts[0] + 1)}–${n(cal.cuts[1])}` },
  { name: `${n(cal.cuts[1] + 1)}–${n(cal.cuts[2])}` },
  { name: `${n(cal.cuts[2] + 1)}–${n(cal.max)}` },
];

export default function GithubCalendar() {
  const id = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const field = useRef<DotField | null>(null);
  const [live, setLive] = useState(false);
  // the canvas can't run here, so the page's dots leave their cloud and stay
  const [rest, setRest] = useState(false);
  const [focused, setFocused] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const cellId = (i: number) => `${id}d${i}`;

  // the dot field (dotField.ts): a canvas over the grid once JavaScript runs, unless the reader prefers reduced motion,
  // in which case the grid's own dots never leave their places (af.css)
  useEffect(() => {
    const canvas = canvasRef.current;
    const grid = gridRef.current;
    if (!canvas || !grid || reducedMotion()) return;
    if (typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined" || !canvas.getContext("2d")) {
      setRest(true);
      return;
    }
    const f = new DotField(canvas, grid, cal.days.map((d) => ({ i: d.i, level: d.level, size: d.size, week: d.week, month: d.month, cloudX: d.cloudX, cloudY: d.cloudY, lag: d.lag })), {
      weeks: cal.weeks,
      today: last.i,
      onLive: () => setLive(true),
    });
    field.current = f;
    return () => {
      f.destroy();
      field.current = null;
    };
  }, []);
  useEffect(() => field.current?.setActive(at), [at]);
  useEffect(() => field.current?.setMonth(month), [month]);

  // a tap (or click) outside the field puts the readout back to its idle line
  useEffect(() => {
    if (at === null) return;
    const away = (e: PointerEvent) => {
      if (!gridRef.current?.contains(e.target as Node)) setAt(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [at]);

  // the first day the arrow keys can reach: on a narrow column, the first day it shows
  const first = () => {
    const el = document.getElementById(cellId(0));
    return el && el.getClientRects().length === 0 ? phoneFirst.i : 0;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const lo = first();
    const hi = cal.days.length - 1;
    const step: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 7, ArrowLeft: -7 };
    if (e.key in step) setAt((a) => (a === null ? hi : a + step[e.key] < lo || a + step[e.key] > hi ? a : a + step[e.key]));
    else if (e.key === "Home") setAt(lo);
    else if (e.key === "End") setAt(hi);
    else if (e.key === "Escape") setAt(null);
    else return;
    setMonth(null);
    e.preventDefault();
  };

  const onOver = (e: React.PointerEvent) => {
    const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
    if (i === undefined) return;
    setAt(Number(i));
  };

  const day: Day | null = at === null ? null : cal.days[at];
  const m = month ? cal.months.find((x) => x.key === month) : null;

  const rows = WEEKDAYS.map((name, dow) => {
    const cells: React.ReactNode[] = [];
    for (let w = 0; w < cal.weeks; w++) {
      const i = w * 7 + dow - cal.days[0].dow;
      const d = cal.days[i];
      const old = w < phoneFrom ? " af-gh-old" : "";
      if (!d) {
        cells.push(<span key={w} className={`af-gh-d af-gh-pad${old}`} aria-hidden="true" />);
        continue;
      }
      cells.push(
        <span
          key={w}
          id={cellId(i)}
          role="gridcell"
          aria-label={`${longDate(d.date, -1)}: ${counted(d.count).toLowerCase()}`}
          data-i={i}
          className={`af-gh-d af-gh-l${d.level}${old}${at === i ? " af-gh-on" : ""}${month && d.month !== month ? " af-c-dim" : ""}`}
          style={{ "--s": d.size, "--cx": `${d.cloudX}px`, "--cy": `${d.cloudY}px` } as React.CSSProperties}
        />,
      );
    }
    return (
      <div key={name} role="row" className="af-gh-row">
        <span role="rowheader" className="af-gh-dow" aria-label={name}>
          <span aria-hidden="true">{dow % 2 ? name.slice(0, 3) : ""}</span>
        </span>
        {cells}
      </div>
    );
  });

  return (
    <Section label="GitHub" id="github-activity">
      <p className="af-gh-total">
        <CountUp value={n(cal.total)} delay={0} /> contributions in the last year
      </p>
      <p className="af-lead">
        Active on {n(cal.active)} of the last 365 days, including {plural(cal.weekends, "weekend day", "weekend days")}.
      </p>
      <figure className="af-chart af-gh"
        style={{ "--weeks": cal.weeks, "--weeks-phone": cal.weeks - phoneFrom, "--from-phone": phoneFrom } as React.CSSProperties}>
        <p className="af-chart-title">
          Contributions per day{" "}
          <span className="af-gh-year">{range(cal.days[0].date, last.date)}</span>
          <span className="af-gh-half">{range(phoneFirst.date, last.date)}</span>
        </p>
        {/* The readout. Keyboard moves are announced by the grid itself (aria-activedescendant names the day), so while the
            grid has focus the line is not live, to say it once; a hover, a tap or a month name is announced from here. */}
        <p className="af-gh-read" aria-live={focused ? "off" : "polite"} aria-atomic="true">
          {m ? (
            <span key={m.key} className="af-gh-read-in"><b>{monthName(m.key, true)}</b> · {counted(m.total).toLowerCase()}</span>
          ) : day ? (
            <span key={day.i} className="af-gh-read-in">
              <i className={`af-gh-l${day.level}`} aria-hidden="true" /><b>{shortDate(day.date, -1)}</b> · {counted(day.count).toLowerCase()}
            </span>
          ) : (
            <span className="af-gh-idle" aria-hidden="true">Hover or tap a day to see its count.</span>
          )}
        </p>
        <div className={`af-gh-plot${live ? " af-gh-live" : ""}${rest ? " af-gh-rest" : ""}`}>
          <div className="af-gh-months" aria-hidden="true">
            {labels.map((l) => (
              <span
                key={l.key}
                className={l.week < phoneFrom ? "af-gh-old" : undefined}
                style={{ "--c": l.week + 2, "--cp": l.week - phoneFrom + 2 } as React.CSSProperties}
                onPointerEnter={() => setMonth(l.key)}
                onPointerLeave={() => setMonth(null)}
              >
                {monthName(l.key).slice(0, 3)}
              </span>
            ))}
          </div>
          <div className="af-gh-field">
            <canvas ref={canvasRef} className="af-gh-canvas" aria-hidden="true" />
            <div
              ref={gridRef}
              className="af-gh-grid"
              role="grid"
              tabIndex={0}
              aria-label={`Contributions per day, ${range(cal.days[0].date, last.date, true)}. Arrow keys move between days.`}
              aria-activedescendant={at === null ? undefined : cellId(at)}
              onKeyDown={onKey}
              onPointerOver={onOver}
              onPointerMove={(e) => { if (e.pointerType !== "touch") field.current?.setPointer(e.clientX, e.clientY); }}
              onPointerLeave={(e) => {
                field.current?.setPointer(null);
                if (e.pointerType !== "touch") setAt(null);
              }}
              onFocus={() => {
                setFocused(true);
                setAt((a) => a ?? last.i);
              }}
              onBlur={() => {
                setFocused(false);
                setAt(null);
              }}
            >
              {rows}
            </div>
          </div>
        </div>
        <ul className="af-legend af-gh-legend" aria-label="Shades, by contributions in a day">
          {LEVELS.map((l, k) => <li key={k}><i className={`af-gh-l${k}`} />{l.name}</li>)}
        </ul>
        <figcaption>
          Each dot is a day, and the more contributions, the bigger the dot. The four shades split the days with
          contributions into quarters by count. GitHub counts commits, pull requests, issues and reviews, private
          repositories included.
        </figcaption>
        <details className="af-data">
          <summary>Show the numbers</summary>
          <div className="af-data-scroll">
            <table>
              <thead><tr><th>Month</th><th>Active days</th><th>Contributions</th></tr></thead>
              <tbody>
                {cal.months.map((x) => {
                  const full = new Date(Date.UTC(Number(x.key.slice(0, 4)), Number(x.key.slice(5)), 0)).getUTCDate();
                  return (
                    <tr key={x.key}>
                      <td>{monthName(x.key)}{x.days < full && ` (${plural(x.days, "day", "days")})`}</td>
                      <td>{n(x.active)}</td>
                      <td>{n(x.total)}</td>
                    </tr>
                  );
                })}
                <tr className="af-gh-sum"><td>Total</td><td>{n(cal.months.reduce((a, x) => a + x.active, 0))}</td><td>{n(cal.total)}</td></tr>
              </tbody>
            </table>
          </div>
        </details>
      </figure>
      <div className="af-actions">
        <a className="af-more" href={site.github} rel="noopener noreferrer">github.com/afisch710</a>
      </div>
    </Section>
  );
}
