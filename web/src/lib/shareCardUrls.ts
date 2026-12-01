import versions from '../data/share-cards.json';

// Each card's URL version (the first 8 hex digits of the key scripts/generate-share-cards.ts renders it from), so a
// changed card gets a new URL that no CDN edge or social app has cached, and an unchanged card keeps its URL.
const VERSIONS: Record<string, string> = versions;

function cardUrl(key: string, ext: 'jpg' | 'mp4'): string {
  const version = VERSIONS[key];
  if (version) return `/og/${key}.${ext}?v=${version}`;
  // At build, a card with no version fails under SHARE_CARDS_REQUIRED=1 (CI and CD); otherwise it is unversioned.
  if (process.env.SHARE_CARDS_REQUIRED === '1') {
    throw new Error(`share card "${key}" has no version in src/data/share-cards.json; run yarn prebuild`);
  }
  return `/og/${key}.${ext}`;
}

export function shareCardImage(key: string): string {
  return cardUrl(key, 'jpg');
}

export function shareCardVideo(key: string): string {
  return cardUrl(key, 'mp4');
}
