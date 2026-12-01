// The calendar's dot field: each day a dot on a canvas laid over the calendar's grid, at its cell's centre. Dots sit on
// damped springs. They gather from a loose cloud the first time the field is at least 60% in view (oldest week first,
// then one ripple out from today), lean toward a mouse within MAGNET px, and lift for the active day (hover, tap or
// keyboard). The canvas draws only while something moves and stops when everything settles or the field is off screen.
// The grid under it keeps the semantics, the hit targets and the no-JavaScript dots (af.css); `onLive` fires once the
// canvas has drawn, so the page can hide those dots without a frame where neither shows.

export interface FieldDot {
  i: number;
  level: number;
  // diameter as a share of the cell
  size: number;
  week: number;
  month: string;
}

interface Options {
  weeks: number;
  // index of today's dot, where the ripple starts
  today: number;
  onLive: () => void;
}

const MAGNET = 80;
const LEAN = 4;
// springs: position, and scale/glow/opacity (stiffness, damping)
const POS_K = 170, POS_C = 2 * 0.72 * Math.sqrt(170);
const AMP_K = 240, AMP_C = 2 * 0.7 * Math.sqrt(240);
// the gather: a breath out when it starts in view, the release spread across the weeks, the ripple's start and speed (px/s)
const BREATH = 320, SPREAD = 620, RIPPLE_AT = 1050, RIPPLE_SPEED = 1100;
const CLOUD = 0.45, CLOUD_SCALE = 0.75;

// a small seeded generator, so the cloud is the same on every visit
function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class DotField {
  private ctx: CanvasRenderingContext2D;
  private n: number;
  private cells: (HTMLElement | null)[];
  private cx: Float32Array; private cy: Float32Array; private r0: Float32Array; private vis: Uint8Array;
  private ox: Float32Array; private oy: Float32Array; private vx: Float32Array; private vy: Float32Array;
  private sc: Float32Array; private vsc: Float32Array; private gl: Float32Array; private vgl: Float32Array;
  private al: Float32Array; private val: Float32Array;
  private cloudX: Float32Array; private cloudY: Float32Array; private release: Float32Array; private kicked: Uint8Array;
  private colors: string[] = [];
  private ink = "#000";
  private glow: HTMLCanvasElement | null = null;
  private dpr = 1;
  private w = 0; private h = 0;
  private px: number | null = null; private py = 0;
  private active: number | null = null;
  private month: string | null = null;
  private introAt: number | null = null;
  // off screen at first, the dots wait in their cloud until the gather starts
  private hold = false;
  private armed = false;
  private onscreen = false;
  private started = false;
  private live = false;
  private raf = 0;
  private last = 0;
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private mo: MutationObserver;

  constructor(private canvas: HTMLCanvasElement, private grid: HTMLElement, private dots: FieldDot[], private opts: Options) {
    this.ctx = canvas.getContext("2d")!;
    const n = (this.n = dots.length);
    const f = () => new Float32Array(n);
    this.cx = f(); this.cy = f(); this.r0 = f(); this.vis = new Uint8Array(n);
    this.ox = f(); this.oy = f(); this.vx = f(); this.vy = f();
    this.sc = f().fill(1); this.vsc = f(); this.gl = f(); this.vgl = f(); this.al = f().fill(1); this.val = f();
    this.cloudX = f(); this.cloudY = f(); this.release = f(); this.kicked = new Uint8Array(n);
    const rand = mulberry(898);
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const d = 10 + rand() * 30;
      this.cloudX[i] = Math.cos(a) * d;
      this.cloudY[i] = Math.sin(a) * d * 0.7;
      this.release[i] = (dots[i].week / Math.max(1, opts.weeks - 1)) * SPREAD + rand() * 60;
    }
    const byI = new Map<number, HTMLElement>();
    grid.querySelectorAll<HTMLElement>("[data-i]").forEach((el) => byI.set(Number(el.dataset.i), el));
    this.cells = dots.map((d) => byI.get(d.i) ?? null);

    this.readColors();
    this.ro = new ResizeObserver(() => { this.layout(); this.paint(); });
    this.ro.observe(canvas);
    this.mo = new MutationObserver(() => { this.readColors(); this.paint(); });
    this.mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    this.io = new IntersectionObserver(([e]) => this.onView(e), { threshold: [0, 0.6] });
    this.io.observe(grid);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    this.mo.disconnect();
  }

  setPointer(clientX: number | null, clientY = 0) {
    if (clientX === null) this.px = null;
    else {
      const r = this.canvas.getBoundingClientRect();
      this.px = clientX - r.left;
      this.py = clientY - r.top;
    }
    this.wake();
  }

  setActive(i: number | null) {
    this.active = i;
    this.wake();
  }

  setMonth(key: string | null) {
    this.month = key;
    this.wake();
  }

  private onView(e: IntersectionObserverEntry) {
    this.onscreen = e.isIntersecting;
    if (!this.started) {
      // the first report: off screen, the dots wait in their cloud; on screen, they start settled, as the page drew them
      this.started = true;
      this.armed = true;
      if (!e.isIntersecting) {
        for (let i = 0; i < this.n; i++) {
          this.ox[i] = this.cloudX[i]; this.oy[i] = this.cloudY[i];
          this.al[i] = CLOUD; this.sc[i] = CLOUD_SCALE;
        }
        this.hold = true;
      }
      this.layout();
      this.paint();
      if (!this.live) {
        this.live = true;
        this.opts.onLive();
      }
    }
    if (this.armed && e.intersectionRatio >= 0.6) {
      this.armed = false;
      // starting from the settled dots, they first breathe out to the cloud; from the cloud, they gather at once
      this.introAt = performance.now() - (this.hold ? BREATH : 0);
      this.hold = false;
    }
    if (this.onscreen) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private readColors() {
    const cs = getComputedStyle(this.canvas);
    this.colors = [0, 1, 2, 3, 4].map((k) => cs.getPropertyValue(`--af-gh-${k}`).trim() || "#888");
    this.ink = cs.getPropertyValue("--ink").trim() || "#000";
    const glow = cs.getPropertyValue("--af-gh-glow").trim() || this.colors[3];
    const g = document.createElement("canvas");
    g.width = g.height = 64;
    const c = g.getContext("2d")!;
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, glow);
    grad.addColorStop(1, "transparent");
    c.fillStyle = grad;
    c.fillRect(0, 0, 64, 64);
    this.glow = g;
  }

  private layout() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.w = r.width;
    this.h = r.height;
    const bw = Math.round(r.width * this.dpr), bh = Math.round(r.height * this.dpr);
    if (this.canvas.width !== bw || this.canvas.height !== bh) {
      this.canvas.width = bw;
      this.canvas.height = bh;
    }
    for (let i = 0; i < this.n; i++) {
      const el = this.cells[i];
      const b = el && el.getClientRects().length ? el.getBoundingClientRect() : null;
      this.vis[i] = b ? 1 : 0;
      if (!b) continue;
      this.cx[i] = b.left - r.left + b.width / 2;
      this.cy[i] = b.top - r.top + b.height / 2;
      this.r0[i] = (this.dots[i].size * b.width) / 2;
    }
  }

  private wake() {
    if (!this.live || !this.onscreen || this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (t: number) => {
    const dt = Math.min(0.032, Math.max(0, (t - this.last) / 1000));
    this.last = t;
    const moving = this.step(t, dt);
    this.paint();
    this.raf = moving && this.onscreen ? requestAnimationFrame(this.frame) : 0;
  };

  // one spring step for every dot; returns whether anything is still moving
  private step(now: number, dt: number): boolean {
    const intro = this.introAt;
    const since = intro === null ? Infinity : now - intro;
    const today = this.opts.today;
    const rippleR = since > RIPPLE_AT + BREATH ? ((since - RIPPLE_AT - BREATH) / 1000) * RIPPLE_SPEED : -1;
    let busy = intro !== null && since < BREATH + SPREAD + 400;
    let pending = false;
    for (let i = 0; i < this.n; i++) {
      if (!this.vis[i]) continue;
      let tx = 0, ty = 0, ts = 1, tg = 0, ta = 1;
      if (this.hold || (intro !== null && since < BREATH + this.release[i])) {
        tx = this.cloudX[i]; ty = this.cloudY[i]; ts = CLOUD_SCALE; ta = CLOUD;
      }
      if (this.month && this.dots[i].month !== this.month) ta *= 0.28;
      if (this.px !== null) {
        const dx = this.px - this.cx[i], dy = this.py - this.cy[i];
        const d = Math.hypot(dx, dy);
        if (d < MAGNET) {
          const k = (1 - d / MAGNET) ** 2;
          if (d > 0.5) { tx += (dx / d) * LEAN * k; ty += (dy / d) * LEAN * k; }
          ts += 0.45 * k;
          tg = Math.max(tg, 0.75 * k);
        }
      }
      if (i === this.active) { ts = 1.85; tg = 1; }
      if (rippleR >= 0 && !this.kicked[i]) {
        const d = Math.hypot(this.cx[i] - this.cx[today], this.cy[i] - this.cy[today]);
        if (d <= rippleR) { this.kicked[i] = 1; this.vsc[i] += 6; this.vgl[i] += 8; }
        else pending = true;
      }
      // semi-implicit Euler, which is stable at these stiffnesses for steps up to 32 ms
      this.vx[i] += (POS_K * (tx - this.ox[i]) - POS_C * this.vx[i]) * dt; this.ox[i] += this.vx[i] * dt;
      this.vy[i] += (POS_K * (ty - this.oy[i]) - POS_C * this.vy[i]) * dt; this.oy[i] += this.vy[i] * dt;
      this.vsc[i] += (AMP_K * (ts - this.sc[i]) - AMP_C * this.vsc[i]) * dt; this.sc[i] += this.vsc[i] * dt;
      this.vgl[i] += (AMP_K * (tg - this.gl[i]) - AMP_C * this.vgl[i]) * dt; this.gl[i] += this.vgl[i] * dt;
      this.val[i] += (AMP_K * (ta - this.al[i]) - AMP_C * this.val[i]) * dt; this.al[i] += this.val[i] * dt;
      if (!busy && (Math.abs(tx - this.ox[i]) > 0.02 || Math.abs(ty - this.oy[i]) > 0.02 || Math.abs(this.vx[i]) > 0.05 || Math.abs(this.vy[i]) > 0.05
        || Math.abs(ts - this.sc[i]) > 0.002 || Math.abs(this.vsc[i]) > 0.01 || Math.abs(tg - this.gl[i]) > 0.004 || Math.abs(this.vgl[i]) > 0.01
        || Math.abs(ta - this.al[i]) > 0.004 || Math.abs(this.val[i]) > 0.01)) busy = true;
    }
    if (intro !== null && rippleR >= 0 && !pending && !busy) this.introAt = null;
    return busy || pending || (intro !== null && rippleR < 0);
  }

  private paint() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    if (this.glow) {
      for (let i = 0; i < this.n; i++) {
        if (!this.vis[i] || this.gl[i] < 0.02) continue;
        const a = Math.min(1, this.gl[i]) * Math.max(0, Math.min(1, this.al[i])) * 0.55;
        const R = this.r0[i] * Math.max(0, this.sc[i]) * 2.6 + 5;
        ctx.globalAlpha = a;
        ctx.drawImage(this.glow, this.cx[i] + this.ox[i] - R, this.cy[i] + this.oy[i] - R, R * 2, R * 2);
      }
    }
    for (let level = 0; level <= 4; level++) {
      ctx.fillStyle = this.colors[level];
      for (let i = 0; i < this.n; i++) {
        if (!this.vis[i] || this.dots[i].level !== level) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, this.al[i]));
        ctx.beginPath();
        ctx.arc(this.cx[i] + this.ox[i], this.cy[i] + this.oy[i], Math.max(0.3, this.r0[i] * this.sc[i]), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    const a = this.active;
    if (a !== null && this.vis[a]) {
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(this.cx[a] + this.ox[a], this.cy[a] + this.oy[a], Math.max(3, this.r0[a] * this.sc[a]) + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
