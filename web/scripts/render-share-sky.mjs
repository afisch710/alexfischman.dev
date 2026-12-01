// Renders the text-free sky loop behind every share card: scripts/share-card/sky-cirrus.mp4 (committed).
// Local only, re-run when the sky's look changes. Needs the live sky runtime (scripts/fetch-sky-live.mjs),
// Google Chrome and ffmpeg. The sky is stepped on Playwright's paused clock, so every run draws the same frames.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const SPEED = 4; // renderer frames per loop frame: the sky at 4x
const LOOP = 240; // loop frames, 8 s at 30 fps
const FADE = 45; // frames crossfaded from the loop's end into its start
const STEP_MS = 32; // one renderer frame on the paused clock
const CRF = 14;
const MAX_BYTES = 2_000_000;

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(web, 'scripts', 'share-card', 'sky-cirrus.mp4');
const { version } = JSON.parse(fs.readFileSync(path.join(web, 'sky-live.json'), 'utf8'));
const runtime = path.join(web, 'public', 'sky-live', version);

function fail(message) {
  console.error(`render-share-sky: ${message}`);
  process.exit(1);
}

if (!fs.existsSync(path.join(runtime, 'index.mjs'))) fail(`no live sky runtime at public/sky-live/${version}/; run scripts/fetch-sky-live.mjs first`);
try {
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
} catch {
  fail('ffmpeg is not on PATH');
}

const page = fs.readFileSync(path.join(web, 'scripts', 'share-card', 'sky.html'));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
    return;
  }
  const m = /^\/sky-live\/([\w.-]+)$/.exec(url.pathname);
  const file = m && path.join(runtime, m[1]);
  if (!file || !types[path.extname(file)] || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] }).end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

const frames = fs.mkdtempSync(path.join(os.tmpdir(), 'share-sky-'));
const errors = [];
const started = Date.now();
let browser;
let failure;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true }).catch((err) => {
    throw new Error(`Google Chrome is not available (${err.message.split('\n')[0]})`);
  });
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const tab = await context.newPage();
  tab.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  tab.on('pageerror', (err) => errors.push(`page: ${err.message}`));
  const check = () => { if (errors.length) throw new Error(errors.join('\n')); };

  await tab.clock.install({ time: new Date('2026-06-21T17:36:00Z') });
  await tab.clock.pauseAt(new Date('2026-06-21T17:36:01Z'));
  await tab.goto(origin + '/');
  await tab.waitForFunction(() => window.__ready === true);
  check();
  if (!(await tab.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) throw new Error('WebGL2 is not available in this Chrome');

  const until = Date.now() + 30_000;
  while (!(await tab.evaluate(() => document.querySelector('.pic').hasAttribute('data-live')))) {
    check();
    if (Date.now() > until) throw new Error('the live sky did not start within 30 s');
    await tab.clock.runFor(STEP_MS);
    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  const seen = new Set();
  for (let i = 0; i < LOOP + FADE; i++) {
    const png = await tab.screenshot();
    const hash = createHash('sha256').update(png).digest('hex');
    if (seen.has(hash)) throw new Error(`frame ${i} repeats an earlier frame; the sky is not advancing one step per capture`);
    seen.add(hash);
    fs.writeFileSync(path.join(frames, `f${String(i).padStart(4, '0')}.png`), png);
    for (let k = 0; k < SPEED; k++) await tab.clock.runFor(STEP_MS);
  }
  check();
} catch (err) {
  failure = err.message;
} finally {
  await browser?.close();
  server.close();
}
if (failure) {
  fs.rmSync(frames, { recursive: true, force: true });
  fail(failure);
}
console.log(`render-share-sky: captured ${LOOP + FADE} frames in ${((Date.now() - started) / 1000).toFixed(1)} s`);

// The loop starts on a clean frame (FADE) and its last FADE frames crossfade the capture's tail into its head,
// so it ends one step before it starts and also reads well in a player that does not loop.
const filter = [
  '[0:v]split=3[a][b][c]',
  `[a]trim=start_frame=${FADE}:end_frame=${LOOP},setpts=PTS-STARTPTS[body]`,
  `[b]trim=start_frame=${LOOP}:end_frame=${LOOP + FADE},setpts=PTS-STARTPTS[tail]`,
  `[c]trim=start_frame=0:end_frame=${FADE},setpts=PTS-STARTPTS[head]`,
  `[tail][head]xfade=transition=fade:duration=${FADE / 30}:offset=0[xf]`,
  '[body][xf]concat=n=2:v=1[cat]',
  '[cat]scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p[v]',
].join(';');
const encoded = path.join(frames, 'sky-cirrus.mp4');
try {
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-framerate', '30', '-i', path.join(frames, 'f%04d.png'),
    '-filter_complex', filter, '-map', '[v]',
    '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', String(CRF), '-r', '30',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-movflags', '+faststart', '-an', encoded,
  ], { stdio: 'inherit' });
} catch {
  fs.rmSync(frames, { recursive: true, force: true });
  fail('ffmpeg failed to encode the loop');
}
const bytes = fs.statSync(encoded).size;
if (bytes > MAX_BYTES) {
  fs.rmSync(frames, { recursive: true, force: true });
  fail(`the loop is ${bytes} bytes, over the ${MAX_BYTES}-byte budget`);
}
fs.copyFileSync(encoded, out);
fs.rmSync(frames, { recursive: true, force: true });
console.log(`render-share-sky: ${path.relative(web, out)}, ${bytes} bytes`);
