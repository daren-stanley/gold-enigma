// Plywood crabs and dock workers. y is the height of the surface they stand on, r the way they face (0 = towards +z).
import * as THREE from 'three';
import { crabTex, workerTex } from './cockpit.js';
import LAYOUT from './layout.js';
const V = THREE.Vector3;
const alpha = (t) => { const c = t.image, g = c.getContext('2d', { willReadFrequently: true }), w = 128, h = Math.round(128 * c.height / c.width), d = document.createElement('canvas'); d.width = w; d.height = h; const q = d.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0, w, h); void g; const a = q.getImageData(0, 0, w, h).data; return (u, v) => u >= 0 && u < 1 && v > 0 && v <= 1 && a[(Math.floor((1 - v) * h) * w + Math.floor(u * w)) * 4 + 3] > 120; };
export class Targets {
  constructor(scene) {
    const tc = crabTex(), tw = workerTex(); for (const t of [tc, tw]) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
    this.alpha = [alpha(tc), alpha(tw)];
    const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), prop = new THREE.BoxGeometry(0.022, 0.62, 0.022).rotateX(0.18).translate(0, 0.3, -0.06);
    const kit = (tex, n) => { const m = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), n), p = new THREE.InstancedMesh(prop, new THREE.MeshBasicMaterial({ color: 0x9a7444 }), n * 2); m.frustumCulled = p.frustumCulled = false; scene.add(m, p); return [m, p]; };
    this.list = LAYOUT.map((t) => { const s = t.s || 8, w = t.w ? 3.3 : s, h = t.w ? 7 : s * 0.88; return { kind: t.w ? 1 : 0, x: t.x, z: t.z, y: t.y || 0, yaw: t.r || 0, w, h, c: new V(t.x, (t.y || 0) + h * 0.52, t.z), r: t.w ? 3.8 * 0.9 : s * 0.53, up: 1, a: 0, va: 0, wob: 0, vw: 0, hp: 3, seen: false, hot: false }; });
    this.crabs = this.list.filter((t) => !t.kind); this.men = this.list.filter((t) => t.kind); this.kits = [kit(tc, this.crabs.length), kit(tw, this.men.length)]; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.m = new THREE.Matrix4(); this.place();
  }
  reset() { for (const t of this.list) { t.up = 1; t.hp = 3; t.va = 0; } }
  place() { for (const [k, L] of [[0, this.crabs], [1, this.men]]) { const [m, p] = this.kits[k]; L.forEach((t, i) => { const o = this.o; o.position.set(t.x, t.y, t.z); o.rotation.set(-t.a + t.wob, t.yaw, 0); o.scale.set(t.w, t.h, t.h); o.updateMatrix(); m.setMatrixAt(i, o.matrix); for (const s of [0, 1]) { this.m.makeTranslation((s ? 1 : -1) * 0.24, 0, 0); p.setMatrixAt(i * 2 + s, this.m.premultiply(o.matrix)); } }); m.instanceMatrix.needsUpdate = p.instanceMatrix.needsUpdate = true; } }
  // where a ray meets a standing board: { t, d, u, v, ring } or null
  hit(o, d, max) { let best = null; for (const t of this.list) { if (!t.up) continue; const nx = Math.sin(t.yaw), nz = Math.cos(t.yaw), k = d.x * nx + d.z * nz; if (Math.abs(k) < 1e-4) continue; const s = ((t.x - o.x) * nx + (t.z - o.z) * nz) / k; if (s <= 0 || s > max || (best && s > best.d)) continue;
      const x = o.x + d.x * s - t.x, y = o.y + d.y * s - t.y, z = o.z + d.z * s - t.z, u = (x * nz - z * nx) / t.w + 0.5, v = y / t.h; if (this.alpha[t.kind](u, v)) best = { t, d: s, ring: !t.kind && Math.hypot((u - 0.5) * t.w, (v - (1 - 430 / 900)) * t.h) < t.w * 142 / 1024 }; } return best; }
  shake(x, z, k) { for (const t of this.list) { const d = Math.hypot(t.x - x, t.z - z); if (t.up && d < 45) t.vw += (Math.random() < 0.5 ? -1 : 1) * k * 0.5 * (1 - d / 45); } }
  drop(t) { t.up = 0; t.va = 0.6; }
  update(dt) { for (const t of this.list) { const goal = t.up ? 0 : 1.5; if (!t.up) { t.va += 7 * dt; t.a += t.va * dt; if (t.a > goal) { t.a = goal; t.va *= -0.25; } } else if (t.a > 0) t.a = Math.max(0, t.a - 2.2 * dt); t.vw += (-60 * t.wob - 5 * t.vw) * dt; t.wob += t.vw * dt; } this.place(); }
}
