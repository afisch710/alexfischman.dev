import type { Experience } from '@/types/experience';

export interface WorkGroup {
  id: string;
  org: string;
  title: string;
  items: Experience[];
}

// The Work page's groups: by organization, newest first, and within Microsoft by product; side projects last.
const groups: { id: string; org: string; title: string; match: (e: Experience) => boolean }[] = [
  { id: 'smarter-weather', org: 'Smarter Weather', title: 'Smarter Weather', match: (e) => e.company.replace(/\s/g, '') === 'SmarterWeather' },
  { id: 'phone-link-for-iphone', org: 'Microsoft', title: 'Phone Link for iPhone', match: (e) => e.team === 'Phone Link iOS' },
  { id: 'phone-link', org: 'Microsoft', title: 'Phone Link', match: (e) => e.team === 'Phone Link' },
  { id: 'windows', org: 'Microsoft', title: 'Windows', match: (e) => e.team === 'Windows' },
  { id: 'windows-phone', org: 'Microsoft', title: 'Windows Phone', match: (e) => e.team === 'Windows Phone' },
  { id: 'projects', org: 'Personal', title: 'Side projects', match: (e) => e.company === 'Personal' },
];

export function groupWork(experiences: Experience[]): WorkGroup[] {
  const sorted = [...experiences].sort((a, b) => a.priority - b.priority);
  const out = groups.map(({ match, ...g }) => ({ ...g, items: sorted.filter(match) }));
  const rest = sorted.filter((e) => !groups.some((g) => g.match(e)));
  if (rest.length) out.push({ id: 'other', org: 'Other', title: 'Other work', items: rest });
  return out.filter((g) => g.items.length > 0);
}

export function groupOf(experience: Experience): WorkGroup | undefined {
  return groupWork([experience])[0];
}

export function firstSentence(text: string): string {
  const m = /^(.+?[.!?])(\s|$)/.exec(text.trim());
  return m ? m[1] : text;
}
