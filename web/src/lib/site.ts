export const site = {
  url: "https://www.alexfischman.dev",
  title: "Alex Fischman | Founder of Smarter Weather",
  description:
    "I founded Smarter Weather in 2024 and have worked on it full-time since June 2025. Before that I spent ten years at Microsoft, where I built the prototypes that won approval for Phone Link for iPhone, then led its core feature crews.",
  email: "alex@smarterweather.com",
  github: "https://github.com/afisch710",
  linkedin: "https://www.linkedin.com/in/afischman710",
  smarterWeather: "https://smarterweather.com",
};

export function monthYear(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function fullDate(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
