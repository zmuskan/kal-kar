// The city's side of The Hollow: the door, the advisory, and nothing else. The rest is fetched only when somebody goes in,
// so if it is missing or broken the city never notices.
import { OPEN } from './floors.js';
import { recall } from './settings.js';

export const HOLLOW = OPEN || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('hollow'));
export const DOORSTEP = { x: 5.7, z: -85, turn: -Math.PI / 2 };
let ZOYA_SAYS = ['Ready to start with something small?', 'Ready to start with something small?'];
export class Gate {
  constructor(o) { this.o = o; this.inside = null; }
  get on() { return !!this.inside?.on; }
  async open() {
    const { tell, working, busy, back, calm, input } = this.o; if (this.coming) return; if (working()) return tell('Finish or pause your session first. This building will wait.'); this.coming = true; let mod; try { mod = await import('./index.js'); } catch (e) { console.error(e); this.coming = false; return tell('The door won\u2019t open right now. Everything else in the city works.'); }
    let store = null; try { store = localStorage; } catch { /* private mode */ } const keep = recall(store); if (!keep.known && calm) Object.assign(keep.settings, { flicker: false, still: true }); busy(true); const words = new mod.Advisory(this.o.root); words.comfort({ settings: keep.settings, memory: keep.memory, first: true, change: s => { keep.settings = s; } }, async s => {
      words.remove(); if (!s) { busy(false); this.coming = false; return; } keep.settings = s; keep.save(); const fade = document.querySelector('#fade'); fade.classList.add('on'); this.o.sound.fx('door'); await new Promise(r => setTimeout(r, calm ? 0 : 350));
      try { this.inside = new mod.Hollow({ ...this.o, keep, left: how => { this.inside = null; busy(false); input.release(); if (how?.wake) this.#wake(how.guide); else back(DOORSTEP); } }); await this.inside.enter(); busy(false); } catch (e) { console.error(e); try { this.inside?.leave(); } catch { /* already out */ } this.inside = null; busy(false); tell('The door stuck. Everything else in the city works.'); } finally { fade.classList.remove('on'); this.coming = false; }
    });
  }
  // After the Court you wake up at home. If anything about that fails, you are simply at home, on your feet.
  async #wake(guide) {
    const { back, busy, tell, player } = this.o, dark = document.createElement('div'); dark.style.cssText = 'position:fixed;inset:0;background:#000;z-index:3;pointer-events:none'; document.body.append(dark); const over = () => { busy(false); setTimeout(() => tell(`Zoya: ${ZOYA_SAYS[Math.random() * 2 | 0]}`), 600); };
    try { const [{ Wake, ZOYA }, { HOME_START }] = await Promise.all([import('./wake.js'), import('../home.js')]); ZOYA_SAYS = ZOYA; await back(HOME_START); this.o.input.on = false; const w = new Wake({ ...this.o, guide, done: () => { this.dawn = null; this.o.input.on = true; over(); } }); w.settle(); this.dawn = w; } catch (e) { console.error(e); this.dawn = null; player.stand?.(true); document.body.classList.remove('scene'); document.querySelector('#wake-veil')?.remove(); this.o.input.on = true; over(); } finally { dark.remove(); }
  }
  tick(dt) { if (this.dawn) { try { this.dawn.tick(dt); } catch (e) { console.error(e); this.dawn.film.skip(); } } if (!this.on) return false; try { this.inside.tick(dt); } catch (e) { console.error(e); this.inside.leave(); } return true; }
  draw(dt) { if (this.dawn) return this.dawn.draw(this.o.renderer, dt); if (!this.on) return false; this.inside.draw(dt); return true; }
}
