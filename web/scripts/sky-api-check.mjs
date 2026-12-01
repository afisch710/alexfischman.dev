// Checks the /api/sky handler inlined in cloudformation.yaml.
//   node scripts/sky-api-check.mjs          offline, fetch stubbed
//   node scripts/sky-api-check.mjs --live   four real calls; needs the handler's key variable in the environment
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const LIMIT = 4096;
// The handler's key, read from the environment and never printed.
const KEY = 'SMARTERWEATHER_API_KEY';
const template = readFileSync(new URL('../cloudformation.yaml', import.meta.url), 'utf8').split('\n');
const start = template.findIndex((l) => /^\s*ZipFile: \|\s*$/.test(l));
if (start < 0) throw new Error('no ZipFile block in cloudformation.yaml');
const outer = template[start].search(/\S/);
const block = [];
for (const line of template.slice(start + 1)) {
  if (line.trim() && line.search(/\S/) <= outer) break;
  block.push(line);
}
while (block.length && !block[block.length - 1].trim()) block.pop();
const indent = Math.min(...block.filter((l) => l.trim()).map((l) => l.search(/\S/)));
const code = block.map((l) => l.slice(indent)).join('\n') + '\n';
if (code.length > LIMIT) throw new Error(`inline handler is ${code.length} characters, over ${LIMIT}`);

const dir = mkdtempSync(join(tmpdir(), 'sky-api-'));
const file = join(dir, 'index.cjs');
writeFileSync(file, code);
const require = createRequire(import.meta.url);
// A fresh copy of the module, so its hourly count and 429 block start clean.
const load = () => {
  delete require.cache[file];
  return require(file);
};
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));

const event = (query, path = '/api/sky') => ({ rawPath: path, queryStringParameters: query });
const parse = (res) => ({ ...res, json: JSON.parse(res.body), cache: res.headers['cache-control'] });

if (process.argv.includes('--live')) {
  const key = process.env[KEY];
  if (!key) throw new Error(`--live needs ${KEY} in the environment`);
  const { handler } = load();
  const cases = [
    [{ lat: '41.9', lon: '-87.6' }, (j) => j.scene && j.place === 'Chicago, IL' && j.notice],
    [{ q: 'boulder-co' }, (j) => j.scene && j.place === 'Boulder, CO' && j.notice],
    [{ lat: '43.7', lon: '-79.4' }, (j) => j.error === 'outside-coverage'],
    [{ q: 'zzqxv-nowhere' }, (j) => j.error === 'not-found'],
  ];
  let failed = 0;
  for (const [query, ok] of cases) {
    const res = await handler(event(query));
    if (res.body.includes(key)) throw new Error('the answer contains the API key');
    const pass = res.statusCode === 200 && ok(JSON.parse(res.body));
    if (!pass) failed++;
    console.log(`${pass ? 'ok  ' : 'FAIL'} ${new URLSearchParams(query)} -> ${res.statusCode} ${res.headers['cache-control']} ${res.body}`);
  }
  if (failed) process.exit(1);
  console.log(`sky api live: ${cases.length} checks ok`);
  process.exit(0);
}

let checks = 0;
const check = (name, fn) => {
  try {
    fn();
    checks++;
  } catch (err) {
    console.error(`FAIL ${name}`);
    throw err;
  }
};

// Upstream stub: each test sets `next` to a function of the requested URL.
let calls = [];
let next = () => { throw new Error('unexpected upstream call'); };
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), init });
  return next(String(url));
};
const upstream = (status, body, headers = {}) => () =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const weather = (current, location = { name: 'Chicago', region: 'IL' }, cache = 'private, max-age=60, stale-while-revalidate=30') =>
  upstream(200, { location, current, attribution: { notice: 'N' } }, cache ? { 'cache-control': cache } : {});
const problem = (status, type) => upstream(status, { type: `https://developers.smarterweather.com/problems/${type}`, status });

const realNow = Date.now;
let now = Date.UTC(2026, 10, 30, 12, 0, 0);
Date.now = () => now;
process.env[KEY] = 'test-key';
const quiet = console.log;
console.log = () => {};

let mod = load();
const call = async (query, path) => parse(await mod.handler(event(query, path)));

// Scene mapping.
const c = (icon, visibility, cover, rate, type, low, mid, high) => ({
  icon, visibility, cloud_cover: cover, precip_rate: rate, precip_type: type,
  cloud_cover_low: low, cloud_cover_mid: mid, cloud_cover_high: high,
});
const scenes = [
  ['Chicago clear-night', c('clear-night', 9.9, 3, 0, 'none', 37, 0, 0), 'fair'],
  ['Chicago partly-cloudy-night', c('partly-cloudy-night', 9.9, 40, 0, 'none', 42, 0, 0), 'cirrus'],
  ['Boulder partly-cloudy-day', c('partly-cloudy-day', 9.9, 35, 0, 'none', 0, 0, 0), 'cirrus'],
  ['Toronto OH cloudy', c('cloudy', 9.9, 100, 0, 'none', 100, 0, 0), 'overcast'],
  ['Seattle cloudy', c('cloudy', 8.7, 84, 0, 'none', 100, 100, 100), 'overcast'],
  ['Honolulu clear-day, null layers', c('clear-day', 9.9, 16, 0, 'none', null, null, null), 'fair'],
  ["Coeur d'Alene rain", c('rain', 5.5, 79, 0.18, 'rain', 100, 100, 51), 'overcast'],
  ['Winston-Salem clear-night', c('clear-night', 9.9, 0, 0, 'none', 0, 0, 0), 'fair'],
  ['fog by visibility', c('partly-cloudy-day', 0.5, 40, 0, 'none', 0, 0, 0), 'fog'],
  ['fog by icon', c('fog-night', 4, 100, 0, 'none', 100, 0, 0), 'fog'],
  ['thin high cloud', c('mostly-cloudy-day', 9.9, 85, 0, 'none', 5, 10, 90), 'cirrus'],
  ['high cloud with null layers', c('mostly-cloudy-day', 9.9, 85, 0, 'none', null, null, 90), 'overcast'],
  ['null cover, partly-cloudy icon', c('partly-cloudy-day', 9.9, null, 0, 'none', null, null, null), 'cirrus'],
  ['null cover, cloudy icon', c('cloudy', null, null, null, null, null, null, null), 'overcast'],
  ['precip type without rate', c('cloudy', 9.9, 30, 0, 'snow', 0, 0, 0), 'overcast'],
  ['thunder icon', c('thunder-storms-day', 9.9, 20, 0, 'none', 0, 0, 0), 'overcast'],
  ['unknown icon, null cover', c('haze', 9.9, null, 0, 'none', null, null, null), null],
  ['prototype key as icon', c('constructor', 9.9, null, 0, 'none', null, null, null), null],
];
for (const [name, current, scene] of scenes) check(`scene: ${name}`, () => assert.equal(mod.sceneFor(current), scene));

// Input grammar.
const rejected = [
  ['two-decimal coordinates', { lat: '41.88', lon: '-87.63' }, 400],
  ['integer coordinates', { lat: '41', lon: '-87' }, 400],
  ['lat without lon', { lat: '41.9' }, 400],
  ['uppercase q', { q: 'Chicago-IL' }, 400],
  ['q with a space', { q: 'chicago il' }, 400],
  ['q of nine words', { q: 'a-b-c-d-e-f-g-h-i' }, 400],
  ['q over 64 characters', { q: 'a'.repeat(65) }, 400],
  ['empty q', { q: '' }, 400],
  ['both forms', { lat: '41.9', lon: '-87.6', q: 'chicago-il' }, 400],
  ['no parameters', undefined, 400],
];
for (const [name, query, status] of rejected) {
  const res = await call(query);
  check(`input: ${name}`, () => {
    assert.equal(res.statusCode, status);
    assert.deepEqual(res.json, { error: 'bad-request' });
  });
}
{
  const res = await call({ q: 'chicago-il' }, '/api/other');
  check('input: wrong path', () => assert.equal(res.statusCode, 404));
}
check('input: nothing reached upstream', () => assert.equal(calls.length, 0));

// Upstream query: lat+lon, zip for five digits, else location with spaces.
const urls = [
  [{ lat: '41.9', lon: '-87.6' }, 'lat=41.9&lon=-87.6'],
  [{ lat: '-0.1', lon: '-120.4' }, 'lat=-0.1&lon=-120.4'],
  [{ q: '60614' }, 'zip=60614'],
  [{ q: 'boulder-co' }, 'location=boulder%20co'],
  [{ q: '123456' }, 'location=123456'],
];
for (const [query, tail] of urls) {
  calls = [];
  next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0));
  const res = await call(query);
  check(`upstream: ${tail}`, () => {
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, `https://api.smarterweather.com/v1/weather?include=current&units=imperial&${tail}`);
    assert.equal(calls[0].init.headers.authorization, 'Bearer test-key');
    assert.ok(calls[0].init.signal);
    assert.equal(res.statusCode, 200);
    assert.ok(!res.body.includes('test-key'));
  });
}

// Answers.
mod = load();
next = weather(c('cloudy', 9.9, 100, 0, 'none', 100, 0, 0));
{
  const res = await call({ lat: '41.9', lon: '-87.6' });
  check('answer: scene, place, notice', () => {
    assert.deepEqual(res.json, { scene: 'overcast', place: 'Chicago, IL', notice: 'N' });
    assert.equal(res.cache, 'public, max-age=60');
    assert.equal(res.headers['content-type'], 'application/json');
    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });
}
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0), { name: '', zip: '60614', region: 'IL' });
{
  const res = await call({ q: '60614' });
  check('answer: empty name uses the ZIP', () => assert.equal(res.json.place, '60614, IL'));
}
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0), { name: '', zip: '', region: '' });
{
  const res = await call({ q: 'somewhere' });
  check('answer: no place name omits place', () => assert.deepEqual(res.json, { scene: 'fair', notice: 'N' }));
}
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0), undefined, 'no-store');
{
  const res = await call({ q: 'chicago-il' });
  check('answer: upstream no-store', () => assert.equal(res.cache, 'no-store'));
}
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0), undefined, null);
{
  const res = await call({ q: 'chicago-il' });
  check('answer: no upstream cache-control', () => assert.equal(res.cache, 'no-store'));
}
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0), undefined, 'private, max-age=300');
{
  const res = await call({ q: 'chicago-il' });
  check('answer: max-age passed through', () => assert.equal(res.cache, 'public, max-age=300'));
}
for (const type of ['outside-coverage', 'not-found']) {
  next = problem(404, type);
  const res = await call({ q: 'somewhere' });
  check(`answer: ${type}`, () => {
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json, { error: type });
    assert.equal(res.cache, 'public, max-age=3600');
  });
}
const unavailable = (name, res) => check(name, () => {
  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.json, { error: 'unavailable' });
  assert.equal(res.cache, 'no-store');
});
next = problem(404, 'some-other-type');
unavailable('answer: other 404', await call({ q: 'somewhere' }));
next = () => new Response('null', { status: 200, headers: { 'content-type': 'application/json' } });
unavailable('answer: JSON null body', await call({ q: 'somewhere' }));
next = problem(500, 'internal');
unavailable('answer: 500', await call({ q: 'somewhere' }));
next = weather(c('haze', 9.9, null, 0, 'none', null, null, null));
unavailable('answer: unknown scene', await call({ q: 'somewhere' }));
next = () => { throw Object.assign(new Error('timed out'), { name: 'TimeoutError' }); };
unavailable('answer: timeout', await call({ q: 'somewhere' }));

// 429: blocked until Retry-After has passed, without calling upstream.
mod = load();
calls = [];
next = problem(429, 'rate-limited');
next = ((f) => () => { const r = f(); r.headers.set('retry-after', '120'); return r; })(next);
unavailable('429: answers unavailable', await call({ q: 'chicago-il' }));
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0));
now += 119e3;
unavailable('429: blocked within Retry-After', await call({ q: 'chicago-il' }));
check('429: blocked call did not reach upstream', () => assert.equal(calls.length, 1));
now += 2e3;
{
  const res = await call({ q: 'chicago-il' });
  check('429: calls again after Retry-After', () => { assert.equal(res.statusCode, 200); assert.equal(calls.length, 2); });
}
mod = load();
calls = [];
next = problem(429, 'rate-limited');
await call({ q: 'chicago-il' });
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0));
now += 59e3;
unavailable('429 without Retry-After: blocked for 60 s', await call({ q: 'chicago-il' }));
now += 2e3;
{
  const res = await call({ q: 'chicago-il' });
  check('429 without Retry-After: open after 60 s', () => assert.equal(res.statusCode, 200));
}

// Hourly budget: the 41st call in a clock hour does not reach upstream; the next hour resets.
mod = load();
now = Date.UTC(2026, 10, 30, 13, 0, 1);
calls = [];
next = weather(c('clear-day', 9.9, 0, 0, 'none', 0, 0, 0));
for (let i = 0; i < 40; i++) await call({ q: 'chicago-il' });
check('budget: 40 calls reach upstream', () => assert.equal(calls.length, 40));
now = Date.UTC(2026, 10, 30, 13, 59, 59);
unavailable('budget: the 41st answers unavailable', await call({ q: 'chicago-il' }));
check('budget: the 41st did not reach upstream', () => assert.equal(calls.length, 40));
now = Date.UTC(2026, 10, 30, 14, 0, 0);
{
  const res = await call({ q: 'chicago-il' });
  check('budget: the next hour resets', () => { assert.equal(res.statusCode, 200); assert.equal(calls.length, 41); });
}

// No key.
mod = load();
delete process.env[KEY];
calls = [];
unavailable('no key: answers unavailable', await call({ q: 'chicago-il' }));
check('no key: nothing reached upstream', () => assert.equal(calls.length, 0));

Date.now = realNow;
console.log = quiet;
console.log(`sky api: ${checks} checks ok (handler ${code.length} of ${LIMIT} characters)`);
