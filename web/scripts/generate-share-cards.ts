// Share cards: for every page, a looping MP4 (og:video) and a JPEG (og:image) of the page's title over the sky loop.
// Runs at prebuild. A card is regenerated only when its key (its text and every input that draws it) changes.
// The text layer is drawn in system Chrome from share-card/card.html; ffmpeg composites it over share-card/sky-cirrus.mp4.
// The cards' text comes from src/lib/shareCards.ts, which Head.tsx also reads.
// Each card's URL carries a version, the first 8 hex digits of its key, written to src/data/share-cards.json (committed,
// regenerated at every prebuild like posts.json) so a changed card gets a new URL and is never served stale.
// Outputs go to public/og/ and keys to .share-cards.json, both gitignored; work files go to .share-cards-tmp/ (same
// filesystem as public/og/, outside public/ so the export never ships them), removed when the run ends.
// Exit codes: when cards are stale and ffmpeg or Chrome is missing, it prints "share cards skipped" and exits 0, or 1
// when SHARE_CARDS_REQUIRED=1 (CI and CD). Any other failure (an ffmpeg error, the font not loading, a card over its
// byte budget, the headline not set in Inter's display optical size) exits 1 whatever the flag.
import { createHash } from 'crypto';
import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { chromium, type Browser } from 'playwright-core';
import { SITE_CARDS, entryCard, postCard, type ShareCard as Card } from '../src/lib/shareCards';
import type { Post } from '../src/types/blog';
import type { Experience } from '../src/types/experience';

const MAX_MP4 = 1_000_000;
const MAX_JPG = 300_000;
// "Smarter Weather." at the title's settings (Inter 500, 100 px, -0.042em) is 706.8 px wide at Inter's display optical
// size (what the site shows) and 767.9 px at its text size; any other face or axis setting lands outside this range.
const PROBE_PX: [number, number] = [695, 720];

const web = path.join(__dirname, '..');
const dir = path.join(web, 'scripts', 'share-card');
const outDir = path.join(web, 'public', 'og');
const stateFile = path.join(web, '.share-cards.json');
const tmpDir = path.join(web, '.share-cards-tmp');
const sky = path.join(dir, 'sky-cirrus.mp4');
const template = path.join(dir, 'card.html');
// Inter's variable (opsz) files for Latin and Latin Extended, the same font the site loads.
const fontFiles = path.join(web, 'node_modules', '@fontsource-variable', 'inter', 'files');
const font = path.join(fontFiles, 'inter-latin-opsz-normal.woff2');
const fontExt = path.join(fontFiles, 'inter-latin-ext-opsz-normal.woff2');
const mark = path.join(web, 'public', 'af-navy.svg');
const versionsFile = path.join(web, 'src', 'data', 'share-cards.json');

const videoArgs = (skyPath: string, text: string, out: string) => [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', skyPath, '-i', text,
  // The text layer is converted to the sky's BT.709 limited range explicitly, so the video's colors match the still's.
  '-filter_complex',
  '[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[t];[0:v][t]overlay=format=yuv420,format=yuv420p[v]',
  '-map', '[v]',
  '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '20', '-r', '30',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
  '-movflags', '+faststart', '-an', out,
];
const stillArgs = (skyPath: string, text: string, out: string) => [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', skyPath, '-i', text,
  '-filter_complex',
  '[0:v]trim=end_frame=1,scale=in_range=tv:out_range=pc:in_color_matrix=bt709,format=gbrp[b];[1:v]format=gbrap[t];[b][t]overlay=format=gbrp,format=yuvj444p[v]',
  '-map', '[v]', '-frames:v', '1', '-q:v', '2', out,
];

// The page data the cards are made from. Unreadable data fails the run rather than reading as "no pages", which
// would remove every post's and entry's card.
function readData<T>(...parts: string[]): T[] {
  const file = path.join(web, 'src', 'data', ...parts);
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(data)) throw new Error('not a JSON array');
    return data as T[];
  } catch (e) {
    throw new Error(`cannot read ${path.relative(web, file)} (${(e as Error).message}); run the prebuild data scripts first`);
  }
}

function cards(): Card[] {
  const posts = readData<Post>('posts.json');
  const entries = readData<Experience>('experience.json');
  // A draft has no card; a post or entry with its own image keeps it and gets no card.
  return [
    ...Object.values(SITE_CARDS),
    ...posts.filter((p) => !p.draft && !p.ogImage).map(postCard),
    ...entries.filter((e) => !e.ogImage).map(entryCard),
  ];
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

  // Every input that draws a card is part of its key, and nothing that depends on the machine (no absolute paths), so
  // the same card has the same key, and URL version, locally, in CI and in CD.
  const inputs = sha256(
    fs.readFileSync(template), fs.readFileSync(font), fs.readFileSync(fontExt), fs.readFileSync(mark), fs.readFileSync(sky),
    fs.readFileSync(__filename), JSON.stringify([videoArgs('SKY', 'TEXT', 'OUT'), stillArgs('SKY', 'TEXT', 'OUT')]),
  );
  const keyOf = (c: Card) => sha256(inputs, JSON.stringify(c));

  // The URL versions, written whether or not the cards themselves are rendered in this run.
  const versions = JSON.stringify(Object.fromEntries(all.map((c) => [c.key, keyOf(c).slice(0, 8)])), null, 2) + '\n';
  const before = fs.existsSync(versionsFile) ? fs.readFileSync(versionsFile, 'utf8') : '';
  if (versions !== before) fs.writeFileSync(versionsFile, versions);
  const fileOf = (c: Card, ext: string) => path.join(outDir, `${c.key}.${ext}`);

  // Remove outputs that belong to no card.
  // A missing or unreadable key file only means every card is checked again.
  let state: Record<string, string> = {};
  try {
    state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  } catch {
    state = {};
  }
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

  const tmp = tmpDir;
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  const errors: string[] = [];
  let generated = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
    const html = fs.readFileSync(template, 'utf8')
      .replace('__FONT__', 'data:font/woff2;base64,' + fs.readFileSync(font).toString('base64'))
      .replace('__FONT_EXT__', 'data:font/woff2;base64,' + fs.readFileSync(fontExt).toString('base64'))
      .replace('__MARK__', 'data:image/svg+xml;base64,' + fs.readFileSync(mark).toString('base64'));
    await page.setContent(html);
    for (const c of stale) {
      const drawn = await page.evaluate((card) => (window as unknown as {
        renderCard: (c: { section?: string; title: string; meta: string[] }) => Promise<{ size: number; lines: number; probe: number; font: boolean }>;
      }).renderCard(card), { section: c.section, title: c.title, meta: c.meta });
      if (!drawn.font) throw new Error(`${c.key}: Inter did not load in the text layer`);
      if (drawn.probe < PROBE_PX[0] || drawn.probe > PROBE_PX[1]) {
        throw new Error(`${c.key}: the headline type is not Inter Display (probe ${drawn.probe.toFixed(1)} px, expected ${PROBE_PX[0]}-${PROBE_PX[1]})`);
      }
      const text = path.join(tmp, 'text.png');
      await page.screenshot({ path: text, omitBackground: true });

      const mp4 = path.join(tmp, 'card.mp4');
      const jpg = path.join(tmp, 'card.jpg');
      ffmpeg(videoArgs(sky, text, mp4));
      ffmpeg(stillArgs(sky, text, jpg));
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
