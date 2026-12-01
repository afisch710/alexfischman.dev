// Share cards: for every page, a looping MP4 (og:video) and a JPEG (og:image) of the page's title over the sky loop.
// Runs at prebuild. A card is regenerated only when its key (its text and every input that draws it) changes.
// The text layer is drawn in system Chrome from share-card/card.html; ffmpeg composites it over share-card/sky-cirrus.mp4.
// Outputs go to public/og/ and keys to .share-cards.json, both gitignored.
// Without Chrome or ffmpeg it skips (exit 0), or fails when SHARE_CARDS_REQUIRED=1 (CI and CD).
import { createHash } from 'crypto';
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { chromium, type Browser } from 'playwright-core';
import { fullDate } from '../src/lib/site';
import { calculateReadingTime, formatReadingTime } from '../src/lib/readingTime';
import { groupOf } from '../src/lib/work';
import type { Post } from '../src/types/blog';
import type { Experience } from '../src/types/experience';

interface Card {
  key: string;
  section?: string;
  title: string;
  meta: string[];
}

const AUTHOR = 'Alex Fischman';

// The site's own pages. A page with no card of its own (home, 404) shares "home". Copy confirmed by the founder.
const SITE_CARDS: Card[] = [
  { key: 'home', title: "I'm building\nSmarter Weather.", meta: ['Alex Fischman, founder'] },
  { key: 'about', section: 'About', title: 'Alex Fischman', meta: ['Founder of Smarter Weather'] },
  { key: 'writing', section: 'Writing', title: 'Writing', meta: [AUTHOR, 'building a company with AI agents'] },
  { key: 'work', section: 'Work', title: 'Work', meta: [AUTHOR, 'Smarter Weather and ten years at Microsoft'] },
];

const MAX_MP4 = 1_000_000;
const MAX_JPG = 300_000;

const web = path.join(__dirname, '..');
const dir = path.join(web, 'scripts', 'share-card');
const outDir = path.join(web, 'public', 'og');
const stateFile = path.join(web, '.share-cards.json');
const sky = path.join(dir, 'sky-cirrus.mp4');
const template = path.join(dir, 'card.html');
const font = path.join(web, 'node_modules', '@fontsource-variable', 'inter', 'files', 'inter-latin-opsz-normal.woff2');
const mark = path.join(web, 'public', 'af-navy.svg');

const videoArgs = (text: string, out: string) => [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', sky, '-i', text,
  '-filter_complex', '[0:v][1:v]overlay=format=auto,format=yuv420p[v]', '-map', '[v]',
  '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20', '-r', '30',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-movflags', '+faststart', '-an', out,
];
const stillArgs = (text: string, out: string) => [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', sky, '-i', text,
  '-filter_complex',
  '[0:v]trim=end_frame=1,scale=in_range=tv:out_range=pc:in_color_matrix=bt709,format=gbrp[b];[1:v]format=gbrap[t];[b][t]overlay=format=gbrp,format=yuvj444p[v]',
  '-map', '[v]', '-frames:v', '1', '-q:v', '2', out,
];

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function cards(): Card[] {
  const posts = readJson<Post[]>(path.join(web, 'src', 'data', 'posts.json'), []);
  const entries = readJson<Experience[]>(path.join(web, 'src', 'data', 'experience.json'), []);
  const out = [...SITE_CARDS];
  // A post or entry with its own image keeps it and gets no card.
  for (const post of posts) {
    if (post.draft || post.ogImage) continue;
    out.push({
      key: `blog/${post.slug}`,
      section: 'Writing',
      title: post.title,
      meta: [AUTHOR, fullDate(post.date), formatReadingTime(calculateReadingTime(post.body))],
    });
  }
  for (const entry of entries) {
    if (entry.ogImage) continue;
    const group = groupOf(entry);
    const org = group?.org ?? entry.company;
    out.push({
      key: `experience/${entry.slug}`,
      section: 'Work',
      title: entry.title,
      meta: group && group.title !== group.org ? [AUTHOR, org, group.title] : [AUTHOR, org],
    });
  }
  return out;
}

function sha256(...parts: (string | Buffer)[]): string {
  const h = createHash('sha256');
  for (const p of parts) h.update(p);
  return h.digest('hex');
}

function filesUnder(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(root, d.name);
    return d.isDirectory() ? filesUnder(p) : [p];
  });
}

function removeEmptyDirs(root: string): void {
  if (!fs.existsSync(root)) return;
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const p = path.join(root, d.name);
    removeEmptyDirs(p);
    if (fs.readdirSync(p).length === 0) fs.rmdirSync(p);
  }
}

function ffmpeg(args: string[]): void {
  const r = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error(`ffmpeg failed: ${(r.error?.message ?? r.stderr).trim()}`);
}

async function main(): Promise<number> {
  const started = Date.now();
  const required = process.env.SHARE_CARDS_REQUIRED === '1';
  const all = cards();

  // Every input that draws a card is part of its key.
  const inputs = sha256(
    fs.readFileSync(template), fs.readFileSync(font), fs.readFileSync(mark), fs.readFileSync(sky),
    fs.readFileSync(__filename), JSON.stringify([videoArgs('TEXT', 'OUT'), stillArgs('TEXT', 'OUT')]),
  );
  const keyOf = (c: Card) => sha256(inputs, JSON.stringify(c));
  const fileOf = (c: Card, ext: string) => path.join(outDir, `${c.key}.${ext}`);

  // Remove outputs that belong to no card.
  const state = readJson<Record<string, string>>(stateFile, {});
  const wanted = new Set(all.flatMap((c) => [fileOf(c, 'jpg'), fileOf(c, 'mp4')]));
  const removed = new Set<string>();
  for (const f of filesUnder(outDir)) {
    if (wanted.has(f)) continue;
    fs.rmSync(f);
    removed.add(path.relative(outDir, f).replace(/\.[^.]+$/, ''));
  }
  removeEmptyDirs(outDir);
  const keys = new Set(all.map((c) => c.key));
  for (const k of Object.keys(state)) if (!keys.has(k)) delete state[k];

  const stale = all.filter((c) => !(state[c.key] === keyOf(c) && fs.existsSync(fileOf(c, 'jpg')) && fs.existsSync(fileOf(c, 'mp4'))));
  const summary = (generated: number) =>
    `share cards: ${generated} generated, ${all.length - stale.length} current, ${removed.size} removed, ${((Date.now() - started) / 1000).toFixed(1)} s`;
  const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
  save();
  if (stale.length === 0) {
    console.log(summary(0));
    return 0;
  }

  const skip = (reason: string) => {
    console.log(`share cards skipped: ${reason}`);
    return required ? 1 : 0;
  };
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (probe.error || probe.status !== 0) return skip('ffmpeg is not on PATH');
  let browser: Browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) {
    return skip(`Google Chrome is not available (${String((e as Error).message).split('\n')[0]})`);
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'share-cards-'));
  const errors: string[] = [];
  let generated = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    const html = fs.readFileSync(template, 'utf8')
      .replace('__FONT__', 'data:font/woff2;base64,' + fs.readFileSync(font).toString('base64'))
      .replace('__MARK__', 'data:image/svg+xml;base64,' + fs.readFileSync(mark).toString('base64'));
    await page.setContent(html);
    for (const c of stale) {
      const drawn = await page.evaluate((card) => (window as unknown as {
        renderCard: (c: { section?: string; title: string; meta: string[] }) => Promise<{ size: number; lines: number; font: boolean }>;
      }).renderCard(card), { section: c.section, title: c.title, meta: c.meta });
      if (!drawn.font) throw new Error(`${c.key}: Inter did not load in the text layer`);
      const text = path.join(tmp, 'text.png');
      await page.screenshot({ path: text, omitBackground: true });

      const mp4 = path.join(tmp, 'card.mp4');
      const jpg = path.join(tmp, 'card.jpg');
      ffmpeg(videoArgs(text, mp4));
      ffmpeg(stillArgs(text, jpg));
      const over = [
        fs.statSync(mp4).size > MAX_MP4 && `${c.key}.mp4 is ${fs.statSync(mp4).size} bytes, over ${MAX_MP4}`,
        fs.statSync(jpg).size > MAX_JPG && `${c.key}.jpg is ${fs.statSync(jpg).size} bytes, over ${MAX_JPG}`,
      ].filter((x): x is string => typeof x === 'string');
      if (over.length) {
        errors.push(...over);
        continue;
      }
      fs.mkdirSync(path.dirname(fileOf(c, 'mp4')), { recursive: true });
      fs.renameSync(mp4, fileOf(c, 'mp4'));
      fs.renameSync(jpg, fileOf(c, 'jpg'));
      state[c.key] = keyOf(c);
      save();
      generated++;
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  for (const e of errors) console.error(`share cards: ${e}`);
  console.log(summary(generated));
  return errors.length ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(`share cards failed: ${(e as Error).message}`);
    process.exit(1);
  },
);
