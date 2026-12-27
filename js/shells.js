// Crabs that shoot back: slow paint shells on an arc. A crab flashes red first, then fires at where the mecha is standing, so walking on, ducking behind
// something, jumping or shooting the shell all work. Shells burst on anything solid.
import * as THREE from 'three';
const V = THREE.Vector3, MAX = 6;
export const SHELL = { speed: 27, drop: 6, wind: 0.9, near: 14, far: 105, side: 75 * Math.PI / 180, wide: 2.5 };
export class Shells {
  // cast(from, dir) finds the port; on: { wind(crab), fire(shell), trail(point), wall(point), hit(point, dir) }
  constructor(scene, cast, on) {
    this.list = []; this.cast = cast; this.on = on; this.wait = 0; this.crab = null; this.t = 0; this.a = new V(); this.b = new V(); this.o = new THREE.Object3D(); this.time = 0;
    const kit = (r, c, side) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshBasicMaterial({ color: c, side }), MAX); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }; this.m = [kit(0.55, 0xff7a1f, THREE.FrontSide), kit(0.68, 0x2a1408, THREE.BackSide)];
  }
  reset() { this.list.length = 0; if (this.crab) this.crab.wind = 0; this.crab = null; this.wait = 0; }
  // every: seconds between shots, 0 holds fire. eye: the pilot, foot: height of the soles, yaw: which way the mecha faces
  update(dt, every, crabs, eye, foot, yaw) {
    this.time += dt; const can = (t) => { const x = t.c.x - eye.x, z = t.c.z - eye.z, d = Math.hypot(x, z); if (!t.up || !t.seen || t.a > 0.2 || d < SHELL.near || d > SHELL.far) return false; const a = Math.atan2(-x, -z) - yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < SHELL.side; };
    if (this.crab) { const t = this.crab; if (!every || !t.up) { t.wind = 0; this.crab = null; } else { t.wind = this.t -= dt; t.vw += Math.sin(this.time * 50) * 14 * dt; if (this.t <= 0) { t.wind = 0; this.crab = null; if (t.seen) this.fire(t, eye); } } }
    else if (every && (this.wait += dt) > every) { const L = this.list.length < MAX ? crabs.filter(can) : []; if (L.length) { this.crab = L[Math.floor(Math.random() * L.length)]; this.t = SHELL.wind; this.wait = Math.random() * every * 0.3; this.on.wind(this.crab); } }
    let n = 0; for (let k = this.list.length - 1; k >= 0; k--) { const s = this.list[k]; s.v.y -= SHELL.drop * dt; const d = this.a.copy(s.v).multiplyScalar(dt), l = d.length(), dir = this.b.copy(d).divideScalar(l), h = this.cast(s.p, dir); s.life -= dt;
      if (h && h.distance < l + 0.3) { this.list.splice(k, 1); this.on.wall(s.p); continue; } s.p.add(d);
      if (Math.hypot(s.p.x - eye.x, s.p.z - eye.z) < SHELL.wide && s.p.y > foot && s.p.y < eye.y + 1.8) { this.list.splice(k, 1); this.on.hit(s.p, dir); continue; }
      if (s.life < 0 || s.p.y < -6) { this.list.splice(k, 1); continue; } if ((s.s -= dt) <= 0) { s.s = 0.06; this.on.trail(s.p); }
      const o = this.o; o.position.copy(s.p); o.rotation.set(this.time * 7, this.time * 5, 0); o.updateMatrix(); for (const m of this.m) m.setMatrixAt(n, o.matrix); n++; }
    for (const m of this.m) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
  fire(t, eye) { const p = t.c.clone(); p.y += t.h * 0.2; const d = this.a.copy(eye).sub(p); d.y -= 1.2; p.addScaledVector(this.b.set(d.x, 0, d.z).normalize(), 1.2); const T = Math.max(0.9, d.length() / SHELL.speed), s = { p, v: d.clone().divideScalar(T), life: T + 3, s: 0 }; s.v.y += SHELL.drop * T / 2; this.list.push(s); this.on.fire(s); }
  // a bullet moving l metres along d from o: does it meet a shell?
  shot(o, d, l) { for (let k = 0; k < this.list.length; k++) { const s = this.list[k], q = this.a.copy(s.p).sub(o), u = Math.max(0, Math.min(l, q.dot(d))); if (q.addScaledVector(d, -u).lengthSq() < 1.7) { this.list.splice(k, 1); return s; } } return null; }
  // seconds until the closest one arrives, 99 when none is coming
  soon(eye) { let b = 99; for (const s of this.list) b = Math.min(b, Math.hypot(s.p.x - eye.x, s.p.z - eye.z) / (Math.hypot(s.v.x, s.v.z) || 1)); return b; }
}
