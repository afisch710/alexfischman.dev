import React from "react";
import type { PostStat } from "@/types/blog";

export default function Stats({ stats }: { stats: PostStat[] }) {
  return (
    <div className="af-stats">
      {stats.map((s) => (
        <p key={s.label} className="af-stat">
          <span className="af-stat-v">{s.value}</span>
          <span className="af-stat-k">{s.label}</span>
          {s.was && <span className="af-stat-was">{s.was}</span>}
        </p>
      ))}
    </div>
  );
}
