// The contribution calendar's days and the figures read from them. Everything is derived from the generated
// github-profile.json (start date plus one count per day), so the page agrees with whatever the nightly refresh wrote.
// Dates are handled as UTC calendar days and formatted by hand, so the build and the browser draw the same text.

export interface CalendarData {
  start: string;
  counts: number[];
}

export interface Day {
  i: number;
  date: string;
  // 0 is Sunday, as GitHub's weeks start on Sunday
  dow: number;
  week: number;
  month: string;
  count: number;
  // 0 for no contributions, else 1 to 4: which quarter of the active days it falls in
  level: number;
  // the dot's diameter as a share of its cell: a pinpoint for no contributions, else a square-root scale of the count,
  // capped at the 95th percentile so the busiest days don't swamp the rest
  size: number;
  // where the dot starts before the dot field gathers it (px from its place, the same on every visit), and its share of
  // the gather's random lag; the page's own dots start there too, so the canvas takes over without a jump
  cloudX: number;
  cloudY: number;
  lag: number;
}

export interface Month {
  key: string;
  days: number;
  active: number;
  total: number;
}

export interface Calendar {
  days: Day[];
  weeks: number;
  // the highest count in each of the first three quarters of active days; level 4 runs to `max`
  cuts: [number, number, number];
  months: Month[];
  total: number;
  // over the last 365 days
  active: number;
  weekends: number;
  max: number;
}

const DAY = 86400000;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const parts = (date: string) => date.split("-").map(Number) as [number, number, number];

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

// "Tue, Nov 18", with the year when it differs from `year`
export function shortDate(date: string, year?: number): string {
  const [y, m, d] = parts(date);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[dow].slice(0, 3)}, ${MONTHS[m - 1].slice(0, 3)} ${d}${year !== undefined && y !== year ? `, ${y}` : ""}`;
}

// "November 6", with the year when it differs from `year`
export function longDate(date: string, year?: number): string {
  const [y, m, d] = parts(date);
  return `${MONTHS[m - 1]} ${d}${year !== undefined && y !== year ? `, ${y}` : ""}`;
}

// "Nov 2026", or "November 2026" when long
export function monthName(key: string, long = false): string {
  const [y, m] = parts(key);
  return `${long ? MONTHS[m - 1] : MONTHS[m - 1].slice(0, 3)} ${y}`;
}

export const yearOf = (date: string) => parts(date)[0];

// a small seeded generator, so the cloud is the same on every visit and in the build and the browser
function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The value at quantile q of sorted values (nearest rank)
const quantile = (sorted: number[], q: number) => sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];

export function readCalendar({ start, counts }: CalendarData): Calendar {
  const offset = new Date(`${start}T00:00:00Z`).getUTCDay();
  const active = counts.filter((c) => c > 0).sort((a, b) => a - b);
  const cuts = [0.25, 0.5, 0.75].map((q) => quantile(active, q) ?? 0) as [number, number, number];
  const level = (c: number) => (c <= 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
  const cap = quantile(active, 0.95) ?? 1;
  const size = (c: number) => (c <= 0 ? 0.2 : Math.round((0.36 + 0.6 * Math.sqrt(Math.min(c, cap) / cap)) * 1000) / 1000);

  const rand = mulberry(898);
  const tenth = (v: number) => Math.round(v * 10) / 10;
  const days: Day[] = counts.map((count, i) => {
    const date = addDays(start, i);
    const a = rand() * Math.PI * 2, d = 10 + rand() * 30, lag = Math.round(rand() * 1000) / 1000;
    return {
      i, date, dow: (offset + i) % 7, week: Math.floor((offset + i) / 7), month: date.slice(0, 7), count, level: level(count), size: size(count),
      cloudX: tenth(Math.cos(a) * d), cloudY: tenth(Math.sin(a) * d * 0.7), lag,
    };
  });

  const months: Month[] = [];
  for (const d of days) {
    let m = months[months.length - 1];
    if (!m || m.key !== d.month) months.push((m = { key: d.month, days: 0, active: 0, total: 0 }));
    m.days += 1;
    m.total += d.count;
    if (d.count > 0) m.active += 1;
  }

  const year = days.slice(-365);

  return {
    days,
    weeks: Math.floor((offset + counts.length - 1) / 7) + 1,
    cuts,
    months,
    total: counts.reduce((a, c) => a + c, 0),
    active: year.filter((d) => d.count > 0).length,
    weekends: year.filter((d) => d.count > 0 && (d.dow === 0 || d.dow === 6)).length,
    max: Math.max(...counts),
  };
}
