// Hearth & Ledger: the make.fun entry program (Node 22, standard library only).
//
// The site is app/: plain static files a browser opens at app/index.html
// (ES modules, CSS, no build step, no network requests). This program hands
// it in: it copies app/ and screenshots/ from beside this file into the
// output directory (default /output, or $MAKEFUN_OUTPUT_DIR when set) and
// writes /output/dossier.json with the vendored make.fun library, so the
// judge can read the screenshots, the first load's files and bytes, and the
// source. Leave vendor/makefun-frontend.ts untouched: the scorer requires
// dossier.json to be byte for byte what its own copy of the library writes.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function countFiles(dir) {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) n += countFiles(join(dir, entry.name));
    else if (entry.isFile()) n += 1;
  }
  return n;
}

function totalBytes(dir) {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) n += totalBytes(p);
    else if (entry.isFile()) n += statSync(p).size;
  }
  return n;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Loud failure, not a silent partial hand-in: an entry with no screenshots
// or no dossier is not a valid entry, so refuse to finish quietly.
const shotNames = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shotNames.length === 0) {
  throw new Error('no screenshots copied to ' + join(out, 'screenshots') + ': the entry would be invalid');
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files: app/ counts beside /output's own 1000-entry
// cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

if (!existsSync(join(out, 'dossier.json'))) {
  throw new Error('dossier.json was not written to ' + out + ': the entry would be invalid');
}

console.log(`Hearth & Ledger handed in to ${out}`);
console.log(`  app files: ${countFiles(join(out, 'app'))} (${totalBytes(join(out, 'app'))} bytes)`);
console.log(`  screenshots (${shotNames.length}): ${shotNames.join(', ')}`);
console.log(`  dossier.json: ${statSync(join(out, 'dossier.json')).size} bytes`);
console.log(`  output total: ${totalBytes(out)} bytes`);
