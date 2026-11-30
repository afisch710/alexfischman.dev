import React from "react";

// The opening sky: fixed at the top, it collapses to the band behind the header on scroll. The hero is the copy on it.
export default function Sky({ children }: { children: React.ReactNode }) {
  return (
    <div className="af-sky af-win">
      <div className="af-clip"><div className="af-pic"><div className="af-drift" /></div></div>
      <div className="af-rise" />
      <div className="af-copy"><div className="af-hero">{children}</div></div>
      <div className="af-tail" />
    </div>
  );
}
