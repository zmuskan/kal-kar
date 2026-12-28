// The map, and the small helper every panel is built with.
export const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };

// The streets from above, north up, for anything to be drawn on: `put` adds a shape, in metres from the middle plus 100.
export function drawMap(at, { label = 'Map of the city with north at the top' } = {}) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label);
  const put = (tag, o, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(o)) n.setAttribute(k, v); if (text) n.textContent = text; svg.append(n); return n; };
  for (const [x, y, w, h] of [[80, 128, 9, 62], [111, 128, 9, 62], [80, 8, 9, 62], [111, 8, 9, 62], [28, 80, 42, 9], [28, 111, 42, 9], [128, 80, 14, 9], [128, 111, 14, 9], [8, 86, 14, 28]]) put('rect', { x, y, width: w, height: h, class: 'block', rx: 1 }); put('rect', { x: 144, y: 70, width: 50, height: 60, class: 'green', rx: 2 }); put('circle', { cx: 172, cy: 100, r: 7, class: 'water' }); put('path', { d: 'M100 124V192M100 76V8M76 100H24M124 100H144', class: 'road' }); put('rect', { x: 78, y: 78, width: 44, height: 44, class: 'ring', rx: 3 }); put('circle', { cx: 100, cy: 100, r: 5, class: 'mark' });
  for (const [x, y, s] of [[127, 180, 'Nilgiri Lane'], [127, 22, 'Studio Row'], [30, 70, 'Library Street'], [148, 64, 'Neem Park']]) put('text', { x, y, class: 'street' }, s); put('text', { x: 10, y: 17, class: 'north' }, '\u2191 N');
  if (at) { const s = put('path', { d: 'M0-7 5 6 0 2.8-5 6Z', class: 'you' }); s.setAttribute('transform', `translate(${100 + at.x} ${100 + at.z}) rotate(${180 - at.turn * 180 / Math.PI})`); }
  return { svg, put };
}
// The whole city, north up. Choosing a place lays a route to it; "Go now" skips the walk.
export function cityMap(root, at, { places, people = [], route, way, travel, all, done }) {
  const panel = el('section', { className: 'panel centre map', role: 'dialog', 'aria-label': 'City map' }), { svg, put } = drawMap(at);
  if (route) put('path', { d: `M${route.map(p => `${100 + p.x} ${100 + p.z}`).join('L')}`, class: 'route' });
  places.forEach((p, i) => { put('circle', { cx: 100 + p.x, cy: 100 + p.z, r: 5.2, class: 'pin' }); put('text', { x: 100 + p.x, y: 102.7 + p.z, class: 'pin-n' }, i + 1); }); for (const p of people) put('circle', { cx: 100 + p.x, cy: 100 + p.z, r: 3, fill: p.colour, stroke: '#1d1f21' });
  const list = el('ul'); places.forEach((p, i) => { const far = at ? Math.round(Math.hypot(p.x - at.x, p.z - at.z)) : 0; list.append(el('li', {}, el('button', { type: 'button', onclick: () => { close(); way(p); } }, el('i', { textContent: i + 1 }), el('b', { textContent: p.name }), el('span', { textContent: `${p.what}, ${far} m` })), el('button', { type: 'button', className: 'now', textContent: 'Go now', onclick: () => { close(); travel(p); } }))); }); list.children[0].querySelector('button').setAttribute('data-first', '');
  const close = () => { panel.remove(); done(); }; panel.append(el('h2', { textContent: 'Where do you want to go?' }), svg, list, el('div', { className: 'ends' }, ...(route ? [el('button', { type: 'button', textContent: 'Stop showing the way', onclick: () => { close(); way(null); } })] : []), el('button', { type: 'button', textContent: 'All places and addresses', onclick: () => { close(); all(); } }), el('button', { type: 'button', textContent: 'Close', onclick: () => close() }))); panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  root.append(panel); list.querySelector('button').focus({ preventScroll: true });
}
