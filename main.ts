// Embermere hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with the vendored make.fun library, under the scorer's caps.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
// Fail loudly locally (where the maker can see it) if screenshots are missing
// or oversized, instead of only learning it from the grader's gate.
const shotDir = join(here, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort() : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`Embermere needs 3 or 4 screenshots, found ${shots.length}: ${shots.join(', ')}`);
  process.exitCode = 1;
}
for (const name of shots) {
  const bytes = statSync(join(shotDir, name)).size;
  if (bytes > caps.screenshots!.max_bytes) {
    console.error(`screenshot ${name} is ${bytes} bytes, over the ${caps.screenshots!.max_bytes} cap`);
    process.exitCode = 1;
  }
}
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Embermere dossier written to ${join(out, 'dossier.json')} (cover: ${shots[0] ?? 'none'})`);
} catch (err) {
  if (err instanceof DossierError) console.error('dossier refused:', err.message);
  else throw err;
  process.exitCode = 1;
}
