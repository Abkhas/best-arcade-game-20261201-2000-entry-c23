// VOIDSLING v24 "VOID FREEZE" — main.ts
// The entrypoint. One job: copy game/ + screenshots/ into /output and write
// /output/dossier.json with the kit's buildDossier, byte-identical every run.
// Written by hand for this entry — it is not the kit starter. It refuses
// before it writes when the entry is not shippable, so a bad tree never
// reaches the grader as a silent empty dossier.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
  chmodSync,
  existsSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENTRY_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const GAME_DIR = join(ENTRY_DIR, 'game');
const SHOTS_DIR = join(ENTRY_DIR, 'screenshots');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// My own refusal check, before anything is copied: the entry must hold a
// playable game and the four renders, or there is nothing to hand in.
function refuse(reason) {
  throw new Error('VOID FREEZE refuses: ' + reason);
}

function checkTree() {
  if (!existsSync(join(GAME_DIR, 'index.html'))) {
    refuse('game/index.html is missing');
  }
  const index = readFileSync(join(GAME_DIR, 'index.html'), 'utf8');
  if (!index.includes('src/main.js')) {
    refuse('game/index.html does not load src/main.js');
  }
  if (!existsSync(SHOTS_DIR)) {
    refuse('screenshots/ is missing');
  }
  const shots = readdirSync(SHOTS_DIR)
    .filter((n) => n.endsWith('.jpg') || n.endsWith('.png'))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    refuse('screenshots/ must hold 3 or 4 images, found ' + shots.length);
  }
  for (const shot of shots) {
    const size = statSync(join(SHOTS_DIR, shot)).size;
    if (size > 262144) {
      refuse('screenshot ' + shot + ' is ' + size + ' bytes, over the 256 KiB cap');
    }
  }
  const gameFiles = readdirSync(GAME_DIR, { recursive: true });
  if (gameFiles.length > 993) {
    refuse('game/ holds ' + gameFiles.length + ' entries, over the 993 cap');
  }
}

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  const names = readdirSync(src, { withFileTypes: true })
    .map((e) => e.name)
    .sort();
  for (const name of names) {
    const from = join(src, name);
    const to = join(dst, name);
    const st = statSync(from);
    if (st.isDirectory()) {
      copyTree(from, to);
    } else if (st.isFile()) {
      copyFileSync(from, to);
    } else {
      refuse('entry ' + from + ' is not a file or directory');
    }
  }
}

function main() {
  checkTree();
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTree(GAME_DIR, join(OUTPUT_DIR, 'game'));
  copyTree(SHOTS_DIR, join(OUTPUT_DIR, 'screenshots'));
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
  const size = statSync(dossierPath).size;
  process.stdout.write('VOID FREEZE dossier written: ' + size + ' bytes -> ' + dossierPath + '\n');
}

main();
