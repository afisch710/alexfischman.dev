import React, { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/sky";

type Choice = "system" | "light" | "dark";

function stored(): Choice {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function apply(choice: Choice) {
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  document.documentElement.classList.toggle("af-dark", dark);
}

export default function ThemeSwitch() {
  const [choice, setChoice] = useState<Choice>("system");

  useEffect(() => {
    setChoice(stored());
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const follow = () => { if (stored() === "system") apply("system"); };
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, []);

  const choose = (c: Choice) => {
    try {
      if (c === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, c);
    } catch {}
    apply(c);
    setChoice(c);
  };

  return (
    <div className="af-theme" role="group" aria-label="Theme">
      <span>Theme</span>
      {(["system", "light", "dark"] as const).map((c) => (
        <button key={c} type="button" aria-pressed={choice === c} onClick={() => choose(c)}>
          {c[0].toUpperCase() + c.slice(1)}
        </button>
      ))}
    </div>
  );
}
