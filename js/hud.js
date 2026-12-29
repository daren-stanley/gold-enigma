// Head-up display. Everything sits out at the distance of what it marks, so both eyes agree on it, but is given the depth
// of the glass: the cockpit hides it, the world never does.
import * as THREE from 'three';
export const GREEN = 0x7dffae, AMBER = 0xffcf5a, RED = 0xff6a52, ICE = 0x6fd3ff, UNIT = 1.5 / 2048 / 0.95; // one mockup pixel, as an angle
const GLASS = 1.5;
const patch = (m) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.z = (projectionMatrix[2][2] * -${GLASS} + projectionMatrix[3][2]) / ${GLASS} * gl_Position.w;`); }; m.customProgramCacheKey = () => 'glass'; return m; };
const mat = () => patch(new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
const M = mat();
// strokes: list of { l: [[x, y], ...], w, c, close, fill }, x right and y up, in mockup pixels
export function strokes(list, scale = 1) {
  const P = [], C = [], I = [], col = new THREE.Color();
  const v = (x, y, c, a) => { P.push(x * scale, y * scale, 0); col.set(c); C.push(col.r, col.g, col.b, a); return P.length / 3 - 1; };
  const draw = (s, extra, c, a) => { const L = s.close ? [...s.l, s.l[0]] : s.l;
    if (s.fill) { const b = s.l.map((p) => v(p[0], p[1], c, a)); for (let i = 1; i < b.length - 1; i++) I.push(b[0], b[i], b[i + 1]); if (!extra) return; }
    const w = (s.w || 0) / 2 + extra; for (let i = 0; i < L.length - 1; i++) { const [x0, y0] = L[i], [x1, y1] = L[i + 1], d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, e = s.butt ? extra : Math.min(w, 3) + extra * 0.5, nx = -uy * w, ny = ux * w;
      const a0 = v(x0 - ux * e + nx, y0 - uy * e + ny, c, a), b0 = v(x0 - ux * e - nx, y0 - uy * e - ny, c, a), a1 = v(x1 + ux * e + nx, y1 + uy * e + ny, c, a), b1 = v(x1 + ux * e - nx, y1 + uy * e - ny, c, a); I.push(a0, b0, a1, a1, b0, b1); } };
  for (const s of list) draw(s, 3.5, 0x002d19, 0.32);
  for (const s of list) draw(s, 0, s.c ?? GREEN, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}
export const arc = (r, a0 = 0, a1 = Math.PI * 2, n = 40, sy = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, Math.sin(a) * r * sy]; });
const mesh = (list, m = M) => { const o = new THREE.Mesh(strokes(list), m); o.renderOrder = 20; o.frustumCulled = false; return o; };

const CH = ' 0123456789:/.!ABCDEFGHIJKLMNOPQRSTUVWXYZ-+', CW = 48, CHH = 72;
function atlas() { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.font = '700 58px "Share Tech Mono","DejaVu Sans Mono","Droid Sans Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  [...CH].forEach((ch, i) => { const x = (i % 21) * CW + CW / 2, y = Math.floor(i / 21) * CHH + CHH / 2; g.strokeStyle = 'rgba(0,45,25,.5)'; g.lineWidth = 8; g.strokeText(ch, x, y, CW - 8); g.fillStyle = '#fff'; g.fillText(ch, x, y, CW - 8); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }
class Text { // every word on the glass in one draw; call begin(), add() ..., end()
  constructor(max = 140) { this.max = max; const g = this.g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < max; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    this.p = new Float32Array(max * 12); this.u = new Float32Array(max * 8); this.c = new Float32Array(max * 12); for (const [k, a, s] of [['position', this.p, 3], ['uv', this.u, 2], ['color', this.c, 3]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } g.setIndex(I);
    const m = mat(); m.map = atlas(); m.map.colorSpace = THREE.SRGBColorSpace; m.customProgramCacheKey = () => 'glassT'; this.o = new THREE.Mesh(g, m); this.o.renderOrder = 21; this.o.frustumCulled = false; this.v = new THREE.Vector3(); this.k = new THREE.Color(); }
  begin() { this.n = 0; }
  add(str, at, right, up, h, color, align = 0) { str = String(str); const w = h * CW / CHH, x0 = align < 0 ? 0 : align > 0 ? -str.length * w : -str.length * w / 2; this.k.set(color);
    for (let i = 0; i < str.length && this.n < this.max; i++) { const j = CH.indexOf(str[i]); if (j < 1) continue; const q = this.n++, cx = j % 21, cy = Math.floor(j / 21);
      for (let e = 0; e < 4; e++) { const X = x0 + (i + (e & 1)) * w, Y = (e < 2 ? 0.5 : -0.5) * h; this.v.copy(at).addScaledVector(right, X).addScaledVector(up, Y).toArray(this.p, (q * 4 + e) * 3); this.u[(q * 4 + e) * 2] = (cx + (e & 1)) * CW / 1024; this.u[(q * 4 + e) * 2 + 1] = 1 - (cy + (e < 2 ? 0 : 1)) * CHH / 256; this.k.toArray(this.c, (q * 4 + e) * 3); } } }
  end() { this.g.setDrawRange(0, this.n * 6); for (const k of ['position', 'uv', 'color']) this.g.attributes[k].needsUpdate = true; }
}
const FAR = 60, S = FAR * UNIT, V = THREE.Vector3;
export class Hud {
  constructor(maxT, maxW) {
    const root = this.root = new THREE.Group(), glass = this.glass = new THREE.Group(); glass.position.z = -FAR; glass.scale.setScalar(S); root.add(glass);
    // fixed marks: heading caret, pitch marks, legs ring
    const L = [{ l: [[0, 440], [-14, 416], [14, 416]], fill: 1 }]; for (const s of [-1, 1]) for (const [dy, l] of [[150, 90], [0, 130], [-150, 90]]) { const e = [s * (250 + l), dy]; if (dy < 0) for (let i = 0; i < l; i += 28) L.push({ l: [[s * (250 + i), dy], [s * (250 + Math.min(l, i + 18)), dy]], w: 3, butt: 1 }); else L.push({ l: [[s * 250, dy], e], w: 3 }); if (dy) L.push({ l: [e, [e[0], dy + (dy < 0 ? 16 : -16)]], w: 3 }); }
    glass.add(mesh(L));
    // compass: 48 ticks for a full turn, only the part near the middle is let through
    const tape = []; for (let i = -37; i <= 37; i++) tape.push({ l: [[i * 44, 0], [i * 44, ((i % 3) + 3) % 3 ? -16 : -34]], w: 4.5, butt: 1 });
    const tm = mat(), glassIt = tm.onBeforeCompile; this.off = { value: 0 }; tm.customProgramCacheKey = () => 'tape';
    tm.onBeforeCompile = (s) => { glassIt(s); s.uniforms.uOff = this.off; s.vertexShader = 'uniform float uOff;\nvarying float vX;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = position.x + uOff;'); s.fragmentShader = 'varying float vX;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(470.0, 540.0, abs(vX));'); };
    this.tape = mesh(tape, tm); this.tape.position.y = 490; glass.add(this.tape);
    const legs = this.legs = new THREE.Group(); legs.position.set(700, 340, 0); legs.scale.set(1, 0.42, 1); glass.add(legs); legs.add(mesh([{ l: arc(105), w: 6 }])); this.arrow = mesh([{ l: [[0, 150], [30, 96], [-30, 96]], fill: 1 }]); legs.add(this.arrow);
    this.feet = [-1, 1].map((s) => { const foot = arc(1, 0, Math.PI * 2, 20).map(([x, y]) => [x * 17 + s * 30, y * 44]), a = mesh([{ l: foot, w: 5 }]), b = mesh([{ l: foot, fill: 1 }]); legs.add(a, b); return b; });
    // reticle (where the gun really points), pointer dot, turn arrows
    const ret = this.ret = new THREE.Group(); root.add(ret); this.wide = new THREE.Group(); ret.add(this.wide); const cross = [0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2; return { l: [[Math.cos(a) * 48, Math.sin(a) * 48], [Math.cos(a) * 92, Math.sin(a) * 92]], w: 4.5 }; });
    ret.add(this.cross = mesh([{ l: arc(62), w: 5 }, ...cross, { l: arc(5, 0, Math.PI * 2, 10), fill: 1 }]));
    this.ammo = mesh([{ l: arc(122, -0.55, 0.55, 30), w: 14, butt: 1 }]); this.ammoN = 30 * 6; this.wide.add(this.ammo); const ab = mesh([{ l: arc(122, -0.55, 0.55, 20), w: 3 }]); this.wide.add(ab);
    this.dot = mesh([{ l: arc(13, 0, Math.PI * 2, 16), w: 5, c: AMBER }]); root.add(this.dot);
    this.turn = [-1, 1].map((s) => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const x = s * (170 + k * 44); g.add(mesh([{ l: [[x - s * 18, 44], [x + s * 16, 0], [x - s * 18, -44]], w: 11, c: AMBER }])); } this.wide.add(g); return g; });
    // brackets round the crabs, crossed ring round the workers
    const br = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) br.push({ l: [[i, j * 0.68], [i, j], [i * 0.68, j]].map(([x, y]) => [x * 100, y * 100]), w: 7, c: 0xffffff });
    const inst = (list, n) => { const o = new THREE.InstancedMesh(strokes(list), M, n); o.frustumCulled = false; o.renderOrder = 19; o.count = 0; return o; };
    this.br = inst(br, maxT); for (let i = 0; i < maxT; i++) this.br.setColorAt(i, new THREE.Color(GREEN)); this.no = inst([{ l: arc(100, 0, Math.PI * 2, 32), w: 9, c: RED }, { l: [[-70, 70], [70, -70]], w: 9, c: RED }], maxW);
    this.lock = inst([{ l: [[0, 135], [135, 0], [0, -135], [-135, 0]], close: 1, w: 12, c: 0xff8a2a }], 8); this.text = new Text(260); this.world = new THREE.Group(); this.world.add(this.br, this.no, this.lock); root.add(this.text.o);
    this.X = new V(1, 0, 0); this.Y = new V(0, 1, 0); this.p = new V(); this.r = new V(); this.u = new V(); this.o = new THREE.Object3D();
  }
  // h: everything the glass shows this frame. Directions are in the cockpit frame.
  update(h) {
    const T = this.text, X = this.X, Y = this.Y, put = (s, x, y, size, c = GREEN, a = 0) => T.add(s, this.p.set(x * S, y * S, -FAR), X, Y, size * S, c, a); T.begin();
    const px = 44 / (7.5 * Math.PI / 180), off = ((h.yaw * px) % 2112 + 2112) % 2112; const tx = off > 1056 ? off - 2112 : off; this.tape.position.x = tx; this.off.value = tx;
    ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'].forEach((n, i) => { let x = -i * 264 + off; x = ((x + 1056) % 2112 + 2112) % 2112 - 1056; if (h.on && Math.abs(x) < 500) put(n, x, 518, 40); });
    if (h.on && h.mark) { const mx = Math.atan2(Math.sin(h.yaw - h.mark.yaw), Math.cos(h.yaw - h.mark.yaw)) * px, cx = Math.max(-480, Math.min(480, mx)); put(h.mark.text, cx, 388, 36, AMBER); } if (h.on) put(h.time, 700, 490, 48); if (h.on)  { put(h.aim || (h.total ? String(h.hits).padStart(2, '0') + '/' + h.total : h.hits + ' DOWN'), 700, 425, h.total && !h.aim ? 62 : 48); put(h.score, -700, 490, 62); put('SCORE', -700, 540, 30); if (h.combo > 1) put('X' + h.combo, -700, 420, 56, AMBER); if (h.locks) put(h.locks + ' LOCKED', 0, -330, 44, 0xff8a2a); } this.glass.visible = h.on;
    this.arrow.visible = h.moving; this.arrow.rotation.z = h.legs; this.feet[0].visible = h.foot < 0; this.feet[1].visible = h.foot > 0; if (h.on && h.alt >= 0) put('UP ' + h.alt.toFixed(1) + ' M', 700, 262, 34, AMBER); else if (h.stride || h.low) put(h.low ? 'LOW' : 'RUN', 700, 262, 30, AMBER); if (h.on && h.arm < h.armMax) put('ARMOUR ' + h.arm, -700, 350, 40, h.arm < 3 ? RED : AMBER); if (h.on && h.soon < 2.5 && (h.t * 5) % 1 < 0.7) put('INCOMING', 0, 350, 44, RED);
    this.aimAt(this.ret, h.gun, h.dist); this.aimAt(this.dot, h.ptr, h.dist); this.ret.visible = h.armed; this.dot.visible = h.armed && !h.zoom; this.cross.visible = !h.zoom; this.wide.scale.setScalar(h.zoom ? 2 : 1);
    this.ammo.geometry.setDrawRange(180, Math.max(0, Math.round(30 * h.ammo)) * 6);
    this.turn[0].visible = h.turn > 0.02; this.turn[1].visible = h.turn < -0.02; for (const g of this.turn) g.children.forEach((c, k) => { c.visible = (h.t * 5 - k + 30) % 3 < 2; });
    if (h.msg) put(h.msg, 0, 262, 56, h.msgC ?? AMBER); if (h.sub) put(h.sub, 0, 206, 34, h.msgC ?? AMBER); if (h.foot2) put(h.foot2, 0, 158, 34, AMBER);
    for (const g of h.tags) { const f = Math.hypot(g.p.x, g.p.z) || 1; this.r.set(-g.p.z / f, 0, g.p.x / f); T.add(Math.round(g.d), this.p.copy(g.p).addScaledVector(this.r, g.r * 1.15), this.r, Y, g.d * UNIT * 40, g.hot ? AMBER : g.seen ? GREEN : ICE, -1); }
    T.end();
  }
  aimAt(o, d, dist) { o.position.copy(d).multiplyScalar(dist); o.quaternion.setFromUnitVectors(this.o.up.set(0, 0, -1), d); this.o.up.set(0, 1, 0); o.scale.setScalar(dist * UNIT); }
  marks(list, kind, eye, camQ) { // world space
    const m = [this.br, this.no, this.lock][kind], o = this.o; let n = 0; const c = this._c ||= new THREE.Color();
    for (const t of list) { if (n >= m.instanceMatrix.count) break; const d = t.c.distanceTo(eye); o.position.copy(t.c); o.lookAt(eye); o.scale.setScalar(Math.max(t.r, d * 0.028) / 100); o.updateMatrix(); m.setMatrixAt(n, o.matrix); if (!kind) m.setColorAt(n, c.set(t.wind > 0 ? (t.wind * 8 % 1 < 0.6 ? RED : 0xffffff) : t.hot ? AMBER : t.seen ? GREEN : ICE)); n++; }
    m.count = n; m.instanceMatrix.needsUpdate = true; if (!kind && m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}
