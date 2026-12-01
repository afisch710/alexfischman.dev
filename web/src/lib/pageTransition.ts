import { useEffect } from "react";
import Router from "next/router";
import { reducedMotion } from "@/lib/reveal";

// Page transitions: a same-document view transition around each client-side page change (af.css has the motion).
//
// A navigation is armed on routeChangeStart, and its transition starts when the router hands the loaded page over to be
// rendered (router.sub): the old page stays live and clickable while the next one loads, and the old state is captured
// before any of the new page reaches the DOM. The update callback renders the page and resolves once
// routeChangeComplete has fired and a frame has passed. Hash-only changes (no routeChangeStart), shallow routes, a link
// to the page already shown, reduced motion and browsers without the API get no transition: the page changes exactly as
// it does without this file.
//
// What carries over: the header and the sky keep their place (the sky's window stays mounted, so its live canvas runs on
// through the change), the hero copy crossfades on the sky's edge, a post's or a work entry's title morphs between the
// list and its page's h1, the nav underline slides, and the rest of the page crossfades. A Back (popstate) runs the same
// motion mirrored.

type Nav = {
  url: string;
  back: boolean;
  // the title the page change starts from: the clicked list item, or on a Back the page's own h1
  source: HTMLElement | null;
  started: boolean;
  settle: () => void;
  settled: Promise<void>;
};

const pathOf = (url: string) => url.split(/[?#]/)[0];
const morphName = (key: string) => "af-t-" + key.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");
// a CSS time (the build minifies 280ms to .28s)
const toMs = (time: string) => parseFloat(time) * (/ms\s*$/.test(time) ? 1 : 1000);
// A frame's time for the new page's effects to run. Rendering is suppressed while the update callback runs, so
// requestAnimationFrame would not fire until it returns.
const frame = () => new Promise<void>((resolve) => setTimeout(resolve, 16));

type Sky = { edge: number; collapse: number };

// The sky's lower edge on screen and how far it has collapsed (0 open, 1 at the band), from the scroll position, the
// window's height and the band: the mapping af.css draws. Computed rather than read off the page, because while the
// update callback runs the scroll-driven styles still show the page before it.
function skyAt(win: HTMLElement | null): Sky {
  if (!win) return { edge: 0, collapse: 1 };
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--af-band)";
  win.parentElement!.appendChild(probe);
  const band = probe.offsetHeight;
  probe.remove();
  const h = win.offsetHeight;
  const travel = Math.max(0, h - band);
  const moved = Math.min(Math.max(window.scrollY, 0), travel);
  return { edge: h - moved, collapse: travel ? moved / travel : 1 };
}

// Whether a title can take part in a morph: a hero's while the hero is still showing (it has faded out by 45% of the
// sky's collapse), any other on screen below the sky's edge.
function shown(el: Element, sky: Sky): boolean {
  if (el.closest(".af-hero")) return sky.collapse < 0.3;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.top >= sky.edge && r.top < window.innerHeight;
}

export function usePageTransitions() {
  // Next's scroll restoration (next.config.js) turns the browser's off, which would also start a reload at the top: hand
  // it back as the page unloads, and take it again when the page shows (also on a return from the back/forward cache).
  useEffect(() => {
    const browser = () => { history.scrollRestoration = "auto"; };
    const next = () => { history.scrollRestoration = "manual"; };
    window.addEventListener("pagehide", browser);
    window.addEventListener("pageshow", next);
    return () => {
      window.removeEventListener("pagehide", browser);
      window.removeEventListener("pageshow", next);
    };
  }, []);

  useEffect(() => {
    const router = Router.router;
    if (!router || typeof document.startViewTransition !== "function") return;
    const html = document.documentElement;
    let nav: Nav | null = null;
    let click: { link: HTMLAnchorElement; at: number } | null = null;
    // the history entry on screen: a routeChangeStart under any other entry is a traversal (Back or Forward)
    let entry = history.state?.key;
    // the transition running now, and how to end it at once
    let active: { end: () => void } | null = null;

    const onClick = (e: MouseEvent) => {
      // While a transition animates, the browser sends every pointer event to <html>. A click then ends the transition
      // where it was going and goes on to what is under the pointer, so nothing is unclickable during one.
      if (active && e.target === html && e.isTrusted) {
        active.end();
        const under = document.elementFromPoint(e.clientX, e.clientY);
        if (under && under !== html) {
          e.preventDefault();
          e.stopImmediatePropagation();
          under.dispatchEvent(new MouseEvent("click", e));
        }
        return;
      }
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      click = link ? { link, at: performance.now() } : null;
    };

    const onStart = (url: string, { shallow }: { shallow: boolean }) => {
      nav?.settle();
      nav = null;
      const path = pathOf(url);
      if (shallow || reducedMotion() || path === pathOf(router.asPath)) return;
      const back = history.state?.key !== entry;
      let source: HTMLElement | null = null;
      if (back) {
        source = document.querySelector<HTMLElement>(".af-hero [data-af-morph]");
      } else if (click && performance.now() - click.at < 1000 && new URL(click.link.href).pathname === path) {
        // the title in the clicked link, or the title of the entry it belongs to ("Read the post" under a featured post)
        const own = `[data-af-morph="${CSS.escape(path)}"]`;
        source = click.link.querySelector<HTMLElement>(own) ?? click.link.closest<HTMLElement>(own) ?? click.link.closest(".af-entry")?.querySelector<HTMLElement>(own) ?? null;
      }
      click = null;
      let settle = () => {};
      const settled = new Promise<void>((resolve) => { settle = resolve; });
      nav = { url, back, source, started: false, settle, settled };
    };

    const onEnd = (url: string) => {
      entry = history.state?.key;
      if (nav && pathOf(nav.url) === pathOf(url)) {
        nav.settle();
        nav = null;
      }
    };
    const onError = (_: unknown, url: string) => onEnd(url);
    const onHash = () => { entry = history.state?.key; };

    const transition = (n: Nav, render: () => Promise<void>): Promise<void> => {
      active?.end();
      const win = document.querySelector<HTMLElement>(".af-win");
      const from = skyAt(win);
      const name = n.source && n.source.isConnected && shown(n.source, from) ? morphName(n.source.dataset.afMorph!) : null;
      if (name) n.source!.style.viewTransitionName = name;
      const fromSize = name ? parseFloat(getComputedStyle(n.source!).fontSize) : 1;
      const dir = n.back ? "af-vt-back" : "af-vt-fwd";
      html.classList.add("af-vt", dir);

      let target: HTMLElement | null = null;
      let sky: Animation | null = null;
      let ended = false;
      const end = () => {
        if (ended) return;
        ended = true;
        if (active === me) active = null;
        html.classList.remove("af-vt", dir, "af-vt-sky");
        html.style.removeProperty("--af-morph");
        sky?.cancel();
        if (target) target.style.viewTransitionName = "";
        if (n.source) n.source.style.viewTransitionName = "";
      };

      let resolveRender!: () => void;
      let rejectRender!: (e: unknown) => void;
      const rendered = new Promise<void>((resolve, reject) => { resolveRender = resolve; rejectRender = reject; });

      const vt = document.startViewTransition(async () => {
        if (n.source) n.source.style.viewTransitionName = "";
        const r = render();
        r.then(resolveRender, rejectRender);
        try {
          await r;
          // routeChangeComplete follows the render at once; the timeout only guards against waiting out the API's own
          await Promise.race([n.settled, new Promise((resolve) => setTimeout(resolve, 500))]);
          await frame();
        } catch {
          vt.skipTransition();
          return;
        }
        // the page it arrives at: the matching title, if it is on screen, takes the morph's other end
        const to = skyAt(win);
        if (name) {
          const key = CSS.escape(n.source!.dataset.afMorph!);
          const found = document.querySelector<HTMLElement>(`.af-hero [data-af-morph="${key}"]`)
            ?? Array.from(document.querySelectorAll<HTMLElement>(`.af-main [data-af-morph="${key}"]`)).find((el) => shown(el, to))
            ?? null;
          if (found && shown(found, to)) {
            target = found;
            target.style.viewTransitionName = name;
            // the two titles' type sizes: af.css scales each picture by their ratio, so the text grows or shrinks as type
            html.style.setProperty("--af-morph", String(parseFloat(getComputedStyle(target).fontSize) / fromSize));
          }
        }
        // the sky's edge moves from where it was to where the new page puts it, drawn by the live window itself (the old
        // picture of it is never shown): its height runs between the two edges with the scroll mapping held off, which at
        // either end draws exactly what the mapping draws
        if (win && Math.abs(to.edge - from.edge) >= 1) {
          html.classList.add("af-vt-sky");
          const style = getComputedStyle(html);
          sky = win.animate([{ height: `${from.edge}px` }, { height: `${to.edge}px` }], {
            duration: toMs(style.getPropertyValue("--af-vt")) || 280,
            easing: style.getPropertyValue("--af-vt-ease").trim() || "ease",
            fill: "both",
          });
          sky.finished.then(() => {
            html.classList.remove("af-vt-sky");
            sky?.cancel();
          }, () => {});
        }
      });
      const me = { end: () => { vt.skipTransition(); end(); } };
      active = me;
      vt.ready.catch(() => {});
      vt.updateCallbackDone.catch(() => {});
      vt.finished.then(end, end);
      return rendered;
    };

    const sub = router.sub;
    router.sub = ((...args: Parameters<typeof sub>) => {
      const n = nav;
      if (!n || n.started) return sub(...args);
      n.started = true;
      return transition(n, () => sub(...args));
    }) as typeof sub;

    document.addEventListener("click", onClick, true);
    Router.events.on("routeChangeStart", onStart);
    Router.events.on("routeChangeComplete", onEnd);
    Router.events.on("routeChangeError", onError);
    Router.events.on("hashChangeComplete", onHash);
    return () => {
      router.sub = sub;
      active?.end();
      document.removeEventListener("click", onClick, true);
      Router.events.off("routeChangeStart", onStart);
      Router.events.off("routeChangeComplete", onEnd);
      Router.events.off("routeChangeError", onError);
      Router.events.off("hashChangeComplete", onHash);
    };
  }, []);
}
