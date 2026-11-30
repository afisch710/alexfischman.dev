import React, { useEffect, useRef } from "react";
import Header, { type Section } from "./Header";
import Sky from "./Sky";
import Footer from "./Footer";
import { afSky } from "@/lib/sky";

export default function PageLayout({
  hero,
  children,
  current,
  home = false,
  tall = false,
}: {
  hero: React.ReactNode;
  children: React.ReactNode;
  current?: Section;
  home?: boolean;
  tall?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => (root.current ? afSky(root.current) : undefined), []);

  return (
    <div ref={root} className={["af-root", home && "af-home", tall && "af-tall"].filter(Boolean).join(" ")}>
      <a className="af-skip" href="#main">Skip to content</a>
      <Header current={current} />
      <Sky>{hero}</Sky>
      <main id="main" className="af-main">{children}</main>
      <Footer />
    </div>
  );
}
