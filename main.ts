// NEON NIGHTS — Pinball Arcade: entrypoint for make.fun.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Runs twice in the grader; both runs
// must write byte-identical output, so everything here is deterministic:
// no timestamps, no random values, no directory listing order dependence.
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const REPO_ROOT = resolve(import.meta.dirname ?? '.');

function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true, dereference: true });
}

function main() {
  const outDir = resolve(OUTPUT_DIR);
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');

  if (!existsSync(gameDir)) {
    throw new Error('game/ directory is missing from the repository');
  }
  if (!existsSync(shotsDir)) {
    throw new Error('screenshots/ directory is missing from the repository');
  }

  mkdirSync(outDir, { recursive: true });

  // Start from a clean slate so a stale file from an earlier run can
  // never leak into this output and break byte-identical reruns.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }

  copyTree(gameDir, join(outDir, 'game'));
  copyTree(shotsDir, join(outDir, 'screenshots'));

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });

  writeFileSync(join(outDir, 'dossier.json'), dossier, 'utf8');

  // Sanity check: the grader refuses an empty dossier, so fail loudly
  // here instead of shipping one.
  const written = readFileSync(join(outDir, 'dossier.json'), 'utf8');
  if (written.length === 0) {
    throw new Error('dossier.json was written empty');
  }
}

main();
