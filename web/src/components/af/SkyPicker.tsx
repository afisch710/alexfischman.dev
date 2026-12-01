import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { SCENES, getSky, setSky, type Scene, type SkyState } from "@/lib/sky";

const DEVELOPERS = "https://developers.smarterweather.com";
const ACKNOWLEDGEMENTS = "https://smarterweather.com/acknowledgements";

const MESSAGES = {
  waiting: "Looking up the sky",
  "outside-coverage": "Smarter Weather covers the 50 US states and DC.",
  "not-found": "No US place matches that.",
  unavailable: "The weather is unavailable right now.",
  location: "Location is off for this site. Try a city or ZIP.",
  noFix: "Couldn't get your location. Try a city or ZIP.",
  empty: "Type a US city or ZIP.",
};

// A typed place as the endpoint takes it: lowercase words without accents, joined by hyphens, at most eight words and 64 characters.
function slug(text: string): string {
  return text
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .split("-").slice(0, 8).join("-")
    .slice(0, 64)
    .replace(/-+$/, "");
}

// The hero's sky note, as a disclosure: pick a scene, use your location, or look up a US place.
export default function SkyPicker() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<SkyState>({ src: "today" });
  const [scene, setScene] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const attempt = useRef(0);
  const panelId = useId();
  const router = useRouter();

  // Ends any location or place lookup in flight: a later position or answer then changes nothing.
  const cancel = useCallback(() => {
    attempt.current++;
    request.current?.abort();
    request.current = null;
  }, []);

  useLayoutEffect(() => setState(getSky()), []);
  useEffect(() => cancel, [cancel]);
  // However the panel closes (a choice, Escape, a press outside, scrolling away), its lookup ends with it.
  useEffect(() => {
    if (!open) cancel();
  }, [open, cancel]);

  const close = (focus: boolean) => {
    setOpen(false);
    if (focus) button.current?.focus();
  };

  // The panel opens upward inside the sky; on a short sky it scrolls rather than run under the header.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    const fit = () => {
      const header = document.querySelector(".af-hdr")?.getBoundingClientRect().bottom ?? 0;
      const foot = el.parentElement?.closest(".af-hero-foot")?.getBoundingClientRect().top ?? 0;
      el.style.maxHeight = `${Math.max(120, foot - 8 - header - 8)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  // While open: a press outside closes it, and so does scrolling the hero out of sight.
  useEffect(() => {
    if (!open) return;
    const hero = root.current?.closest<HTMLElement>(".af-hero");
    const press = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    // Checked in the next frame: during a scroll event the scroll-driven fade has not caught up with the new position yet.
    let frame = 0;
    const scroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (hero && getComputedStyle(hero).visibility === "hidden") setOpen(false);
      });
    };
    document.addEventListener("pointerdown", press);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", press);
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  // Any change of sky drops a ?sky= from the URL, through the router so its history entry drops it too:
  // a reload, a share or browser Back never brings the old scene back.
  const show = (next: Scene, src: SkyState["src"], place?: string, notice?: string) => {
    cancel();
    const url = new URL(window.location.href);
    if (url.searchParams.has("sky")) {
      url.searchParams.delete("sky");
      router.replace(url.pathname + url.search + url.hash, undefined, { shallow: true, scroll: false });
    }
    setSky(next, src, place, notice);
    setState(getSky());
    setStatus("");
    close(true);
  };

  const lookUp = async (params: string) => {
    cancel();
    const token = attempt.current;
    const current = () => token === attempt.current;
    const ctrl = new AbortController();
    request.current = ctrl;
    setStatus(MESSAGES.waiting);
    try {
      let res = await fetch(`/api/sky?${params}`, { signal: ctrl.signal });
      // One retry when the function is throttled (a 429: it runs one instance at a time). A 503 is the endpoint's own
      // answer (no key, its budget spent, the platform down) and is never retried.
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 600));
        if (!current()) return;
        res = await fetch(`/api/sky?${params}`, { signal: ctrl.signal });
      }
      const body = await res.json().catch(() => ({}));
      if (!current()) return;
      if (res.ok && (SCENES as readonly string[]).includes(body.scene)) {
        show(body.scene, "place", String(body.place || ""), typeof body.notice === "string" ? body.notice : undefined);
      } else if (body.error === "outside-coverage" || body.error === "not-found") {
        setStatus(MESSAGES[body.error as "outside-coverage" | "not-found"]);
      } else {
        setStatus(MESSAGES.unavailable);
      }
    } catch {
      if (current()) setStatus(MESSAGES.unavailable);
    }
  };

  const locate = () => {
    cancel();
    if (!navigator.geolocation) return setStatus(MESSAGES.location);
    const token = attempt.current;
    setStatus(MESSAGES.waiting);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (token === attempt.current) lookUp(`lat=${pos.coords.latitude.toFixed(1)}&lon=${pos.coords.longitude.toFixed(1)}`);
      },
      (err) => {
        if (token === attempt.current) setStatus(err.code === err.PERMISSION_DENIED ? MESSAGES.location : MESSAGES.noFix);
      },
      { maximumAge: 600000, timeout: 8000 },
    );
  };

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const q = slug(query);
    if (q) return lookUp(`q=${q}`);
    cancel();
    setStatus(MESSAGES.empty);
  };

  const back = () => {
    const today = document.documentElement.getAttribute("data-scene-today");
    show((SCENES as readonly string[]).includes(today ?? "") ? (today as Scene) : "cirrus", "today");
  };

  const toggle = () => {
    if (!open) {
      setScene(document.documentElement.getAttribute("data-scene"));
      setState(getSky());
      setStatus("");
    }
    setOpen(!open);
  };

  const place = state.src === "place" ? state : null;

  return (
    <div
      className="af-sky-pick"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close(true);
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className="af-sky-note"
        aria-expanded={open}
        aria-controls={panelId}
        title="Change the sky"
        onClick={toggle}
      >
        <span className="af-sky-src">{place && (place.place ? `Sky over ${place.place}` : "Sky")}</span> <span className="af-sky-scene" />
      </button>
      <div id={panelId} ref={panel} className="af-sky-panel" role="group" aria-label="Change the sky" hidden={!open}>
        <div className="af-sky-scenes">
          {SCENES.map((id) => (
            <button key={id} type="button" aria-pressed={scene === id} onClick={() => show(id, "pick")}>
              {id}
            </button>
          ))}
        </div>
        <div className="af-sky-actions">
          <button type="button" className="af-sky-action" onClick={locate}>Use my location</button>
          {state.src !== "today" && (
            <button type="button" className="af-sky-action" onClick={back}>Back to today&apos;s sky</button>
          )}
        </div>
        <form className="af-sky-search" onSubmit={search} role="search">
          <label htmlFor={`${panelId}-q`}>City or ZIP</label>
          <div>
            <input
              id={`${panelId}-q`}
              type="search"
              maxLength={64}
              autoComplete="off"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">Show</button>
          </div>
        </form>
        <p className="af-sky-status" role="status">{status}</p>
        <p className="af-sky-foot">
          Location and place skies come from the{" "}
          <a href={DEVELOPERS}>Smarter Weather developer platform</a> (US only). Advisory, not a substitute for
          official warnings.
        </p>
      </div>
      {place && (
        <p className="af-sky-credit">
          {place.notice && <span>{place.notice} </span>}
          <a href={ACKNOWLEDGEMENTS}>Acknowledgements</a> <a href={DEVELOPERS}>via Smarter Weather</a>
        </p>
      )}
    </div>
  );
}
