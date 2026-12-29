// Plywood crabs, people and (at a nest) eggs. An egg is a crab as far as aiming goes (kind 0) but has egg: true and its own picture. y is the height of the surface they stand on, r the way they face (0 = towards +z).
import * as THREE from 'three';
import { crabTex, workerTex, eggTex } from './cockpit.js';
const MAX = [24, 10, 6];
const V = THREE.Vector3;
const alpha = (t) => { const c = t.image, g = c.getContext('2d', { willReadFrequently: true }), w = 128, h = Math.round(128 * c.height / c.width), d = document.createElement('canvas'); d.width = w; d.height = h; const q = d.getContext('2d', { willReadFrequently: true }); q.drawImage(c, 0, 0, w, h); void g; const a = q.getImageData(0, 0, w, h).data; return (u, v) => u >= 0 && u < 1 && v > 0 && v <= 1 && a[(Math.floor((1 - v) * h) * w + Math.floor(u * w)) * 4 + 3] > 120; };
export class Targets {
  constructor(scene) {
    const tc = crabTex(), tw = workerTex(), te = eggTex(); for (const t of [tc, tw, te]) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
    this.alpha = [alpha(tc), alpha(tw), alpha(te)];
    const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), prop = new THREE.BoxGeometry(0.022, 0.62, 0.022).rotateX(0.18).translate(0, 0.3, -0.06);
    const kit = (tex, n) => { const m = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), n), p = new THREE.InstancedMesh(prop, new THREE.MeshBasicMaterial({ color: 0x9a7444 }), n * 2); m.frustumCulled = p.frustumCulled = false; scene.add(m, p); return [m, p]; };
    this.list = this.crabs = this.men = this.eggs = this.prey = []; this.kits = [kit(tc, MAX[0]), kit(tw, MAX[1]), kit(te, MAX[2])]; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.m = new THREE.Matrix4(); this.time = 0; this.rails = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0x4a4e57 }), MAX[0]); this.rails.frustumCulled = false; this.rails.count = 0; scene.add(this.rails); this.col = new THREE.Color();
  }
  // the boards of another place. turn: the road is walked the other way, so crabs face about. eggs: how many the nest there has
  load(layout, turn = false, eggs = 0) {
    const all = [...layout, ...Array.from({ length: eggs }, () => ({ x: 0, z: 0, e: 1, s: 3.1 }))];
    this.list = all.map((t) => { const s = t.s || 8, w = t.w ? 3.3 : s, h = t.w ? 7 : t.e ? 4.2 : s * 0.88; return { kind: t.w ? 1 : 0, egg: !!t.e, guard: !!t.g, pic: t.w ? 1 : t.e ? 2 : 0, x: t.x, z: t.z, y: t.y || 0, yaw: (t.r || 0) + (turn && !t.w ? Math.PI : 0), w, h, c: new V(t.x, (t.y || 0) + h * 0.52, t.z), r: t.w ? 3.8 * 0.9 : t.e ? 2.2 : s * 0.53, up: 1, known: 0, gone: 0, dim: 1, mv: null, rail: null, x0: t.x, z0: t.z, a: 0, va: 0, wob: 0, vw: 0, hp: t.e ? 6 : 3, seen: false, hot: false }; });
    this.prey = this.list.filter((t) => !t.kind); this.crabs = this.prey.filter((t) => !t.egg); this.eggs = this.prey.filter((t) => t.egg); this.men = this.list.filter((t) => t.kind); this.sets = [this.crabs, this.men, this.eggs]; this.sets.forEach((L, k) => { this.kits[k][0].count = L.length; this.kits[k][1].count = L.length * 2; }); this.lit = undefined; this.light(() => 1); this.place();
  }
  // stands a board somewhere else for this hunt
  move(t, x, y, z, yaw) { t.x0 = t.x = t.c.x = x; t.z0 = t.z = t.c.z = z; t.y = y; t.c.y = y + t.h * 0.52; t.yaw = yaw; t.rail = t.mv = null; }
  reset() { this.time = 0; for (const t of this.list) { t.up = 1; t.hp = t.egg ? 6 : 3; t.va = t.known = t.gone = 0; } }
  // rails: how far can each crab slide sideways before something is in the way or the ground ends? down(x, y, z) is the drop to what lies below, clear(from, to) looks for walls
  survey(down, clear) { for (const t of this.crabs) { const ux = Math.cos(t.yaw), uz = -Math.sin(t.yaw), go = (s) => { let d = 0; for (; d < 9; d += 0.5) { const e = d + 0.5 + t.w / 2, x = t.x0 + ux * s * e, z = t.z0 + uz * s * e; if (Math.abs(down(x, t.y + 1, z) - 1) > 0.25) break; if (![0.8, t.h * 0.5, t.h * 0.95].every((h) => clear(new V(t.x0, t.y + h, t.z0), new V(x, t.y + h, z)))) break; } return d * s; }, lo = go(-1), hi = go(1); t.rail = hi - lo > 2.5 ? { ux, uz, lo, hi } : null; } }
  patrol(on) { let n = 0; for (const t of this.crabs) { const q = t.mv = on ? t.rail : null; if (q) { const m = (q.lo + q.hi) / 2; q.w = 2.6 / (q.hi - q.lo) * 2; q.ph = Math.asin(Math.max(-1, Math.min(1, -m / ((q.hi - q.lo) / 2)))); const o = this.o; o.position.set(t.x0 + q.ux * m, t.y + 0.07, t.z0 + q.uz * m); o.rotation.set(0, t.yaw, 0); o.scale.set(q.hi - q.lo + t.w * 0.4, 1, 1); o.updateMatrix(); this.rails.setMatrixAt(n++, o.matrix); } this.slide(t); } this.rails.count = n; this.rails.instanceMatrix.needsUpdate = true; }
  slide(t) { const q = t.mv; let k = 0; if (q) k = (q.lo + q.hi) / 2 + (q.hi - q.lo) / 2 * Math.sin(q.ph + this.time * q.w); t.x = t.c.x = t.x0 + (q ? q.ux * k : 0); t.z = t.c.z = t.z0 + (q ? q.uz * k : 0); }
  light(f) { this.sets.forEach((L, k) => { if (!L.length) return; L.forEach((t, i) => this.kits[k][0].setColorAt(i, this.col.setScalar(f(t)))); this.kits[k][0].instanceColor.needsUpdate = true; }); }
  raise(t) { t.up = 1; t.hp = 3; t.va = t.gone = 0; }
  place() { for (const [k, L] of this.sets.entries()) { const [m, p] = this.kits[k]; L.forEach((t, i) => { const o = this.o; o.position.set(t.x, t.y, t.z); o.rotation.set(-t.a + t.wob, t.yaw, 0); o.scale.set(t.w, t.h, t.h); o.updateMatrix(); m.setMatrixAt(i, o.matrix); for (const s of [0, 1]) { this.m.makeTranslation((s ? 1 : -1) * 0.24, 0, 0); p.setMatrixAt(i * 2 + s, this.m.premultiply(o.matrix)); } }); m.instanceMatrix.needsUpdate = p.instanceMatrix.needsUpdate = true; } }
  // where a ray meets a standing board: { t, d, u, v, ring } or null
  hit(o, d, max) { let best = null; for (const t of this.list) { if (!t.up) continue; const nx = Math.sin(t.yaw), nz = Math.cos(t.yaw), k = d.x * nx + d.z * nz; if (Math.abs(k) < 1e-4) continue; const s = ((t.x - o.x) * nx + (t.z - o.z) * nz) / k; if (s <= 0 || s > max || (best && s > best.d)) continue;
      const x = o.x + d.x * s - t.x, y = o.y + d.y * s - t.y, z = o.z + d.z * s - t.z, u = (x * nz - z * nx) / t.w + 0.5, v = y / t.h; if (this.alpha[t.pic](u, v)) best = { t, d: s, ring: !t.kind && Math.hypot((u - 0.5) * t.w, (v - (t.egg ? 0.46 : 1 - 430 / 900)) * t.h) < t.w * (t.egg ? 0.26 : 142 / 1024) }; } return best; }
  shake(x, z, k) { for (const t of this.list) { const d = Math.hypot(t.x - x, t.z - z); if (t.up && d < 45) t.vw += (Math.random() < 0.5 ? -1 : 1) * k * 0.5 * (1 - d / 45); } }
  drop(t) { t.up = 0; t.va = 0.6; t.gone = 0; }
  update(dt) { this.time += dt; for (const t of this.list) { if (!t.up) t.gone += dt; else if (t.mv) this.slide(t); const goal = t.up ? 0 : 1.5; if (!t.up) { t.va += 7 * dt; t.a += t.va * dt; if (t.a > goal) { t.a = goal; t.va *= -0.25; } } else if (t.a > 0) t.a = Math.max(0, t.a - 2.2 * dt); t.vw += (-60 * t.wob - 5 * t.vw) * dt; t.wob += t.vw * dt; } this.place(); }
}
