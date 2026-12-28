// The few screens that sit on top of the city: the wardrobe and the map.
import { SKINS, HAIR_COLOURS, HAIR, TOPS, BOTTOMS, SHOES, EXTRAS, CLOTH, BODIES, cleanLook } from './looks.js';
export const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) k in e && k !== 'role' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
const NAMES = { a: 'Slim', b: 'Broad', tee: 'T-shirt', chinos: 'Trousers', skirt: 'Long skirt', buzz: 'Buzz cut' }, say = v => NAMES[v] || v[0].toUpperCase() + v.slice(1);
const ROWS = [['Build', 'body', BODIES], ['Skin', 'skin', SKINS], ['Hair', 'hair', HAIR], ['Hair colour', 'hairColour', HAIR_COLOURS], ['Top', 'top', TOPS], ['Top colour', 'topColour', CLOTH], ['Bottoms', 'bottom', BOTTOMS], ['Bottoms colour', 'bottomColour', CLOTH], ['Shoes', 'shoes', SHOES], ['Shoe colour', 'shoeColour', CLOTH], ['Extras', 'extras', EXTRAS]];

// Every choice changes the person standing in front of you straight away. Nothing is kept until you save.
export function wardrobe(root, look, { change, done }) {
  let now = cleanLook(look); const form = el('form', { className: 'panel side' }), body = el('div', { className: 'rows' });
  form.append(el('h2', { textContent: 'Wardrobe' }), body);
  for (const [title, key, set] of ROWS) {
    const many = key === 'extras', group = el('fieldset', {}, el('legend', { textContent: title })), wrap = el('div', { className: Array.isArray(set) ? 'words' : 'swatches' });
    for (const v of Array.isArray(set) ? set : Object.keys(set)) { const input = el('input', { type: many ? 'checkbox' : 'radio', name: key, value: v, checked: many ? now.extras.includes(v) : now[key] === v }), label = el('label', { title: say(v) }, input); if (Array.isArray(set)) label.append(el('span', { textContent: say(v) })); else { const c = [set[v]].flat(), dot = el('span', { className: 'dot' }); dot.style.background = c.length > 1 && key === 'hairColour' ? `linear-gradient(${c[0]} 45%, ${c[1]})` : c[0]; input.setAttribute('aria-label', say(v)); label.append(dot); } wrap.append(label); }
    group.append(wrap); body.append(group);
  }
  form.addEventListener('change', e => { const { name, value, checked } = e.target; now = cleanLook(name === 'extras' ? { ...now, extras: checked ? [...now.extras, value] : now.extras.filter(x => x !== value) } : { ...now, [name]: value }); change(now); });
  const close = keep => { form.remove(); done(keep ? now : null); };
  form.append(el('div', { className: 'ends' }, el('button', { type: 'submit', className: 'main', textContent: 'Wear this' }), el('button', { type: 'button', textContent: 'Put it back', onclick: () => close(false) }))); form.onsubmit = e => { e.preventDefault(); close(true); }; form.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(false); } });
  root.append(form); form.querySelector('input:checked').focus({ preventScroll: true });
}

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
