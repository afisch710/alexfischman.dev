// The RSS 2.0 feed of the published posts, newest first, at public/rss.xml (gitignored, like sitemap.xml). Runs at
// prebuild after generate-posts.ts. Every page's head links it (components/common/Head.tsx) under the channel's title.
import fs from 'fs';
import path from 'path';
import { pageUrl, site } from '../src/lib/site';
import type { Post } from '../src/types/blog';

const TITLE = 'Alex Fischman';
const DESCRIPTION = 'Writing by Alex Fischman on building software and the projects along the way.';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// RFC 822 (as RSS 2.0 asks), e.g. "Wed, 02 Dec 2026 15:00:00 GMT".
function rfc822(date: string | Date): string {
  return new Date(date).toUTCString();
}

function generateRss() {
  const web = path.join(__dirname, '..');
  const posts: Post[] = JSON.parse(fs.readFileSync(path.join(web, 'src', 'data', 'posts.json'), 'utf-8'));
  const published = posts
    .filter((post) => !post.draft)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const items = published.map((post) => {
    const link = escapeXml(pageUrl(`/blog/${post.slug}`));
    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(post.date)}</pubDate>
      <description>${escapeXml(post.description)}</description>
      <dc:creator>${escapeXml(TITLE)}</dc:creator>
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(TITLE)}</title>
    <link>${escapeXml(pageUrl('/blog'))}</link>
    <description>${escapeXml(DESCRIPTION)}</description>
    <language>en-us</language>
    <lastBuildDate>${rfc822(new Date())}</lastBuildDate>
    <atom:link href="${escapeXml(`${site.url}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`;

  fs.writeFileSync(path.join(web, 'public', 'rss.xml'), xml);
  console.log(`✅ RSS feed generated with ${published.length} posts`);
}

generateRss();
