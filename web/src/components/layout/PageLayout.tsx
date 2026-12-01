import React, { useEffect, useRef } from "react";
import Header, { type Section } from "./Header";
import Sky from "./Sky";
import Footer from "./Footer";
import { afSky } from "@/lib/sky";

// What a page puts in the shell: its hero copy on the sky and which nav item is current. A page exports it as a static
// `layout(props)` and _app renders the shell around the page, so the shell's root and the sky (with its live canvas)
// stay mounted from page to page.
export type Layout = {
  hero: React.ReactNode;
  current?: Section;
  home?: boolean;
  tall?: boolean;
  // A post's or work entry's title, shown in the header once its hero title has scrolled away (Header.tsx).
  headerTitle?: string;
};

export type WithLayout = { layout?: (props: any) => Layout };

// Everything but the root and the sky is keyed by the route, so it remounts on a change of page type exactly as it did
// when each page rendered its own layout (focus and the header's state reset the same way).
export default function PageLayout({ route, layout, children }: { route: string; layout: Layout; children: React.ReactNode }) {
  const { hero, current, home = false, tall = false, headerTitle } = layout;
  const root = useRef<HTMLDivElement>(null);
  // the fallback for missing scroll timelines measures the sky, whose height changes with the page
  useEffect(() => (root.current ? afSky(root.current) : undefined), [home, tall]);

  return (
    <div ref={root} className={["af-root", home && "af-home", tall && "af-tall"].filter(Boolean).join(" ")}>
      <React.Fragment key={`head ${route}`}>
        <a className="af-skip" href="#main">Skip to content</a>
        <Header current={current} title={headerTitle} />
        {headerTitle && <div className="af-hdr-mark" aria-hidden="true" />}
      </React.Fragment>
      <Sky><React.Fragment key={route}>{hero}</React.Fragment></Sky>
      <main key={`main ${route}`} id="main" className="af-main">{children}</main>
      <Footer key={`foot ${route}`} />
    </div>
  );
}
