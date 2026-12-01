import React, { useEffect, useState } from "react";
import type { PostStat } from "@/types/blog";
import { useReveal } from "@/lib/reveal";

// A figure's number counts up from zero the first time the row scrolls into view. The rendered text is the final value,
// so without JavaScript, under reduced motion, or for a value with no number in it, nothing moves.
function CountUp({ value, delay }: { value: string; delay: number }) {
  const [ref, phase] = useReveal<HTMLSpanElement>(0.5);
  const [shown, setShown] = useState(value);
  const m = value.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  useEffect(() => {
    if (!m || phase === "idle") return;
    const [, pre, num, post] = m;
    const target = Number(num.replace(/,/g, ""));
    const digits = num.includes(".") ? num.split(".")[1].length : 0;
    const show = (v: number) => setShown(pre + v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + post);
    if (phase === "armed") {
      show(0);
      return;
    }
    let raf = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t;
      const k = Math.min(1, Math.max(0, (t - start - delay) / 800));
      if (k >= 1) return setShown(value);
      show(target * (1 - (1 - k) ** 3));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, value, delay]);
  return <span ref={ref} className="af-stat-v">{shown}</span>;
}

export default function Stats({ stats }: { stats: PostStat[] }) {
  return (
    <div className="af-stats">
      {stats.map((s, i) => (
        <p key={s.label} className="af-stat">
          <CountUp value={s.value} delay={i * 120} />
          <span className="af-stat-k">{s.label}</span>
          {s.was && <span className="af-stat-was">{s.was}</span>}
        </p>
      ))}
    </div>
  );
}
