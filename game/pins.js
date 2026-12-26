// The board over your bed: the last things you finished, on paper. Only you see yours.
import * as THREE from 'three';
export class Pins {
  constructor(scene, at) { const c = this.c = document.createElement('canvas'); c.width = 1024; c.height = 564; this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(at.w, at.h), new THREE.MeshStandardMaterial({ map: this.map, roughness: .95 })); this.mesh.position.set(at.x, at.y, at.z); this.mesh.rotation.y = at.turn; this.mesh.visible = false; scene.add(this.mesh); this.last = ''; }
  show(titles) {
    const list = titles.slice(-6), key = list.join('|'); this.mesh.visible = list.length > 0; if (key === this.last) return; this.last = key; const g = this.c.getContext('2d'); g.fillStyle = '#9c8262'; g.fillRect(0, 0, 1024, 564);
    list.forEach((s, i) => { const x = 170 + (i % 3) * 340, y = 145 + Math.floor(i / 3) * 275; g.save(); g.translate(x, y); g.rotate(((i * 37) % 7 - 3) * .012); g.fillStyle = ['#e6ddca', '#dcc08a', '#c5cbb2'][i % 3]; g.fillRect(-145, -110, 290, 230); g.fillStyle = '#a4573b'; g.beginPath(); g.arc(0, -92, 9, 0, 7); g.fill(); g.fillStyle = '#2b2a28'; g.font = '600 34px "Mukta", sans-serif'; g.textAlign = 'center'; const words = s.split(' '), lines = ['']; for (const w of words) { const n = `${lines.at(-1)} ${w}`.trim(); if (g.measureText(n).width > 255 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = n; } lines.slice(0, 4).forEach((l, q) => g.fillText(l, 0, -30 + q * 38, 262)); g.restore(); }); this.map.needsUpdate = true;
  }
}
