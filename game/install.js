// The installed game: the offer to install it, what it says without a connection, and changing to a new version.
// worker.js keeps the files. Nothing here runs when the module is loaded, because the manual reads its words from here too.
import { el } from './panels.js';

export const WORKS = ['Walking around the city, your flat and the shops', 'Neighbours, traffic, weather and sound', 'Changing how you look. It is saved when you are back online', 'The Hollow, the Player Manual, the map and the City Directory'];
export const NEEDS = ['Talking to Zoya', 'Goals and missions: seeing them, starting them and recording how they went', 'What you have earned for the city and your flat', 'Friends, messages and voice chat'];
export const STEPS = {
  ios: ['Open this page in Safari.', 'Tap Share, the square with an arrow pointing up. In newer versions it is behind the three dots.', 'Scroll down and tap Add to Home Screen.', 'If you see Open as Web App, leave it on. Then tap Add.', 'Open KAL KAR from your Home Screen.'],
  mac: ['In Safari, open the File menu.', 'Choose Add to Dock, then Add.'],
  android: ['Open the browser\u2019s menu, usually three dots.', 'Tap Install app or Add to Home screen.', 'Open KAL KAR from your home screen.'],
  chromium: ['Play for about half a minute. The browser waits that long before it offers.', 'Then look for the install icon at the end of the address bar, or for Install in the browser\u2019s menu.'],
};
export const APART = 'On an iPhone or iPad the installed game and Safari keep separate games. Newer versions of iOS copy your game across when you add it, so play once in Safari first. After that the two no longer share anything.';
export const SAME = 'On other devices the installed game is the same game as in the browser you installed it from.';

// Which way there is to install, from what the browser says about itself.
export function wayTo({ ua = '', touch = 0, app = false, offer = false }) {
  if (app) return 'installed'; if (offer) return 'offer';
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'ios'; if (/Android/.test(ua)) return 'android';
  if (/Firefox/.test(ua)) return 'none'; if (/Chrome|Chromium|Edg/.test(ua)) return 'chromium'; return /Macintosh.*Safari/.test(ua) ? 'mac' : 'none';
}
export const inApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const now = () => wayTo({ ua: navigator.userAgent, touch: navigator.maxTouchPoints, app: inApp(), offer: !!window.kkApp?.offer });
// True when this page came from the files on the device, so a silent server means "no connection" and not "a page without a server".
export const onDevice = () => !!navigator.serviceWorker?.controller;

export function installPanel(root, done) {
  const act = el('div', { className: 'steps' }), said = el('p', { className: 'soft', role: 'status' }), list = l => el('ul', { className: 'plain' }, ...l.map(textContent => el('li', { textContent }))), block = (title, ...kids) => el('section', { className: 'goal' }, el('h3', { textContent: title }), ...kids);
  const draw = () => {
    const way = window.kkApp?.added ? 'added' : now(), steps = STEPS[way];
    act.replaceChildren(...(way === 'installed' ? [el('p', { textContent: 'You are playing the installed game.' })] : way === 'added' ? [el('p', { textContent: 'It is installed. Open KAL KAR from your home screen or your list of apps.' })]
      : way === 'offer' ? [el('button', { type: 'button', className: 'next go', textContent: 'Install now', onclick: async () => { const offer = window.kkApp.offer; if (!offer) return; window.kkApp.offer = null; /* an offer can be used once */ offer.prompt(); const { outcome } = await offer.userChoice; said.textContent = outcome === 'accepted' ? '' : 'Not installed. Nothing has changed.'; draw(); } })]
      : steps ? [el('ol', {}, ...steps.map(textContent => el('li', { textContent })))] : [el('p', { textContent: 'This browser has no way to install the game that we know of. Try Chrome or Edge on a computer or Android phone, or Safari on an iPhone. You can go on playing here.' })]));
  };
  const close = () => { removeEventListener('keydown', esc, true); removeEventListener('kk-app', draw); panel.remove(); done(); }, esc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  const panel = el('section', { className: 'panel side wide world options install', role: 'dialog', 'aria-label': 'Install the game' }, el('h2', { textContent: inApp() ? 'The installed game' : 'Install the game' }), el('div', { className: 'rows' },
    el('p', { textContent: 'The installed game opens from its own icon, in its own window. It is free, and it is the same game as in the browser.' }), act, said,
    block('Without the internet you can use', list(WORKS)), block('These need the internet', list(NEEDS)), el('p', { className: 'soft', textContent: 'If you start without a connection, your missions and what you earned are not shown. They are safe, and come back when you are online.' }),
    block('Your saved game', el('p', { textContent: now() === 'ios' ? APART : SAME }))), el('div', { className: 'ends' }, el('button', { type: 'button', className: 'main', textContent: 'Done', onclick: close })));
  draw(); addEventListener('kk-app', draw); addEventListener('keydown', esc, true); root.append(panel); panel.querySelector('button').focus({ preventScroll: true });
}

// While the saved city is fetched. A server that has been asleep can take a minute, and nobody has to wait for it.
export function patience(line, box) {
  const stop = new AbortController(), skip = el('button', { type: 'button', textContent: 'Walk around offline', onclick: () => stop.abort() }), slow = setTimeout(() => { line.textContent = 'The game\u2019s server is waking up. This can take a minute.'; box.append(skip); }, 6000), last = setTimeout(() => stop.abort(), 90000);
  return { signal: stop.signal, over: () => { clearTimeout(slow); clearTimeout(last); skip.remove(); } };
}

// Keeps the files up to date and says when there is no connection. `away` is true when the game was started without one.
export class App {
  constructor(root) {
    this.root = root; this.away = false; this.asked = false; this.strip = el('p', { id: 'net', role: 'status', hidden: true }); this.card = el('div', { id: 'fresh', role: 'status', hidden: true }); root.append(this.strip, this.card);
    addEventListener('offline', () => this.line()); addEventListener('online', () => this.line()); this.line();
    const sw = navigator.serviceWorker; if (!sw) return;
    sw.addEventListener('controllerchange', () => { if (this.asked) location.reload(); }); // only in the tab that asked: another may be in the middle of something
    if (onDevice()) this.watch();
  }
  loading() { return !document.querySelector('#loading').hidden; }
  // Called once the city stands. On a first visit the files are only fetched now, so that they don't slow it down.
  ready(away) { this.away = away; this.line(); if (navigator.serviceWorker && !this.reg) this.watch(); }
  line() {
    const off = navigator.onLine === false; this.strip.hidden = !(off || this.away); this.strip.textContent = 'Offline. Zoya, missions and friends need the internet.';
    if (this.away && !off && !this.loading()) this.ask('Your missions and your city need a connection.', 'Try again', () => location.reload());
    else if (off && this.about === 'Try again') this.card.hidden = true;
  }
  ask(text, yes, go) { this.about = yes; this.card.replaceChildren(el('p', { textContent: text }), el('div', {}, el('button', { type: 'button', className: 'main', textContent: yes, onclick: go }), el('button', { type: 'button', textContent: 'Later', onclick: () => { this.card.hidden = true; } }))); this.card.hidden = false; }
  async watch() {
    try {
      const reg = this.reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); let checked = Date.now();
      const found = w => { if (!w) return; const see = () => { if (w.state === 'installed' && onDevice()) this.offer(w); }; w.addEventListener('statechange', see); see(); };
      navigator.serviceWorker.ready.then(r => { const all = () => { if (!navigator.connection?.saveData) r.active?.postMessage('everything'); }; r.active?.postMessage({ keep: performance.getEntriesByType('resource').map(e => new URL(e.name)).filter(u => u.origin === location.origin && u.pathname.includes('/assets/')).map(u => u.pathname) }); if (inApp()) all(); addEventListener('appinstalled', all); });
      found(reg.waiting); found(reg.installing); reg.addEventListener('updatefound', () => found(reg.installing));
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > 18e5) { checked = Date.now(); reg.update().catch(() => {}); } });
    } catch { /* no service worker here: the game plays as an ordinary page */ }
  }
  // A new version is on the device. While the game is still loading it changes over by itself. Once you are in, it waits for you to say so.
  offer(w) {
    const change = () => { this.asked = true; w.postMessage('switch'); if (w.state === 'activated') location.reload(); }; let last = 0; try { last = +sessionStorage.getItem('kk-switched') || 0; } catch { last = Date.now(); }
    if (this.loading() && Date.now() - last > 6e5) { try { sessionStorage.setItem('kk-switched', Date.now()); } catch { /* asked at most once */ } return change(); }
    this.ask('A new version of KAL KAR is ready. Your place and your missions stay as they are.', 'Update now', change);
  }
}
