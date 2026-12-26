// Builds the shareable review copy: node prototype/review/build.mjs <esbuild folder> <clips folder> <output folder>
// The app itself has no build step and does not need this.
import { readFile, writeFile, cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '../..'), [esbuildDir, clips, out] = process.argv.slice(2);
const { build } = await import(path.resolve(esbuildDir, 'lib/main.js')).then(m => m.default || m);
const here = f => path.join(import.meta.dirname, f), read = f => readFile(path.join(ROOT, f), 'utf8');
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const files = { 'lines.json': await read('data/lines.json'), 'lafde.json': await read('data/lafde.json') };
await build({
  entryPoints: [here('entry.js')], outfile: path.join(out, 'scene.js'), bundle: true, format: 'esm', target: 'es2022', charset: 'utf8',
  define: { 'process.env.LEVEL3': '"saved"', 'process.env.DATABASE_URL': 'undefined', 'process.env.DATA_DIR': '""' },
  plugins: [{ name: 'stand-ins', setup(b) {
    b.onResolve({ filter: /\/store\.js$/ }, () => ({ path: here('store.js') }));
    b.onResolve({ filter: /\/sarvam\.js$/ }, () => ({ path: here('sarvam.js') }));
    b.onResolve({ filter: /^node:/ }, a => ({ path: a.path, namespace: 'node' }));
    b.onLoad({ filter: /.*/, namespace: 'node' }, a => ({ contents: {
      'node:fs': `const F=${JSON.stringify(files)};export const readFileSync=u=>F[String(u).split('/').pop()];`,
      'node:crypto': 'export const randomUUID=()=>crypto.randomUUID();',
    }[a.path] || 'export const readFile=0,fileURLToPath=()=>"/";export default {dirname:()=>"/",join:(...a)=>a.join("/")};' }));
    // server.js keeps its routes to itself. Export them, and leave out the part that opens a port.
    b.onLoad({ filter: /kal-kar\/server\.js$/ }, async () => ({ contents: (await read('server.js')).split('\nconst readBody =')[0] + '\nexport { routes, store };' }));
  } }],
});
let html = await read('public/next/index.html');
html = html.replace('<html lang="en">', '<html lang="en" data-aunty="aunty/">')
  .replace('<title>Kal Kar scene prototype</title>', '<title>Kal Kar scene prototype</title>\n<meta name="claude:search" content="An interactive scene from an Indian television serial. You give an aunty on her sofa an excuse, she opens a paper case file on you, and she answers differently when you repeat it. Full-screen living room photo, burgundy tablecloth, film-style subtitles, sound effects.">')
  .replace('<script type="module" src="app.js"></script>', '<aside id="review" aria-label="About this review copy"><span>Review copy. Memory lasts until you reload.</span><button type="button" id="jump">Jump to the repeat excuse</button><button type="button" id="again">Start over</button></aside>\n<script type="module" src="scene.js"></script>');
await writeFile(path.join(out, 'index.html'), html);
// The mask and fonts go inside the stylesheet, so that they load in the review page's sandbox.
let css = await read('public/next/next.css') + await readFile(here('review.css'), 'utf8');
for (const [, url] of [...css.matchAll(/url\(((?:art|\.\.\/fonts)\/[^)]+)\)/g)]) {
  const type = url.endsWith('.webp') ? 'image/webp' : 'font/woff2';
  css = css.replaceAll(`url(${url})`, `url(data:${type};base64,${(await readFile(path.join(ROOT, 'public/next', url))).toString('base64')})`);
}
await writeFile(path.join(out, 'next.css'), css);
await cp(path.join(ROOT, 'public/next/art'), path.join(out, 'art'), { recursive: true });
await cp(path.join(ROOT, 'public/aunty'), path.join(out, 'aunty'), { recursive: true, filter: f => !f.endsWith('entrance.webp') });
await cp(clips, path.join(out, 'clips'), { recursive: true });
