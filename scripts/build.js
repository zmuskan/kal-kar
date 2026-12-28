// Bundles game/ into public/game/, then writes the service worker with a list of exactly those files: npm run build
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'public/game'), read = f => readFileSync(path.join(OUT, f));
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 32);

// What an installed game keeps: the page and everything it can load. Parts left over from an earlier build are not in `parts`, so they are left out.
export function listFiles(parts) {
  const all = readdirSync(OUT, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.(js|css|svg|webp|mp3|woff2|webmanifest|glb)$/.test(f) && f !== 'sw.js' && !(/^(part-.*|game)\.js$/.test(f) && !parts.includes(f)));
  const fonts = [...read('style.css').toString().matchAll(/url\((\.\.\/fonts\/[^)]+)\)/g)].map(m => m[1]);
  return [['./', hash(read('index.html'))], ...[...all, ...new Set(fonts)].sort().map(f => [f, hash(read(f))])];
}
export function worker(files) {
  const source = readFileSync(path.join(ROOT, 'game/worker.js'), 'utf8'), version = hash(source + JSON.stringify(files)).slice(0, 12);
  return { version, text: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { metafile } = await build({ entryPoints: { game: path.join(ROOT, 'game/main.js') }, absWorkingDir: ROOT, bundle: true, format: 'esm', splitting: true, minify: true, target: 'es2022', outdir: OUT, chunkNames: 'part-[name]-[hash]', logLevel: 'warning', metafile: true });
  const files = listFiles(Object.keys(metafile.outputs).map(f => path.basename(f))), { version, text } = worker(files); writeFileSync(path.join(OUT, 'sw.js'), text);
  console.log(`version ${version}: ${files.length} files, ${(files.reduce((n, [f]) => n + read(f === './' ? 'index.html' : f).length, 0) / 1e6).toFixed(1)} MB kept on the device`);
}
