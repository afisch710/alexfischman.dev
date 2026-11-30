// The day's sky: a 14-day cycle (cirrus 6, fair 4, overcast 3, fog 1; no scene two days running), in Smarter Weather's order.
export const SCENE_CYCLE = [
  "cirrus", "fair", "cirrus", "overcast", "cirrus", "fair", "cirrus",
  "overcast", "cirrus", "fair", "cirrus", "overcast", "fog", "fair",
];

export const THEME_KEY = "theme";

// Runs in <head> before first paint: sets data-theme (stored choice, else the system preference)
// and data-scene (the visitor's local date, counted from 2026-11-25) on <html>.
export const headScript = `(function(){var d=document.documentElement,t=null;
try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}
if(t!=="light"&&t!=="dark"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
d.setAttribute("data-theme",t);
var c=${JSON.stringify(SCENE_CYCLE)},n=new Date(),i=Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(2026,10,25))/864e5);
d.setAttribute("data-scene",c[((i%14)+14)%14]);})();`;

// The sky's fallback where CSS scroll timelines are missing (from the design system's Sky notes).
// Returns a function that removes its listeners.
export function afSky(root: HTMLElement, scroller: Window | HTMLElement = window): () => void {
  if (window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()")) return () => {};
  const win = root.querySelector<HTMLElement>(".af-win");
  if (!win) return () => {};
  root.setAttribute("data-af-band", "script");
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--af-band)";
  root.appendChild(probe);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bez = (t: number, a: number, b: number) => { const u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; };
  const ease = (x: number) => {
    if (still) return x;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bez(t, 0.33, 0.3) < x) lo = t; else hi = t; }
    return bez(t, 0.5, 1);
  };
  let queued = false;
  const place = () => {
    queued = false;
    const range = Math.max(0, win.offsetHeight - probe.offsetHeight);
    const y = scroller === window ? window.scrollY : (scroller as HTMLElement).scrollTop;
    const x = range > 0 ? Math.min(1, Math.max(0, y / range)) : 1;
    root.style.setProperty("--af-x", String(x));
    root.style.setProperty("--af-k", String(ease(x)));
    root.style.setProperty("--af-hero-v", x >= 0.7 ? "hidden" : "visible");
  };
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  scroller.addEventListener("scroll", tick, { passive: true });
  window.addEventListener("resize", tick, { passive: true });
  place();
  return () => {
    scroller.removeEventListener("scroll", tick);
    window.removeEventListener("resize", tick);
    probe.remove();
  };
}
