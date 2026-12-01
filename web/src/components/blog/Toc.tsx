import React, { useEffect, useRef, useState } from "react";

// A post's sections, listed in the article's rail on a wide column (hidden on a phone). With JavaScript the list follows
// the reader down the rail, marks the section being read, and steps aside while a figure that spans the rail passes it.
// Without JavaScript it is a plain list of links under the date.

export function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
}

// The post's ## headings, outside code blocks.
export function sections(body: string): { id: string; title: string }[] {
  const out: { id: string; title: string }[] = [];
  let fenced = false;
  for (const line of body.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    else if (!fenced && line.startsWith("## ")) {
      const title = line.slice(3).trim();
      out.push({ id: slug(title), title });
    }
  }
  return out;
}

export default function Toc({ items }: { items: { id: string; title: string }[] }) {
  const ref = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [aside, setAside] = useState(false);

  useEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    setLive(true);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let at: string | null = null;
      for (const { id } of items) {
        const h = document.getElementById(id);
        if (h && h.getBoundingClientRect().top < line) at = id;
      }
      setCurrent(at);
      const r = nav.getBoundingClientRect();
      const wide = Array.from(document.querySelectorAll(".af-story, .af-chart--wide"));
      setAside(wide.some((el) => {
        const w = el.getBoundingClientRect();
        return w.top < r.bottom + 24 && w.bottom > r.top - 24;
      }));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav ref={ref} className={`af-toc${live ? " af-toc--live" : ""}${aside ? " af-toc--aside" : ""}`} aria-label="Sections">
      <ol>
        {items.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={current === id ? "location" : undefined}>{title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
