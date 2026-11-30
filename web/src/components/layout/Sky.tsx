import React, { useEffect, useRef } from "react";

// The live sky's runtime directory, set at build when the package was fetched (next.config.js); "" keeps the poster.
const SKY_LIVE = process.env.NEXT_PUBLIC_SKY_LIVE ?? "";

// The parts of the runtime's index.mjs used here; it is loaded at run time, never imported at compile time.
type SkyLiveModule = {
  default: Record<string, unknown>;
  startLiveSky: (pic: HTMLElement, sky: Record<string, unknown>, options: Record<string, string>) => () => void;
};

// The opening sky: fixed at the top, it collapses to the band behind the header on scroll. The hero is the copy on it.
// Once idle, the live sky takes over from the poster in af-pic; on any failure the poster and its drift stay.
export default function Sky({ children }: { children: React.ReactNode }) {
  const pic = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = pic.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!SKY_LIVE || !el || saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    const start = async () => {
      try {
        const mod: SkyLiveModule = await import(/* webpackIgnore: true */ SKY_LIVE + "index.mjs");
        if (cancelled) return;
        stop = mod.startLiveSky(el, { ...mod.default, liveUrl: SKY_LIVE + "live.js" }, {
          sceneAttr: "data-scene",
          darkClass: "af-dark",
          liveAttr: "data-af-live",
          canvasClass: "af-canvas",
          canvasAttr: "data-af-canvas",
          bandSelector: ".af-win",
          bandHeight: "var(--af-band)",
        });
      } catch (e) {
        console.debug("live sky unavailable", e);
      }
    };
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(start) : window.setTimeout(start, 200);
    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      stop?.();
    };
  }, []);

  return (
    <div className="af-sky af-win">
      <div className="af-clip"><div className="af-pic" ref={pic}><div className="af-drift" /></div></div>
      <div className="af-rise" />
      <div className="af-copy"><div className="af-hero">{children}</div></div>
      <div className="af-tail" />
    </div>
  );
}
