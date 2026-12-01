export const site = {
  url: "https://www.alexfischman.dev",
  title: "Alex Fischman | Founder of Smarter Weather",
  description:
    "I founded Smarter Weather in 2024 and have worked on it full-time since June 2025. Before that I spent ten years at Microsoft, where I built the prototypes that won approval for Phone Link for iPhone, then led its core feature crews.",
  email: "alex@smarterweather.com",
  github: "https://github.com/afisch710",
  linkedin: "https://www.linkedin.com/in/afischman710",
  x: "https://x.com/alex_fischman",
  smarterWeather: "https://smarterweather.com",
};

// A page's final URL: the origin, the path and the trailing slash the export serves every page at (trailingSlash), so
// canonical, og:url, structured data, the sitemap and the feed never name a URL that redirects. "/" is the root.
export function pageUrl(path: string = "/"): string {
  const trimmed = path.replace(/^\/+|\/+$/g, "");
  return trimmed ? `${site.url}/${trimmed}/` : `${site.url}/`;
}

export function monthYear(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function fullDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
