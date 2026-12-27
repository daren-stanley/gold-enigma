// Shoulder missiles: hold to lock, let go to fire. They climb out of the shoulders, corkscrew, and come down on what they locked.
import * as THREE from 'three';
const V = THREE.Vector3, MAX = 8, FWD = new V(0, 0, -1);
export class Missiles {
  constructor(scene, smoke, hit) {
    this.max = 8; this.n = 8; this.fly = []; this.wait = []; this.locks = []; this.t = 0; this.fill = 0; this.smoke = smoke; this.hit = hit;
    const g = new THREE.ConeGeometry(0.16, 1.1, 6).rotateX(-Math.PI / 2); this.m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xf1efe6 }), MAX); this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m); this.o = new THREE.Object3D(); this.a = new V(); this.b = new V();
  }
  reset() { this.n = this.max; this.fill = 0; this.fly.length = this.wait.length = this.locks.length = 0; }
  // one more lock each 0.28 s while held; pick(taken) returns the best target not yet taken
  aim(dt, on, pick) { let r = ''; this.locks = this.locks.filter((t) => t.up); if (on) { this.t -= dt; if (this.t <= 0) { this.t = 0.28; if (this.locks.length < this.n) { const t = pick(this.locks); if (t) { this.locks.push(t); r = 'lock'; } } } } else { this.t = 0; if (this.locks.length) { this.locks.forEach((t, i) => this.wait.push({ t, d: i * 0.09, i })); this.n -= this.locks.length; this.locks = []; r = 'fire'; } } return r; }
  // pods: two places in the world; back in the rack: one every 9 s
  update(dt, pods, launch) {
    let more = false; if (this.n < this.max) { this.fill += dt; if (this.fill > 9) { this.fill = 0; this.n++; more = true; } }
    for (let k = this.wait.length - 1; k >= 0; k--) { const w = this.wait[k]; if ((w.d -= dt) > 0) continue; this.wait.splice(k, 1); const p = pods[w.i & 1].clone(), L = p.distanceTo(w.t.c); this.fly.push({ t: w.t, p0: p, p1: p.clone().lerp(w.t.c, 0.35).add(this.a.set((Math.random() - 0.5) * L * 0.5, 7 + L * 0.16, (Math.random() - 0.5) * L * 0.5)), end: w.t.c.clone(), u: 0, T: Math.max(0.8, Math.min(2.4, L / 42)), ph: Math.random() * 6, at: p.clone(), s: 0 }); launch(p); }
    let n = 0; for (let k = this.fly.length - 1; k >= 0; k--) { const f = this.fly[k]; if (f.t.up) f.end.copy(f.t.c); f.u += dt / f.T; if (f.u >= 1) { this.fly.splice(k, 1); this.hit(f.end, f.t); continue; }
      const u = f.u * f.u * 0.45 + f.u * 0.55, q = 1 - u, w = Math.sin(Math.PI * Math.min(1, f.u)) * 1.6, a = f.ph + f.u * 16, p = this.a.copy(f.p0).multiplyScalar(q * q).addScaledVector(f.p1, 2 * q * u).addScaledVector(f.end, u * u); p.x += Math.cos(a) * w; p.y += Math.sin(a) * w;
      const d = this.b.copy(p).sub(f.at); if (d.lengthSq() > 1e-6) this.o.quaternion.setFromUnitVectors(FWD, d.normalize()); f.at.copy(p); this.o.position.copy(p); this.o.updateMatrix(); if (n < MAX) this.m.setMatrixAt(n++, this.o.matrix); if ((f.s -= dt) <= 0) { f.s = 0.03; this.smoke(p); } }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; return more;
  }
}
