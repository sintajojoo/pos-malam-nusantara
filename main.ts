// POS MALAM NUSANTARA — entry builder: copy game/ and screenshots/ to the output
// directory, then write dossier.json with the kit's own buildDossier.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
if (!existsSync('game/index.html') || !existsSync('screenshots')) {
  throw new Error('run from the entry root: game/index.html and screenshots/ must exist');
}
mkdirSync(outDir, { recursive: true });
cpSync('game', join(outDir, 'game'), { recursive: true });
cpSync('screenshots', join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`dossier.json written to ${outDir}`);
