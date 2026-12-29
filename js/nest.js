// What a hunt is about besides crabs: the crab nest in Akihabara and the flag on Haruna.
import * as THREE from 'three';
import { crabTex } from './cockpit.js';
const V = THREE.Vector3, col = new THREE.Color();
export const NEST = { r: 4.7, h: 5.2, eggs: 6, ring: 6.3, walk: 9.6, guards: 17, back: 10 };
// a heap of planks, road signs and cones, merged into one mesh
function heap() {
  const P = [], C = []; let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new V(), n = new V();
  const add = (g, pos, rot, c) => { const u = g.index ? g.toNonIndexed() : g, a = u.attributes.position, b = u.attributes.normal; m.compose(pos, q.setFromEuler(e.set(...rot, 'YXZ')), new V(1, 1, 1)); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); n.fromBufferAttribute(b, i).applyQuaternion(q); const k = 0.55 + 0.45 * (n.y * 0.6 + n.x * 0.25 + 0.4); col.set(c); C.push(col.r * k, col.g * k, col.b * k); } };
  add(new THREE.CylinderGeometry(3.2, 4.5, 4.4, 12, 1), new V(0, 2.2, 0), [0, 0, 0], 0x4a3426); // the dark inside
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, y = r() * 5, R = 4.6 - y * 0.2 + r() * 0.5; add(new THREE.BoxGeometry(3 + r() * 3.4, 0.14, 0.5 + r() * 0.35), new V(Math.cos(a) * R, y + 0.2, Math.sin(a) * R), [r() * 1.2 - 0.6, -a + Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.7], [0xd9b27a, 0xb98d55, 0x9a7444, 0xc79a62, 0x7d5a36][i % 5]); }
  for (let i = 0; i < 10; i++) { const a = r() * 6.283, y = 2 + r() * 3, R = 5; add(new THREE.BoxGeometry(1.6, 1.6, 0.08), new V(Math.cos(a) * R, y, Math.sin(a) * R), [(r() - 0.5) * 0.6, -a + Math.PI / 2, r()], [0x1f5fd0, 0xd8322c, 0xf2c230, 0x33e1ff, 0xff3d8b][i % 5]); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.283; add(new THREE.ConeGeometry(0.45, 1.3, 8), new V(Math.cos(a) * 5.4, 0.65 + (i % 3) * 1.6, Math.sin(a) * 5.4), [i % 3 ? r() * 2 : 0, r() * 6, 0], 0xff7a2a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
}
export class Nest {
  constructor(scene) {
    this.o = new THREE.Group(); this.o.visible = false; scene.add(this.o); this.x = this.z = this.y = 0; this.up = false; this.found = false; this.fall = 0; this.spot = -1; this.t = 0;
    this.heap = new THREE.Mesh(heap(), new THREE.MeshBasicMaterial({ vertexColors: true })); this.o.add(this.heap);
    const t = crabTex(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.queen = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 7.6).translate(0, 3.8, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xffb0d8 })); this.queen.position.y = 4.3; this.o.add(this.queen); // she turns on top like a weather vane
  }
  hide() { this.up = false; this.o.visible = false; }
  // a new hunt: another place than last time
  place(spots, y, pick) { let i = pick ?? Math.floor(Math.random() * spots.length); if (pick === undefined && i === this.spot) i = (i + 1) % spots.length; this.spot = i; [this.x, this.z] = spots[i]; this.y = y(this.x, this.z); this.up = true; this.found = false; this.fall = 0; this.o.visible = true; this.o.position.set(this.x, this.y, this.z); this.heap.scale.set(1, 1, 1); this.queen.rotation.set(0, 0, 0); this.queen.visible = true; }
  far(p) { return Math.hypot(p.x - this.x, p.z - this.z); }
  // where a ray meets the heap (an upright drum is close enough), or 1e9
  cast(o, d) { if (!this.up) return 1e9; const x = o.x - this.x, z = o.z - this.z, a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, c = x * x + z * z - NEST.r ** 2, q = b * b - a * c; if (q < 0 || a < 1e-9) return 1e9; const s = (-b - Math.sqrt(q)) / a, y = o.y + d.y * s - this.y; if (s > 0 && y < NEST.h) return s; const k = (this.y + NEST.h - o.y) / d.y; return d.y < 0 && k > 0 && Math.hypot(x + d.x * k, z + d.z * k) < NEST.r ? k : 1e9; }
  // keeps the mecha outside the ring of eggs
  push(p) { if (!this.up) return; const x = p.x - this.x, z = p.z - this.z, d = Math.hypot(x, z) || 1; if (d < NEST.walk) { p.x = this.x + x / d * NEST.walk; p.z = this.z + z / d * NEST.walk; } }
  burst() { this.up = false; this.fall = 0.001; }
  update(dt) { this.t += dt; if (!this.o.visible) return; if (!this.fall) { this.queen.rotation.y = this.t * 0.5; return; } this.fall += dt; const k = Math.max(0.12, 1 - this.fall * 0.7); this.heap.scale.set(1 + (1 - k) * 0.35, k, 1 + (1 - k) * 0.35); this.queen.rotation.x = Math.min(1.5, this.fall * this.fall * 1.1); this.queen.position.y = 4.3 * k; }
}
export class Flag {
  constructor(scene) {
    this.o = new THREE.Group(); this.o.visible = false; scene.add(this.o); this.t = 0; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 19, 8).translate(0, 9.5, 0), new THREE.MeshBasicMaterial({ color: 0xf1efe6 })); this.o.add(pole);
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#d8322c'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#f4ead2'; g.beginPath(); g.arc(128, 80, 50, 0, 7); g.fill(); g.fillStyle = '#d8322c'; g.beginPath(); g.moveTo(80, 106); g.lineTo(128, 40); g.lineTo(176, 106); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.g = new THREE.PlaneGeometry(9, 5.6, 14, 1).translate(4.6, 16, 0); this.o.add(new THREE.Mesh(this.g, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })));
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 90, 20, 1, true).translate(0, 45, 0), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.beam.renderOrder = 7; this.o.add(this.beam);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(7.4, 8, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); this.ring.position.y = 0.5; this.ring.renderOrder = 7; this.o.add(this.ring);
  }
  place(x, y, z) { this.o.visible = true; this.o.position.set(x, y, z); this.x = x; this.z = z; }
  hide() { this.o.visible = false; }
  update(dt) { if (!this.o.visible) return; this.t += dt; const p = this.g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 0.9 - this.t * 5) * 0.075 * x); } p.needsUpdate = true; this.ring.scale.setScalar(1 + 0.06 * Math.sin(this.t * 3)); }
}
