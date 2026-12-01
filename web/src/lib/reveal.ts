import { useEffect, useRef, useState } from "react";

// An entrance animation that plays once, when an element first scrolls into view.
// "idle" is the final state, as the page renders without JavaScript, under reduced motion, or once scrolled past;
// "armed" is the start state, set only for an element still ahead of the reader; "in" plays it to the final state.
export type RevealPhase = "idle" | "armed" | "in";

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function useReveal<T extends Element>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [phase, setPhase] = useState<RevealPhase>("idle");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined" || reducedMotion()) return;
    // anything already on screen (or scrolled past) stays idle, in its final state: arming it would hide it for a frame
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setPhase("armed");
    let frame = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setPhase("in")); });
    }, { threshold });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [threshold]);
  return [ref, phase] as const;
}

export function revealClass(phase: RevealPhase): string {
  return phase === "idle" ? "" : ` af-reveal af-reveal--${phase}`;
}
