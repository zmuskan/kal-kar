// Pictures come over the network after the models they belong to. Until one is here, its surface is shown in the
// picture's own average colour. Without this it would be black, and hair would not be seen at all.
import * as THREE from 'three';
const PLAIN = [[/_n$|_normal$/, '#8080ff'], [/^beard/, '#000000'], [/^scalp/, '#585858'], [/^fur/, '#808080'], [/^skin/, '#cdc8c7'], [/^hair/, '#9d9d9d'], [/shoes/, '#3e3a38'], [/^(asphalt|brick|grass|stone|wood)/, '#bdbdbd'], [/^(paving|veneer)/, '#c9c8c5'], [/./, '#d6d6d6']];
export const plainOf = name => PLAIN.find(([like]) => like.test(name))[1];
const dots = new Map(), dot = colour => { if (!dots.has(colour)) { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 1, 1); dots.set(colour, c); } return dots.get(colour); };
export function loadPicture(url, { loader = new THREE.TextureLoader(), blank = dot, after } = {}) {
  const name = url.split('/').pop().replace(/\.\w+$/, '');
  // The card keeps a texture at the size it was first given, so the small one is let go before the real one goes up.
  const t = loader.load(url, t => { t.dispose(); after?.(t); });
  t.image = blank(plainOf(name)); t.needsUpdate = true; return t;
}
