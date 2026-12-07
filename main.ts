// The Keeper's Light — the program that hands the game in (Node 22,
// standard library only). The game is plain static files under game/
// (game/index.html and its ES modules, no library, no network request).
// This file copies game/ and screenshots/ into /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so a refusal is caught here before it is submitted:
// the dossier text cap, at most 4 screenshots of 256 KiB, at most 993 files
// and 48 MiB under game/, and no path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`The Keeper's Light handed in: ${outDir}/dossier.json written.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of listRefusals(outDir)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/**
 * Every reason buildDossier could refuse this output, one line each, found
 * by walking the same trees it walks. buildDossier itself stops at the
 * first refusal; this lists them all so one run fixes everything.
 */
function listRefusals(dir: string): string[] {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');

  const walk = (root: string, rel: string, acc: { files: number; bytes: number }) => {
    let entries;
    try {
      entries = readdirSync(join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${rel || '.'} cannot be read`);
      return;
    }
    for (const e of entries) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        walk(root, p, acc);
      } else if (e.isFile()) {
        acc.files += 1;
        try {
          acc.bytes += lstatSync(join(root, p)).size;
        } catch {
          problems.push(`dossier: ${p} cannot be read`);
        }
        if (Buffer.byteLength(p) > GAME_PATH_MAX_BYTES) {
          problems.push(`dossier cap: ${p} path is ${Buffer.byteLength(p)} bytes, over ${GAME_PATH_MAX_BYTES}`);
        }
      }
    }
  };

  const game = { files: 0, bytes: 0 };
  walk(dir, 'game', game);
  if (game.files > caps.game_max_files) {
    problems.push(`dossier cap: game/ has ${fmt(game.files)} files, over ${fmt(caps.game_max_files)}`);
  }
  if (game.bytes > caps.game_max_bytes) {
    problems.push(`dossier cap: game/ is ${fmt(game.bytes)} bytes, over ${fmt(caps.game_max_bytes)}`);
  }

  const shots = { files: 0, bytes: 0 };
  walk(dir, 'screenshots', shots);
  if (shots.files > DOSSIER_MAX_IMAGES) {
    problems.push(`dossier cap: ${shots.files} screenshots, over ${DOSSIER_MAX_IMAGES}`);
  }
  let shotList: string[] = [];
  try {
    shotList = readdirSync(join(dir, 'screenshots'));
  } catch {
    problems.push('dossier: screenshots/ cannot be read');
  }
  for (const name of shotList) {
    try {
      const size = lstatSync(join(dir, 'screenshots', name)).size;
      if (size > caps.screenshots.max_bytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes, over ${fmt(caps.screenshots.max_bytes)}`);
      }
    } catch {
      problems.push(`dossier: screenshots/${name} cannot be read`);
    }
  }

  try {
    const indexSize = lstatSync(join(dir, 'game', 'index.html')).size;
    if (indexSize > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${fmt(indexSize)} bytes, over ${fmt(INDEX_HTML_MAX_BYTES)}`);
    }
  } catch {
    problems.push('dossier: game/index.html is missing');
  }

  try {
    const dossier = JSON.parse(readFileSync(join(dir, 'dossier.json'), 'utf8')) as { text?: string };
    const textBytes = Buffer.byteLength(dossier.text ?? '', 'utf8');
    if (textBytes > DOSSIER_MAX_BYTES) {
      problems.push(`dossier cap: dossier text is ${fmt(textBytes)} bytes, over ${fmt(DOSSIER_MAX_BYTES)}`);
    }
  } catch {
    // buildDossier already reported the failure above; nothing more to add.
  }
  return problems;
}
