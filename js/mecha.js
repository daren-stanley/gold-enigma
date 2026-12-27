// The Kestrel in Brawler mode, seen by its own pilot. The model comes from kestrel/ (a copy, owned by daren-stanley/Oblivion);
// this file only moves it: legs that step, arms that hold the rifle. Metres, the pilot's eye is the origin, forward is -z.
import * as THREE from 'three';
import { packKestrel } from '../kestrel/pack.js';
const V = THREE.Vector3, Q = THREE.Quaternion, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const CROUCH = 0.3, STRIDE = 1.8, PIVOT = new V(0, -0.5, 0.1), OFF = new V(0.8, -0.24, -1.65), LEAN = new V(0.12, -0.05, -0.32);
export class Mecha {
  constructor() {
    const k = this.k = packKestrel({ own: true }), N = this.N = k.K.nodes, S = this.S = k.K.size; k.K.set(2); this.root = k.root;
    for (const n of ['canopy', 'glow0', 'glow1']) N[n].visible = false;
    this.back = N.tub.parent.position.z; this.eye = -k.K.footY() - CROUCH;   // height of the pilot's eye over the soles, knees a little bent
    this.tub = N.tub.position.clone(); this.legs = [0, 1].map((j) => { const T = N['thigh' + j], p = new V().setFromMatrixPosition(T.matrixWorld), a = new V().setFromMatrixPosition(N['foot' + j].matrixWorld); a.y += CROUCH; return { T, K: N['shank' + j], F: N['foot' + j], p, home: a.sub(p), s: j ? 1 : -1 }; });
    this.shoulder = [0, 1].map((j) => N['sh' + j].position.clone()); this.rest = this.shoulder[0].clone(); this.gun = new THREE.Object3D(); this.gun.scale.setScalar(S.rifle); this.pods = [0, 1].map((j) => this.shoulder[j].clone().add(new V(0, 0.75, this.back)));
    this.reach = 1; this.muzzle = new V(0, 0.03, -5.2); this.v = [...Array(8)].map(() => new V()); this.m4 = new THREE.Matrix4(); this.up = new V(0, 1, 0); this.head0 = N.head.rotation.x;
  }
  // point: where to aim, in the machine's frame; kick 0 to 1
  aim(yaw, pitch, point, kick, dt, both) { // both: the left hand comes up to steady the rifle, if it can reach
    const { v, gun, S, N, k } = this, e = this.e ||= new THREE.Euler(0, 0, 0, 'YXZ'), L = S.upper + S.fore; e.set(pitch, yaw, 0); gun.position.copy(OFF).applyEuler(e).add(PIVOT); gun.position.z -= Math.abs(yaw) * 0.25;
    const d = v[0].copy(point).sub(gun.position).normalize(); e.set(Math.asin(d.y), Math.atan2(-d.x, -d.z), 0); gun.quaternion.setFromEuler(e); gun.position.addScaledVector(d, -kick * 0.3); gun.updateMatrix();
    N.rifle.position.copy(gun.position); N.rifle.position.z -= this.back; N.rifle.quaternion.copy(gun.quaternion);
    const hand = (g) => v[1].copy(g).applyQuaternion(gun.quaternion).add(N.rifle.position);
    this.arm(1, hand(S.gripR), 0); const g = v[2].copy(hand(S.gripL)), far = v[3].copy(this.rest).add(LEAN).distanceTo(g); this.reach += ((!both || far > (this.reach > 0.5 ? L * 0.94 : L * 0.985) ? 1 : 0) - this.reach) * (1 - Math.exp(-7 * dt)); const away = smooth(this.reach), S0 = this.shoulder[0].copy(this.rest).addScaledVector(LEAN, 1 - away); N.sh0.position.copy(S0); g.lerp(v[3].set(-1.75, -1.7, -1.3), away); this.arm(0, g, away);
    N.head.rotation.y = yaw * 0.45; N.head.rotation.x = this.head0 + pitch * 0.15;
  }
  arm(i, H, away) { // two-bone arm; away: 1 once the left hand has let go of the rifle
    const { v, S, k, m4 } = this, A = k.K.arm[i], s = i ? 1 : -1, P = this.shoulder[i], a = S.upper, b = S.fore, dir = v[4].copy(H).sub(P), d = Math.min(dir.length(), (a + b) * 0.995), u = (d * d + a * a - b * b) / (2 * d); dir.normalize(); const T = v[5].copy(P).addScaledVector(dir, d), pole = v[6].set(s * 0.45, -0.5, 1); if (!i) pole.lerp(v[7].set(-0.3, -1, -0.8), 1 - away);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const E = v[7].copy(P).addScaledVector(dir, u).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - u * u)));
    const seg = (o, p, q) => { o.position.copy(p); m4.lookAt(q, p, this.up); o.quaternion.setFromRotationMatrix(m4); }; seg(A.up, P, E); seg(A.fo, E, T); A.fist.position.copy(T); A.fist.quaternion.copy(this.gun.quaternion); A.fist.visible = true; A.noz.visible = false;
    if (away) A.fist.quaternion.slerp((this.q ||= new Q()).copy(A.fo.quaternion).multiply(this.flip ||= new Q().setFromAxisAngle(this.up, Math.PI)), away);
  }
  // phase: one per step; len: step length; way: walking direction, 0 ahead, left positive; gait: 0 standing, 1 full stride
  walk(phase, len, way, gait, sink = 0) { // sink: how far the body is down on its knees, or the feet drawn up
    const { S } = this, amp = Math.min(len / 2, STRIDE) * Math.min(1, gait * 1.4), a = S.thigh, b = S.shank;
    for (const l of this.legs) {
      const c = ((phase + (l.s > 0 ? 1 : 0)) % 2 + 2) % 2, swing = c < 1, t = swing ? smooth(c) : c - 1, f = swing ? -1 + 2 * t : 1 - 2 * t, lift = swing ? Math.sin(Math.PI * c) * (0.35 + 0.65 * Math.min(1, amp)) * Math.min(1, gait * 2) : 0, o = this.v[0].copy(l.home); // swing leg goes forward, the other carries
      o.z -= Math.cos(way) * f * amp; o.x -= Math.sin(way) * f * amp; o.y += lift + sink;
      const sp = Math.atan2(o.x, -o.y), down = Math.hypot(o.x, o.y), D = clamp(Math.hypot(down, o.z), b - a + 0.05, a + b - 0.002), dirA = Math.atan2(-o.z, down), hip = Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), kn = Math.acos(clamp((a * a + b * b - D * D) / (2 * a * b), -1, 1));
      l.T.rotation.set(dirA + hip, 0, sp); l.K.rotation.x = -(Math.PI - kn); l.F.rotation.set(-(dirA + hip - Math.PI + kn) - (swing ? Math.sin(Math.PI * c) * 0.35 * Math.min(1, amp) : 0), 0, -sp);
    }
  }
  // shift: how far the cockpit sits from the machine this frame, so the tub stays round the pilot while the body bounces
  finish(shift) { this.N.tub.position.copy(this.tub).add(shift); this.k.sync(); }
}
