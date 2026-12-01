import React, { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/reveal";
import Link from "next/link";
import Image from "next/image";

const links = [
  { href: "/blog/", label: "Writing", section: "writing" },
  { href: "/experience/", label: "Work", section: "work" },
  { href: "/about/", label: "About", section: "about" },
] as const;

export type Section = (typeof links)[number]["section"];

// On a post or a work entry, the page's title migrates into the header as its hero title scrolls away, and an underline
// under it fills with progress through the article. Both are scroll-driven CSS where the browser has scroll timelines
// (af.css); here is the fallback for the rest: a class toggled by an observer for the title, and a frame-throttled
// scroll listener for the underline.
function useHeaderTitle(on: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const hdr = ref.current;
    if (!on || !hdr) return;
    const cleanup: (() => void)[] = [];
    const supports = (q: string) => typeof CSS !== "undefined" && !!CSS.supports && CSS.supports(q);

    const mark = document.querySelector(".af-hdr-mark");
    if (!supports("animation-timeline: scroll()") && mark && typeof IntersectionObserver !== "undefined") {
      hdr.setAttribute("data-af-title", "script");
      // the mark sits where the hero title has faded: past it, the header shows the title
      const io = new IntersectionObserver(([e]) => hdr.classList.toggle("af-hdr--titled", !e.isIntersecting && e.boundingClientRect.top < 0));
      io.observe(mark);
      cleanup.push(() => io.disconnect());
    }

    const title = hdr.querySelector<HTMLElement>(".af-hdr-title");
    const article = document.querySelector<HTMLElement>(".af-article");
    if (!(supports("animation-timeline: view()") && supports("timeline-scope: --a")) && title && article) {
      hdr.setAttribute("data-af-progress", "script");
      // the band's height, measured from the token itself
      const probe = document.createElement("div");
      probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--af-band)";
      hdr.appendChild(probe);
      let frame = 0;
      const place = () => {
        frame = 0;
        const band = probe.offsetHeight;
        const r = article.getBoundingClientRect();
        // from the article's top reaching the band to its bottom reaching the screen's foot
        const span = r.height - (window.innerHeight - band);
        const p = span > 0 ? Math.min(1, Math.max(0, (band - r.top) / span)) : 1;
        title.style.setProperty("--af-p", p.toFixed(4));
      };
      const tick = () => { if (!frame) frame = requestAnimationFrame(place); };
      window.addEventListener("scroll", tick, { passive: true });
      window.addEventListener("resize", tick, { passive: true });
      place();
      cleanup.push(() => {
        window.removeEventListener("scroll", tick);
        window.removeEventListener("resize", tick);
        cancelAnimationFrame(frame);
        probe.remove();
      });
    }
    return () => cleanup.forEach((f) => f());
  }, [on]);
  return ref;
}

export default function Header({ current, title }: { current?: Section; title?: string }) {
  const ref = useHeaderTitle(!!title);
  return (
    <header ref={ref} className="af-hdr">
      <Link className="af-mark" href="/" aria-label="Alex Fischman, home">
        <Image className="af-mark-day" src="/af-navy.svg" alt="" width={28} height={28} />
        <Image className="af-mark-night" src="/af-white.svg" alt="" width={28} height={28} />
        <span className="af-mark-name">Alex Fischman</span>
      </Link>
      <nav className="af-nav" aria-label="Site">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={current === l.section ? "page" : undefined}>
            {l.label}
            {/* the current page's underline: one element, so a page transition can slide it to the next item */}
            {current === l.section && <span className="af-nav-bar" aria-hidden="true" />}
          </Link>
        ))}
      </nav>
      {title && (
        // A copy of the page's h1, for sighted readers only; the h1 stays the page's title. Out of the tab order: Home and
        // the skip link already cover getting back to the top from the keyboard.
        <button type="button" className="af-hdr-title" tabIndex={-1} aria-hidden="true"
          onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" })}>
          {title}
        </button>
      )}
    </header>
  );
}
