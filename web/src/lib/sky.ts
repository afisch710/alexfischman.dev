// The day's sky: a 14-day cycle (cirrus 6, fair 4, overcast 3, fog 1; no scene two days running), in Smarter Weather's order.
export const SCENE_CYCLE = [
  "cirrus", "fair", "cirrus", "overcast", "cirrus", "fair", "cirrus",
  "overcast", "cirrus", "fair", "cirrus", "overcast", "fog", "fair",
];

export const THEME_KEY = "theme";

// Runs in <head> before first paint: sets data-theme (stored choice, else the system preference) and its af-dark class
// (the live sky reads the class), and data-scene (the visitor's local date, counted from 2026-11-25) on <html>, also kept
// as data-scene-today. A ?sky=<scene> in the URL then shows that scene instead, as a pick. It also adds af-js, so CSS
// can draw from the first frame what the page's scripts will take over (Home's calendar starts its dots in their cloud).
export const headScript = `(function(){var d=document.documentElement,t=null;
try{t=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}
if(t!=="light"&&t!=="dark"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
d.setAttribute("data-theme",t);d.classList.toggle("af-dark",t==="dark");d.classList.add("af-js");
var c=${JSON.stringify(SCENE_CYCLE)},n=new Date(),i=Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(2026,10,25))/864e5),s=c[((i%14)+14)%14];
d.setAttribute("data-scene",s);d.setAttribute("data-scene-today",s);
try{var p=new URLSearchParams(location.search).get("sky");if(c.indexOf(p)>=0){d.setAttribute("data-scene",p);d.setAttribute("data-sky-src","pick")}}catch(e){}})();`;

export const SCENES = ["cirrus", "fair", "overcast", "fog"] as const;
export type Scene = (typeof SCENES)[number];
export type SkySrc = "today" | "pick" | "place";
export type SkyState = { src: SkySrc; place?: string; notice?: string };

// The sky's source for this session. Module state, so a picker remounted on another page restores its label; a reload clears it.
let sky: SkyState = { src: "today" };

// Shows a scene: today's, a picked one, or a place's weather. The only writer of data-scene after first paint.
export function setSky(scene: Scene, src: SkySrc, place?: string, notice?: string) {
  const d = document.documentElement;
  d.setAttribute("data-scene", scene);
  if (src === "today") d.removeAttribute("data-sky-src");
  else d.setAttribute("data-sky-src", src);
  sky = { src, place, notice };
}

// The sky's source as <html> shows it (a ?sky= pick is set before any script here runs).
export function getSky(): SkyState {
  const src = document.documentElement.getAttribute("data-sky-src");
  if (src === "place" && sky.src === "place") return sky;
  return { src: src === "pick" ? "pick" : "today" };
}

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
  let range = 0;
  const measure = () => { range = Math.max(0, win.offsetHeight - probe.offsetHeight); };
  let queued = false;
  let last = -1;
  const place = () => {
    queued = false;
    const y = scroller === window ? window.scrollY : (scroller as HTMLElement).scrollTop;
    const x = range > 0 ? Math.min(1, Math.max(0, y / range)) : 1;
    if (x === last) return;
    last = x;
    // Set on the window, not the root, so only the sky's own subtree restyles each frame.
    win.style.setProperty("--af-x", String(x));
    win.style.setProperty("--af-k", String(x));
    win.style.setProperty("--af-hero-v", x >= 0.45 ? "hidden" : "visible");
  };
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(place); } };
  const resize = () => { measure(); last = -1; tick(); };
  scroller.addEventListener("scroll", tick, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  measure();
  place();
  return () => {
    scroller.removeEventListener("scroll", tick);
    window.removeEventListener("resize", resize);
    probe.remove();
  };
}
