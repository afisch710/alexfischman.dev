import React from "react";
import Link from "next/link";
import Image from "next/image";

const links = [
  { href: "/blog/", label: "Writing", section: "writing" },
  { href: "/experience/", label: "Work", section: "work" },
  { href: "/about/", label: "About", section: "about" },
] as const;

export type Section = (typeof links)[number]["section"];

export default function Header({ current }: { current?: Section }) {
  return (
    <header className="af-hdr">
      <Link className="af-mark" href="/" aria-label="Alex Fischman, home">
        <Image className="af-mark-day" src="/af-navy.svg" alt="" width={28} height={28} />
        <Image className="af-mark-night" src="/af-white.svg" alt="" width={28} height={28} />
        <span className="af-mark-name">Alex Fischman</span>
      </Link>
      <nav className="af-nav" aria-label="Site">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={current === l.section ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
