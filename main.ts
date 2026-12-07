// VOID CHART — hand-in program for the make.fun space exploration bounty.
//
// Copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output. Node 22, standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ in repository`);
  cpSync(src, join(outDir, name), { recursive: true });
}

// The grader hands us a fresh, empty /output that is a mount point: it
// cannot be removed, recreated or chmodded (EACCES/EPERM, exit 1), so
// clear only the entries inside it and never the directory itself.
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
copyTree('game');
copyTree('screenshots');

// Fail fast when a copy did not land: buildDossier would refuse the
// entry anyway, but a missing index.html here names the cause.
if (!existsSync(join(outDir, 'game', 'index.html'))) {
  throw new Error('game/index.html did not land in the output directory');
}

const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Self-check: the dossier on disk must be byte-identical to what the
// scorer regenerates from the same directory, or the hand-in is wrong.
const regenerated = buildDossier(outDir, caps);
if (!Buffer.from(dossier).equals(Buffer.from(regenerated))) {
  throw new Error('dossier.json does not match a regenerated dossier');
}
console.log(`VOID CHART handed in: ${outDir} (${dossier.length} bytes of dossier)`);
