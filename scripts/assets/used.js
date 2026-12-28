// Which models and pictures the people of the game can ask for. Anything else in those folders is left out of the game.
// Run: node scripts/assets/used.js          lists what nobody uses     (add --remove to delete those files and their entries)
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { HAIRS, TOPS, BOTTOMS, SHOES, EXTRA } from '../../game/people/wardrobe.js';
import { PEOPLE } from '../../game/people/shape.js';
import { browOf, NEED } from '../../game/people/person.js';
const A = new URL('../../public/game/assets/', import.meta.url).pathname, root = new URL('../../', import.meta.url).pathname, pad = n => String(n).padStart(2, '0');
export function used() {
  const files = new Set([PEOPLE, ...NEED]), pics = new Set(['skin_m_head', 'skin_f_head', 'skin_m_body', 'skin_f_body', 'skin_m_old_head', 'skin_f_old_head', 'skin_m_old_body', 'skin_f_old_body', 'skin_old_normal', 'skin_all_normal', 'scalp', 'beard', 'fur', 'eyes', 'lash_01', 'teeth']);
  for (const all of [HAIRS, TOPS, BOTTOMS, SHOES, EXTRA]) for (const p of Object.values(all)) if (p) { files.add(p.file); for (const k of [p.picture, p.bumps]) if (k) pics.add(k); }
  for (const body of ['a', 'b']) for (let i = 0; i < 6; i++) { const n = browOf({ body }, i); files.add(`face/mh_eyebrow${String(n).padStart(3, '0')}.glb`); pics.add(`brow_${pad(n)}`); }
  return { files, pics };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { files, pics } = used(), spare = []; for (const d of ['characters', 'clothing', 'hair', 'face', 'accessories']) for (const f of readdirSync(A + d)) if (!files.has(`${d}/${f}`)) spare.push(`${d}/${f}`); for (const f of readdirSync(`${A}textures`)) if (!pics.has(f.replace('.webp', ''))) spare.push(`textures/${f}`);
  console.log(spare.length ? spare.join('\n') : 'Everything is used'); for (const f of files) if (!existsSync(A + f)) console.log('MISSING', f); for (const f of pics) if (!existsSync(`${A}textures/${f}.webp`)) console.log('MISSING', f);
  if (process.argv.includes('--remove')) { for (const f of spare) rmSync(A + f); const made = `${root}assets/manifests/people.json`, m = JSON.parse(readFileSync(made)); for (const [k, v] of Object.entries(m)) if (!files.has(v.path)) delete m[k]; writeFileSync(made, JSON.stringify(m, null, 1) + '\n'); console.log(`${spare.length} removed`); }
}
