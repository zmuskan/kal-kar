// Draws the installed game's icons from public/game/icon.svg. Only needed when the icon changes. It needs Playwright, like the browser checks.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = new URL('../public/game/icons/', import.meta.url), svg = readFileSync(new URL('../public/game/icon.svg', import.meta.url), 'utf8');
// Phones cut their own shape out of a maskable icon, and an iPhone rounds its own corners, so those two go right to the edge.
const full = svg.replace(' rx="14"', ''); if (full === svg) throw new Error('the icon\u2019s background has changed');
mkdirSync(dir, { recursive: true }); const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, size, art] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['maskable-192', 192, full], ['maskable-512', 512, full], ['apple-touch-icon', 180, full]]) {
  await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${art}`); await page.screenshot({ path: new URL(`${name}.png`, dir).pathname, omitBackground: true }); console.log(`${name}.png`);
}
await browser.close();
