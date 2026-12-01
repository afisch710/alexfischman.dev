import React, { createContext, useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/reveal";

// A chart read alongside its numbered steps: a post wraps a ```chart block and a list of steps (each item opening with a
// <span class="af-step">n</span>) in <div class="af-story">. On a wide column the chart stays in view while the steps
// scroll beside it; on a phone the steps sit right under a shorter chart. The step being read is the active one, and the
// chart emphasizes its columns; a reader can also tap a step's marker on the chart. Without JavaScript the chart and the
// steps read as they are, side by side or one under the other.

export interface StoryState {
  active: number | null;
  // Bumped each time a step becomes active, so its marker pulses once per arrival.
  arrival: number;
  setActive: (n: number | null) => void;
}

export const StoryContext = createContext<StoryState | null>(null);

export default function Story({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActiveState] = useState<number | null>(null);
  const [arrival, setArrival] = useState(0);
  const [live, setLive] = useState(false);

  const current = useRef<number | null>(null);
  const setActive = (n: number | null) => {
    if (current.current === n) return;
    current.current = n;
    setActiveState(n);
    if (n !== null) setArrival((k) => k + 1);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const items = Array.from(el.querySelectorAll<HTMLLIElement>(":scope > ul > li"));
    const steps = items.map((li) => Number(li.querySelector(".af-step")?.textContent ?? NaN));
    if (!items.length || steps.some(Number.isNaN)) return;
    setLive(true);
    // the step being read is the one crossing a reading line: mid-screen beside a held chart, lower under a phone's
    const wide = el.getBoundingClientRect().width > 760;
    const steps$ = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(steps[items.indexOf(e.target as HTMLLIElement)]);
    }, { rootMargin: wide ? "-45% 0px -45% 0px" : "-62% 0px -20% 0px" });
    items.forEach((li) => steps$.observe(li));
    // out of view, the chart goes back to all columns at full strength
    const whole = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setActive(null); });
    whole.observe(el);
    return () => {
      steps$.disconnect();
      whole.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.querySelectorAll<HTMLLIElement>(":scope > ul > li").forEach((li) => {
      const n = Number(li.querySelector(".af-step")?.textContent ?? NaN);
      li.classList.toggle("af-story-on", n === active);
    });
  }, [active]);

  return (
    <StoryContext.Provider value={{ active, arrival: reducedMotion() ? 0 : arrival, setActive }}>
      <div ref={ref} className={`af-story${live ? " af-story--live" : ""}${active !== null ? " af-story--active" : ""}`}>
        {children}
      </div>
    </StoryContext.Provider>
  );
}
