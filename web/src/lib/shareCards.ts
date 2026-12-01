// The text of every page's share card, used both by scripts/generate-share-cards.ts (which draws the cards) and by
// components/common/Head.tsx (which names them and writes their alt text), so the two cannot disagree.
// Relative imports only: the generator runs this file under ts-node, which does not resolve the "@/" alias.
import { fullDate } from './site';
import { calculateReadingTime, formatReadingTime } from './readingTime';
import { groupOf } from './work';
import type { Post } from '../types/blog';
import type { Experience } from '../types/experience';

export interface ShareCard {
  // The card's path under /og/: "home", "about", "writing", "work", "blog/<slug>" or "experience/<slug>".
  key: string;
  // The mark's "/ Writing" (or Work, About); none on the home card.
  section?: string;
  // A "\n" is a forced break.
  title: string;
  // The first part is set in ink, the rest in the quiet color, joined by " · ".
  meta: string[];
}

const AUTHOR = 'Alex Fischman';

// The site's own pages. A page with no card of its own (home, 404, a draft post) shares the home card.
// Copy confirmed by the founder.
export const SITE_CARDS = {
  home: { key: 'home', title: "I'm building\nSmarter Weather.", meta: ['Alex Fischman, founder'] },
  about: { key: 'about', section: 'About', title: 'Alex Fischman', meta: ['Founder of Smarter Weather'] },
  writing: { key: 'writing', section: 'Writing', title: 'Writing', meta: [AUTHOR, 'building a company with AI agents'] },
  work: { key: 'work', section: 'Work', title: 'Work', meta: [AUTHOR, 'Smarter Weather and ten years at Microsoft'] },
} satisfies Record<string, ShareCard>;

// A post's card: its title, date and reading time, as the post page shows them.
export function postCard(post: Pick<Post, 'slug' | 'title' | 'date' | 'body'>): ShareCard {
  return {
    key: `blog/${post.slug}`,
    section: 'Writing',
    title: post.title,
    meta: [AUTHOR, fullDate(post.date), formatReadingTime(calculateReadingTime(post.body))],
  };
}

// A work entry's card: its title, organization and group (when it differs), as the work page shows them.
export function entryCard(entry: Experience): ShareCard {
  const group = groupOf(entry);
  const org = group?.org ?? entry.company;
  return {
    key: `experience/${entry.slug}`,
    section: 'Work',
    title: entry.title,
    meta: group && group.title !== group.org ? [AUTHOR, org, group.title] : [AUTHOR, org],
  };
}

export function shareCardImage(key: string): string {
  return `/og/${key}.jpg`;
}

export function shareCardVideo(key: string): string {
  return `/og/${key}.mp4`;
}

// The card's alt text: what is written on it, then the sky.
export function shareCardAlt(card: ShareCard): string {
  return `${card.title.replace(/\s*\n\s*/g, ' ')} — ${card.meta.join(' · ')}, over a sky of drifting cirrus clouds`;
}
