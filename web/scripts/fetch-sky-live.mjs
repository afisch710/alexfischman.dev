// Fetches the pinned live sky package (sky-live.json) and copies its runtime JavaScript into public/sky-live/<version>/.
// Needs SKY_PACKAGES_TOKEN (read:packages). Without it, or on any failure, it skips and the site keeps the poster.
// SKY_LIVE_REQUIRED=1 makes any failure exit 1; SKY_LIVE_REQUIRED=if-token does too, except a missing token.
// The token reaches npm only through its environment: it is never written to disk or printed.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(web, 'public', 'sky-live');
const posters = path.join(web, 'public', 'sky');
const token = process.env.SKY_PACKAGES_TOKEN || '';
const mode = process.env.SKY_LIVE_REQUIRED || '';
const required = mode === '1' || (mode === 'if-token' && Boolean(token));
const ci = Boolean(process.env.GITHUB_ACTIONS);

class Skip extends Error {}

const redact = (s) => (token ? String(s).split(token).join('***') : String(s));

// Next's bundled terser, printing the parsed code without its comments: no compression, no renaming, module syntax kept.
function stripComments(name, code) {
  let res;
  try {
    const terser = createRequire(path.join(web, 'package.json'))('next/dist/compiled/terser');
    res = terser.minify_sync(code, { module: true, ecma: 2020, compress: false, mangle: false, format: { comments: false } });
  } catch (e) {
    throw new Skip(`could not strip comments from ${name}: ${e.message}`);
  }
  if (!res.code) throw new Skip(`stripping comments emptied ${name}`);
  return res.code;
}

function main() {
  const pin = JSON.parse(fs.readFileSync(path.join(web, 'sky-live.json'), 'utf8'));
  const { package: pkg, version, integrity } = pin;
  if (!token) throw new Skip('no token');
  if (!/^[0-9A-Za-z.-]+$/.test(version || '')) throw new Skip(`bad version in sky-live.json: ${version}`);
  if (!/^@[a-z0-9-]+\/[a-z0-9-]+$/.test(pkg || '')) throw new Skip(`bad package in sky-live.json: ${pkg}`);
  const hex = /([0-9a-f]{12})$/.exec(version);
  if (!hex) throw new Skip(`version has no 12-digit stamp: ${version}`);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-live-'));
  try {
    const scope = pkg.split('/')[0];
    const userconfig = path.join(tmp, 'npmrc');
    // npm expands the variable from its own environment; the file never holds the token.
    fs.writeFileSync(
      userconfig,
      `${scope}:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=\${SKY_PACKAGES_TOKEN}\n`,
      { mode: 0o600 },
    );
    const packDir = path.join(tmp, 'pack');
    fs.mkdirSync(packDir);
    const npm = spawnSync('npm', ['pack', `${pkg}@${version}`, '--userconfig', userconfig, '--pack-destination', packDir], {
      cwd: tmp,
      encoding: 'utf8',
      env: { ...process.env, SKY_PACKAGES_TOKEN: token },
    });
    if (npm.status !== 0) {
      const lines = `${npm.stderr || ''}\n${npm.error ? npm.error.message : ''}`.split('\n').map((l) => l.trim());
      const err = lines.filter((l) => /^npm (error|ERR!)/.test(l) && !/complete log|^npm (error|ERR!) code /.test(l));
      throw new Skip(`npm pack failed: ${redact(err[0] || lines.find(Boolean) || `exit ${npm.status}`)}`);
    }
    const tgz = fs.readdirSync(packDir).filter((f) => f.endsWith('.tgz'));
    if (tgz.length !== 1) throw new Skip(`expected one tarball, found ${tgz.length}`);
    const tarball = path.join(packDir, tgz[0]);

    const digest = `sha512-${createHash('sha512').update(fs.readFileSync(tarball)).digest('base64')}`;
    if (digest !== integrity) throw new Skip('integrity mismatch with sky-live.json');

    const x = path.join(tmp, 'x');
    fs.mkdirSync(x);
    const tar = spawnSync('tar', ['-xzf', tarball, '-C', x, '--strip-components=1'], { encoding: 'utf8' });
    if (tar.status !== 0) throw new Skip(`tar failed: ${(tar.stderr || '').trim()}`);

    for (const f of fs.readdirSync(posters).filter((n) => n.endsWith('.webp'))) {
      const theirs = path.join(x, f);
      if (!fs.existsSync(theirs) || !fs.readFileSync(theirs).equals(fs.readFileSync(path.join(posters, f)))) {
        throw new Skip(`poster ${f} differs from the package (a different bake from public/sky/)`);
      }
    }

    fs.rmSync(out, { recursive: true, force: true });
    const dest = path.join(out, version);
    fs.mkdirSync(dest, { recursive: true });
    const runtime = fs
      .readdirSync(x, { withFileTypes: true })
      .filter((d) => d.isFile() && /\.m?js$/.test(d.name))
      .map((d) => d.name);
    for (const f of runtime) fs.writeFileSync(path.join(dest, f), stripComments(f, fs.readFileSync(path.join(x, f), 'utf8')));

    const sky = JSON.parse(fs.readFileSync(path.join(x, 'sky.json'), 'utf8'));
    const want = ['index.mjs', 'skyLive.js', 'liveSky.js', 'frameBudget.mjs', ...(sky.files || []).filter((f) => !f.endsWith('.webp'))];
    const missing = want.filter((f) => !fs.existsSync(path.join(dest, f)));
    if (missing.length) throw new Skip(`package is missing ${missing.join(', ')}`);
    if (!String(sky.stamp || '').startsWith(hex[1])) throw new Skip(`sky.json stamp does not match ${version}`);

    console.log(`live sky: ${version}, ${runtime.length} files`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

try {
  main();
} catch (e) {
  fs.rmSync(out, { recursive: true, force: true });
  const reason = redact(e instanceof Skip ? e.message : `error: ${e && e.message}`);
  if (required) {
    console.log(`${ci ? '::error::' : ''}live sky failed: ${reason}`);
    process.exit(1);
  }
  console.log(`${ci ? '::warning::' : ''}live sky skipped: ${reason}`);
}
