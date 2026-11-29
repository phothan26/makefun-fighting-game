// EMBER CLASH — Twin Flame Duel: the entrypoint (Node 22, standard library only).
// The game itself is this directory's game/ folder — plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library, no
// network request) — and this program hands it in: it copies game/ and the
// pre-made screenshots/ from beside this file to /output (or $MAKEFUN_OUTPUT_DIR
// locally) and writes /output/dossier.json, the summary the judge reads, using
// the vendored make.fun library. The screenshots were rendered beforehand from
// the game's own code and are copied, never rendered here: the grader's
// container has no browser.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (the kit's gate.json): only text_max_bytes shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse — more than
// 4 screenshots or one over 256 KiB; more than 993 entries in game/ or 48 MiB
// of game files, or a path under game/ over 1000 bytes (game/ counts beside
// /output's own 1000-entry cap, its screenshots/ and dossier.json).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  // The VM's umask leaves fresh copies group-locked; make only the files this
  // program just created world-readable. /output itself is never touched.
  normalisePermissions(join(out, 'game'));
  normalisePermissions(join(out, 'screenshots'));

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(refusalReport(out, err));
    process.exitCode = 1;
    return;
  }
  console.log(`EMBER CLASH handed in: ${out}/dossier.json written.`);
}

// Walk a tree this program just built and set plain files to 0644 and
// directories to 0755, so the grader can read them whatever the umask was.
function normalisePermissions(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      normalisePermissions(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

// ---- dossier refusals: what buildDossier would refuse, all at once ----
// buildDossier stops at its first refusal, which hides the rest. This helper
// re-checks the same caps by reading only directory listings and each
// screenshot's first bytes, so a local run prints every problem in one go.

function countTree(dir, rel) {
  let entries = 0;
  let bytes = 0;
  let indexBytes = null;
  let tooLong = [];
  const walk = (sub) => {
    for (const e of readdirSync(join(dir, sub), { withFileTypes: true })) {
      const path = sub === '' ? e.name : `${sub}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > CAPS.game_path_max_bytes) tooLong.push(path);
      if (e.isDirectory()) walk(path);
      else if (e.isFile()) {
        const size = statSync(join(dir, path)).size;
        bytes += size;
        if (path === 'index.html') indexBytes = size;
      } else {
        tooLong.push(`${path} (not a plain file)`);
      }
    }
  };
  try {
    walk('');
  } catch {
    return { missing: true, entries: 0, bytes: 0, indexBytes: null, tooLong: [] };
  }
  return { missing: false, entries, bytes, indexBytes, tooLong };
}

function refusalReport(dir, err) {
  const problems = [];
  const fmt = (n) => n.toLocaleString('en-US');
  const game = countTree(join(dir, 'game'), 'game');
  if (game.missing) {
    problems.push('dossier: game/ is missing or not a directory (a game is static files, its index.html at the root)');
  } else {
    if (game.entries > CAPS.game_max_files) problems.push(`dossier cap: game/ has ${fmt(game.entries)} files and directories (max ${fmt(CAPS.game_max_files)})`);
    if (game.bytes > CAPS.game_max_bytes) problems.push(`dossier cap: game/'s files come to ${fmt(game.bytes)} bytes (max ${fmt(CAPS.game_max_bytes)})`);
    for (const p of game.tooLong.slice(0, 5)) problems.push(`dossier cap: game/${p} is over ${fmt(CAPS.game_path_max_bytes)} bytes of path`);
    if (game.indexBytes === null) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (game.indexBytes > 1048576) problems.push(`dossier cap: game/index.html is ${fmt(game.indexBytes)} bytes (max 1,048,576)`);
  }
  const shotsDir = join(dir, 'screenshots');
  let shots = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
  }
  if (shots.length === 0 && problems.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > CAPS.screenshots.max) problems.push(`dossier cap: screenshots/ has ${shots.length} files (max ${CAPS.screenshots.max})`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    const size = statSync(path).size;
    if (size > CAPS.screenshots.max_bytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(CAPS.screenshots.max_bytes)})`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} ${problems.length === 1 ? 'reason' : 'reasons'}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

handIn();
