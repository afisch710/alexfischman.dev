import React from "react";
import ThemeSwitch from "./ThemeSwitch";
import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="af-foot">
      <nav aria-label="Elsewhere">
        <a href={site.github} rel="noopener noreferrer">GitHub</a>
        <a href={site.linkedin} rel="noopener noreferrer">LinkedIn</a>
        <a href={site.x} rel="noopener noreferrer">X</a>
        <a href={`mailto:${site.email}`}>Email</a>
        <a href={site.smarterWeather} rel="noopener noreferrer">Smarter Weather</a>
        <button type="button" className="af-foot-link" onClick={() => window.dispatchEvent(new CustomEvent("openPrivacyModal"))}>
          Privacy
        </button>
      </nav>
      <ThemeSwitch />
      <span className="af-foot-copy">&copy; {new Date().getFullYear()} Alex Fischman</span>
    </footer>
  );
}
