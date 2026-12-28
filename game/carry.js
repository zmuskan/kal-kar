// What people in the city have in their hands. Each is a few simple shapes held by the hand bone, so it moves with the arm.
import * as THREE from 'three';
const made = new Map(), paint = c => { if (!made.has(c)) made.set(c, new THREE.MeshToonMaterial({ color: c })); return made.get(c); };
const both = c => { const k = `${c}2`; if (!made.has(k)) made.set(k, new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide })); return made.get(k); };
const part = (g, colour, x, y, z, turn = [0, 0, 0], open = false) => { const m = new THREE.Mesh(g, open ? both(colour) : paint(colour)); m.position.set(x, y, z); m.rotation.set(...turn); return m; };
const HALF = Math.PI / 2, THINGS = {
  // With the forearm level, the hand's own z axis points up, so that is the way a cup stands.
  sip: () => [['handR', part(new THREE.CylinderGeometry(.031, .024, .078, 12), '#c9a27a', .012, -.075, .035, [HALF, 0, 0]), part(new THREE.CylinderGeometry(.027, .027, .004, 12), '#7a4a2c', .012, -.075, .074, [HALF, 0, 0])]],
  drink: () => [['handR', part(new THREE.CylinderGeometry(.034, .029, .105, 14), '#b4b5b1', .012, -.075, .035, [HALF, 0, 0])]],
  brush: () => [['handR', part(new THREE.BoxGeometry(.012, .012, .16), '#a4573b', .004, -.08, .07), part(new THREE.BoxGeometry(.012, .018, .03), '#efe6d2', .004, -.066, .14)]],
  cook: () => [['handR', part(new THREE.CylinderGeometry(.008, .008, .28, 8), '#8a6a4c', 0, -.09, -.1, [HALF, 0, 0]), part(new THREE.BoxGeometry(.05, .008, .07), '#8a6a4c', 0, -.09, -.26)]],
  phone: () => [['handR', part(new THREE.BoxGeometry(.012, .145, .07), '#1f2226', .018, -.07, .01)]],
  read: () => [['handR', part(new THREE.BoxGeometry(.13, .012, .19), '#7d3b34', .1, -.1, .07), part(new THREE.BoxGeometry(.12, .012, .18), '#efe6d2', .1, -.09, .07), part(new THREE.BoxGeometry(.13, .012, .19), '#7d3b34', .235, -.1, .07), part(new THREE.BoxGeometry(.12, .012, .18), '#efe6d2', .235, -.09, .07)]],
  lift: () => ['handR', 'handL'].map(h => [h, part(new THREE.CylinderGeometry(.013, .013, .2, 8), '#8b8f94', 0, -.06, .012, [0, 0, HALF]), ...[-.085, .085].map(x => part(new THREE.CylinderGeometry(.046, .046, .05, 12), '#26282c', x, -.06, .012, [0, 0, HALF]))]),
  sweep: () => [['handR', part(new THREE.CylinderGeometry(.012, .012, 1.05, 8), '#a5814f', .02, -.07, -.36, [HALF, 0, 0]), part(new THREE.ConeGeometry(.1, .3, 10), '#c9a75c', .02, -.07, -.96, [HALF, 0, 0])]],
  // The canopy is seen from below as much as from above, so it has two sides. The shaft leans back over the head.
  umbrella: body => { const c = ['#4d5a66', '#7a3f30', '#5b6450', '#8a6a3c', '#3f4346', '#6f5560'][[...`${body.look?.hair}${body.look?.topColour}`].reduce((n, q) => n + q.charCodeAt(0), 0) % 6]; return [['handR', part(new THREE.CylinderGeometry(.007, .007, .86, 6), '#3a3c3e', .012, -.06, .33, [HALF, 0, 0]), part(new THREE.SphereGeometry(.62, 10, 5, 0, Math.PI * 2, 0, .98), c, .012, -.06, .16, [HALF, 0, 0], true)]]; },
  bag: () => [['handL', part(new THREE.BoxGeometry(.12, .24, .27), '#7e8b72', 0, -.3, 0), part(new THREE.TorusGeometry(.075, .008, 6, 14, Math.PI), '#5b5d43', 0, -.18, 0, [0, HALF, 0]), part(new THREE.SphereGeometry(.05, 8, 6), '#a4442f', .01, -.17, .06), part(new THREE.SphereGeometry(.045, 8, 6), '#5f7a3a', -.01, -.17, -.04)]],
  serve: () => [['handR', part(new THREE.CylinderGeometry(.01, .01, .3, 8), '#b9bcc0', 0, -.09, -.12, [HALF, 0, 0]), part(new THREE.SphereGeometry(.035, 10, 6, 0, Math.PI * 2, HALF, HALF), '#b9bcc0', 0, -.09, -.27)]],
};
// Puts one thing in a person's hands and takes the last one away. `null` empties them.
export function carry(body, kind) {
  if (body.carrying === kind) return; for (const m of body.held || []) { m.removeFromParent(); m.geometry.dispose(); } body.held = []; body.carrying = kind; if (!THINGS[kind] || !body.bones) return;
  for (const [bone, ...parts] of THINGS[kind](body)) for (const m of parts) { m.castShadow = false; body.bones[bone].add(m); body.held.push(m); }
}
