// The one-seat cockpit for the Kestrel, and the target art. Metres, the pilot's eyes at 0,0,0, looking to -z. No port or hunt code in here: Oblivion will copy it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { G3, toon, outlined, at, box, cyl, between, plate, basic } from '../kestrel/kit.js';
const RED = 0xc93a2c, YEL = 0xf0b429;
const caps = (r, l, c, k = 0.0018) => outlined(new THREE.CapsuleGeometry(r, l, 2, 8), toon(c), k);
const cv = (w, h, f, old) => { if (old) { const g = old.image.getContext('2d'); g.save(); g.clearRect(0, 0, w, h); f(g, w, h); g.restore(); old.needsUpdate = true; return old; } const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const plane = (w, h, t, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, ...o }));

// ---- CRT screens
const GR = '#6dffa0', AM = '#ffc14a', RD = '#ff5b45';
const crt = (f, W = 640, H = 480, old) => cv(W, H, (g, w, h) => {
  const b = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 420); b.addColorStop(0, '#0a1c1c'); b.addColorStop(1, '#030808'); g.fillStyle = b; g.fillRect(0, 0, w, h);
  g.shadowBlur = 12; g.lineWidth = 5; g.lineJoin = 'round'; f(g, w, h); g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.24)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2.5);
}, old);
const pen = (g, c) => { g.strokeStyle = g.fillStyle = g.shadowColor = c; };
const F = (n) => `700 ${n}px "Share Tech Mono","DejaVu Sans Mono",monospace`, CY = '#6fd3ff';
export const gunScreen = (s, old) => crt((g, w, h) => {
  pen(g, GR); g.lineWidth = 4; g.save(); g.translate(18, 14); g.scale(0.7, 0.75); g.beginPath();
  [[20, 150], [60, 150], [60, 130], [330, 130], [350, 112], [430, 112], [430, 138], [600, 138], [600, 156], [430, 156], [430, 192], [330, 192], [318, 280], [270, 280], [276, 196], [190, 196], [172, 256], [132, 256], [142, 200], [60, 214], [20, 236]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.stroke(); g.restore();
  pen(g, AM); g.font = F(118); g.fillText(s.load ? '--' : String(s.n).padStart(2, '0'), 40, 350); pen(g, CY); g.font = F(38); g.fillText('/' + s.max, 190, 350); g.fillText(s.load ? 'LOAD' : s.burst ? 'BURST' : 'SINGLE', 318, 350);
  for (let i = 0; i < 20; i++) { pen(g, i < s.n / s.max * 20 ? GR : '#1c4434'); g.fillRect(40 + i * 20.4, 382, 13, 34); }
  pen(g, '#2b6f8c'); g.lineWidth = 2; g.beginPath(); g.moveTo(30, 444); g.lineTo(w - 30, 444); g.stroke();
  for (let i = 0; i < 8; i++) { pen(g, i < s.mis ? AM : '#4d4020'); const x = 62 + i * 51; g.beginPath(); g.moveTo(x, 470); g.lineTo(x + 11, 496); g.lineTo(x + 11, 548); g.lineTo(x + 20, 566); g.lineTo(x - 20, 566); g.lineTo(x - 11, 548); g.lineTo(x - 11, 496); g.closePath(); i < s.mis ? g.fill() : g.stroke(); }
}, 480, 600, old);
export const setupScreen = (s, old) => crt((g, w, h) => {
  pen(g, AM); g.font = F(46); g.fillText('SETUP', 30, 66); pen(g, CY); g.font = F(28); g.textAlign = 'right'; g.fillText(s.fps + ' FPS', w - 30, 62); g.textAlign = 'left';
  s.rows.forEach(([k, v], i) => { const y = 122 + i * 50, on = i === s.row; if (on) { g.shadowBlur = 0; g.fillStyle = 'rgba(255,193,74,.2)'; g.fillRect(16, y - 36, w - 32, 47); } pen(g, on ? AM : GR); g.font = F(36); g.fillText(k, 30, y); g.textAlign = 'right'; g.fillText(v, w - 30, y); g.textAlign = 'left'; });
  pen(g, CY); g.font = F(28); g.fillText('Y/X  up, down', 30, 530); g.fillText('B/A  more, less', 30, 570);
}, 480, 600, old);
// s: { kmh, mode, legs, arms, arm, max }; arm: armour plates left of max; amber marks what is working right now
export const bodyScreen = (s, old) => crt((g, W, H) => {
  const w = 640, LG = s.legs ? AM : GR, AR = s.arms ? AM : GR; g.save(); g.translate(-62, 40); g.scale(0.945, 1.0); g.lineWidth = 4; const P = (c, a) => { pen(g, c); g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.globalAlpha = 0.14; g.fill(); g.globalAlpha = 1; g.stroke(); }, S = (c, a) => { P(c, a); P(c, a.map(([x, y]) => [w - x, y])); };
  P(GR, [[300, 34], [340, 34], [352, 62], [342, 88], [320, 98], [298, 88], [288, 62]]); S(GR, [[296, 40], [276, 4], [288, 44]]); P(GR, [[256, 106], [384, 106], [396, 140], [364, 206], [340, 226], [300, 226], [276, 206], [244, 140]]); P(CY, [[300, 124], [340, 124], [332, 156], [308, 156]]);
  S(GR, [[238, 100], [186, 84], [160, 116], [168, 152], [226, 160]]); P(GR, [[172, 162], [212, 168], [204, 268], [160, 262]]); P(AR, [[468, 162], [428, 168], [436, 268], [480, 262]]);
  S(LG, [[314, 236], [262, 232], [240, 318], [296, 326]]); S(LG, [[296, 336], [238, 326], [214, 424], [232, 436], [288, 436]]); S(LG, [[288, 444], [226, 442], [192, 464], [296, 464]]); g.restore();
  g.textAlign = 'left'; g.font = F(34); pen(g, CY); g.fillText('KM/H', 24, 50); pen(g, AM); g.fillText(s.kmh, 24, 88); pen(g, CY); g.textAlign = 'right'; g.fillText('LEGS', W - 24, 50); pen(g, LG); g.fillText(s.mode, W - 24, 88);
  const n = s.max, q = (W - 48) / n; for (let i = 0; i < n; i++) { pen(g, i < s.arm ? (s.arm < n * 0.5 ? RD : s.arm < n ? AM : GR) : '#1c4434'); g.fillRect(24 + i * q, 556, q - 10, 24); } pen(g, CY); g.font = F(22); g.textAlign = 'left'; g.fillText('ARMOUR', 24, 544);
}, 480, 600, old);
export const pedScreen = (a, b, c, old) => crt((g, w) => { pen(g, c || CY); g.textAlign = 'center'; g.font = F(74); g.fillText(a, w / 2, 112); g.font = F(46); g.fillText(b, w / 2, 196); }, 460, 250, old);
// ---- targets: painted plywood
const rings = (g, x, y, r) => { [['#f4ead2', 1], ['#c93a2c', 0.8], ['#f4ead2', 0.58], ['#c93a2c', 0.36], ['#ffd34a', 0.15]].forEach(([c, k]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); g.strokeStyle = '#2a1a16'; g.lineWidth = 3; g.stroke(); }); };
const ply = (g, path) => { g.lineJoin = 'round'; g.strokeStyle = '#d9b27a'; g.lineWidth = 44; g.stroke(path); g.strokeStyle = '#6a4a28'; g.lineWidth = 6; };
export const crabTex = () => cv(1024, 900, (g, w) => {
  const sym = (f) => { f(); g.save(); g.translate(w, 0); g.scale(-1, 1); f(); g.restore(); };
  const shell = new Path2D('M250 420 Q290 210 512 190 Q734 210 774 420 L720 560 Q512 660 304 560 Z'), claw = new Path2D('M262 400 L150 330 L120 210 Q30 170 60 60 Q90 40 150 130 L158 170 L200 90 Q240 60 236 150 Q230 220 180 240 L205 300 L310 350 Z'), leg = new Path2D('M320 530 L210 600 L170 830 L225 830 L268 640 L370 590 Z'), leg2 = new Path2D('M410 580 L350 690 L345 840 L400 840 L410 710 L480 610 Z');
  sym(() => { for (const p of [claw, leg, leg2]) ply(g, p); }); ply(g, shell);
  sym(() => { for (const [p, c] of [[leg2, '#3a2f4a'], [leg, '#4a3a5c'], [claw, '#57456e']]) { g.fillStyle = c; g.fill(p); g.strokeStyle = '#17121f'; g.lineWidth = 9; g.stroke(p); } });
  g.fillStyle = '#57456e'; g.fill(shell); g.strokeStyle = '#17121f'; g.lineWidth = 10; g.stroke(shell);
  sym(() => { g.fillStyle = '#ff8a2a'; for (const [x, y, r] of [[250, 372, 20], [165, 255, 17], [238, 612, 16], [352, 700, 14], [430, 268, 20]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); } });
  rings(g, 512, 430, 142);
});
export const eggTex = () => cv(620, 840, (g) => { // round red and white middle at 54% down
  const b = new Path2D('M310 40 C480 40 590 300 590 500 C590 700 470 800 310 800 C150 800 30 700 30 500 C30 300 140 40 310 40 Z'); ply(g, b); g.fillStyle = '#e85aa0'; g.fill(b); g.save(); g.clip(b); g.fillStyle = '#ffd34a'; for (const [x, y, r] of [[150, 260, 38], [470, 250, 46], [310, 130, 34], [90, 560, 40], [540, 570, 36], [200, 730, 44], [430, 740, 38]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#17121f'; g.lineWidth = 6; g.stroke(); } g.restore(); g.strokeStyle = '#17121f'; g.lineWidth = 12; g.stroke(b); rings(g, 310, 454, 160);
});
export const workerTex = () => cv(420, 900, (g) => {
  const b = new Path2D('M150 190 L270 190 L330 260 L345 470 L300 480 L290 350 L290 850 L225 850 L212 560 L198 850 L130 850 L130 350 L120 480 L75 470 L90 260 Z'); ply(g, b); g.beginPath(); g.arc(210, 120, 74, 0, 7); g.strokeStyle = '#d9b27a'; g.lineWidth = 40; g.stroke();
  g.fillStyle = '#2f4a7c'; g.fill(b); g.fillStyle = '#ff8a1f'; g.fillRect(124, 200, 172, 270); g.fillStyle = '#e8f7a0'; g.fillRect(124, 290, 172, 26); g.fillRect(124, 390, 172, 26); g.strokeStyle = '#1a1c24'; g.lineWidth = 9; g.stroke(b);
  g.fillStyle = '#eec29a'; g.beginPath(); g.arc(210, 130, 60, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(210, 112, 70, Math.PI, 0); g.lineTo(296, 118); g.lineTo(124, 118); g.fill(); g.stroke(); g.fillStyle = '#1a1c24'; g.beginPath(); g.arc(190, 142, 6, 0, 7); g.arc(232, 142, 6, 0, 7); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(211, 156, 16, 0.3, 2.8); g.stroke();
});
// ---- the cockpit itself: 1 unit = 1 m, pilot's eyes at 0,0,0, looking to -z
const GUN = 0x4a4e57, GUN2 = 0x34373f, GUN3 = 0x212329, BLK = 0x15161a, SEAT = 0x585d68, GRIP = 0x2c4470, ICE = 0xb9e3ec, SK = 0.0011;
const vec = (p) => new THREE.Vector3(...p);
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
function sweep(pts, prof, c, k = 0.002, n = 26, ref = [1, 0, 0]) { // a chamfered bar bent along a curve
  const cu = new THREE.CatmullRomCurve3(pts.map(vec)), P = [], I = [], m = prof.length, X = vec(ref);
  for (let i = 0; i <= n; i++) { const o = cu.getPointAt(i / n), t = cu.getTangentAt(i / n), u = X.clone().addScaledVector(t, -X.dot(t)).normalize(), v = t.clone().cross(u); for (const [a, b] of prof) P.push(o.x + u.x * a + v.x * b, o.y + u.y * a + v.y * b, o.z + u.z * a + v.z * b); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return outlined(g, toon(c, { side: THREE.DoubleSide }), k);
}
const cham = (w, h, c) => [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
// small hardware, all lying on a panel's z = 0 face
const key = (w, h, c, g) => { const o = new THREE.Group(); at(box(w + 0.004, h + 0.004, 0.006, BLK, 0.0015, 0.0006), 0, 0, 0.002, 0, 0, 0, o); const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.008), g ? basic(c) : toon(c)); k.position.z = 0.005; o.add(k); return o; };
const knob = (r) => { const o = new THREE.Group(); at(cyl(r * 1.25, r * 1.3, 0.004, GUN3, 20, 0.0007), 0, 0, 0.002, Math.PI / 2, 0, 0, o); at(cyl(r * 0.82, r, 0.014, GUN, 10, SK), 0, 0, 0.01, Math.PI / 2, 0, 0, o); const l = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 0.9, 0.002), basic(0xffffff)); l.position.set(0, r * 0.4, 0.0185); const q = new THREE.Group(); q.add(l); q.rotation.z = rnd() * 4 - 2; o.add(q); return o; };
const tog = (up = rnd() < 0.5) => { const o = new THREE.Group(); at(cyl(0.0062, 0.007, 0.004, GUN, 6, 0.0007), 0, 0, 0.002, Math.PI / 2, 0, 0, o); o.add(between((l) => cyl(0.0032, 0.002, l, 0xc8ccd2, 8, 0.0007), [0, 0, 0.002], [0, up ? 0.011 : -0.011, 0.02])); return o; };
const guard = (c = RED) => { const o = new THREE.Group(); at(box(0.02, 0.03, 0.004, YEL, 0.001, 0.0007), 0, 0, 0.002, 0, 0, 0, o); at(box(0.015, 0.03, 0.013, c, 0.003, SK), 0, 0.003, 0.012, 0.35, 0, 0, o); return o; };
const lab = (t, w, h, c = '#dfe6ea') => plane(w, h, cv(Math.round(w * 6000), Math.round(h * 6000), (g, W, H) => { g.fillStyle = c; g.font = `700 ${H * 0.9}px "Open Sans",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H / 2, W); }));
const put = (P, o, x, y, rz = 0) => at(o, x, y, 0.0045, 0, 0, rz, P);
const screws = (P, l) => { for (const [x, y] of l) { put(P, cyl(0.0035, 0.0035, 0.003, 0x7b818c, 10, 0.0006), x, y).rotation.x = Math.PI / 2; } };
const lines = (P, l, c = 0x787e8a) => { for (const [a, b, w, h] of l) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic(c)); at(m, a, b, 0.0047, 0, 0, 0, P); } };
function mfd(w, h, tex, on) { // screen in a deep bezel, soft keys all round
  const q = new THREE.Group(), a = w / 2 + 0.019, b = h / 2 + 0.019, c = 0.012; const ring = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
  q.add(plate(ring, 0.012, on ? 0x6b5a30 : GUN, 0.0016, 0.003)); const bk = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.008, h + 0.008), basic(on ? 0xffc14a : 0x050608)); bk.position.z = 0.0155; q.add(bk); const m = plane(w, h, tex, { transparent: false }); m.position.z = 0.016; q.userData.screen = m; q.add(m);
  const n = Math.round(w / 0.03), k = Math.round(h / 0.03); for (const s of [-1, 1]) { for (let i = 0; i < n; i++) at(key(0.013, 0.0085, ICE), (i - (n - 1) / 2) * (w / n), s * (h / 2 + 0.0115), 0.0145, 0, 0, 0, q); for (let i = 0; i < k; i++) at(key(0.0085, 0.013, ICE), s * (w / 2 + 0.0115), (i - (k - 1) / 2) * (h / k), 0.0145, 0, 0, 0, q); }
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.05, depthWrite: false })); const pp = gl.geometry.attributes.position; [[-w / 2, h / 2], [w * 0.1, h / 2], [-w / 2, -h * 0.1], [-w * 0.2, -h * 0.02]].forEach((p, i) => pp.setXY(i, ...p)); gl.position.z = 0.0165; q.add(gl); return q;
}
export function glove(side) {
  const h = new THREE.Group(), X = side, S = 0x3c4238, L = 0x2a2d29, k = 0.0013;
  at(box(0.034, 0.084, 0.07, S, 0.014, k), X * 0.037, -0.005, 0.02, 0.1, X * 0.25, 0, h); at(box(0.012, 0.06, 0.044, L, 0.005, k), X * 0.055, 0, 0.02, 0.1, X * 0.25, 0, h);
  for (let i = 0; i < 4; i++) { const y = 0.029 - i * 0.021; h.add(between((l) => caps(0.0105, l, S, k), [X * 0.038, y, -0.012], [X * 0.017, y - 0.002, -0.043])); h.add(between((l) => caps(0.0099, l, L, k), [X * 0.013, y - 0.002, -0.0445], [X * -0.02, y - 0.003, -0.031])); }
  h.add(between((l) => caps(0.0125, l, S, k), [X * 0.036, 0.03, 0.032], [X * 0.026, 0.062, 0.012])); h.add(between((l) => caps(0.0113, l, L, k), [X * 0.025, 0.064, 0.01], [X * 0.008, 0.077, -0.004]));
  h.add(between((l) => outlined(new THREE.CylinderGeometry(0.031, 0.034, l, 14), toon(L), k), [X * 0.047, -0.014, 0.056], [X * 0.054, -0.024, 0.09])); h.add(between((l) => outlined(new THREE.CylinderGeometry(0.036, 0.04, l, 14), toon(0x565c50), k), [X * 0.054, -0.024, 0.09], [X * 0.064, -0.04, 0.15])); h.add(between((l) => outlined(new THREE.CylinderGeometry(0.0385, 0.039, l, 14), toon(0xb85a22), k), [X * 0.0575, -0.03, 0.108], [X * 0.0595, -0.033, 0.12]));
  return h;
}
function stick(side, lit) {
  const s = new THREE.Group(), X = side, k = 0.0013;
  at(plate(cham(0.052, 0.062, 0.016), 0.012, GUN3, k), 0, -0.15, 0.02, -Math.PI / 2, 0, 0, s); for (let i = 0; i < 4; i++) at(cyl(0.031 - i * 0.004, 0.036 - i * 0.004, 0.011, BLK, 18, k), 0, -0.13 + i * 0.011, 0.018 - i * 0.002, 0, 0, 0, s);
  at(cyl(0.014, 0.017, 0.04, GUN, 8, k), 0, -0.085, 0.008, 0.15, 0, 0, s); at(cyl(0.021, 0.021, 0.034, GRIP, 14, k), 0, -0.07, 0.006, 0, 0, Math.PI / 2, s);
  const h = new THREE.Group(); h.rotation.x = 0.2; s.add(h);
  at(box(0.034, 0.12, 0.05, GRIP, 0.01, k), 0, -0.012, 0, 0, 0, 0, h); for (let i = 0; i < 4; i++) at(box(0.036, 0.013, 0.014, 0x24395f, 0.004, k), 0, 0.029 - i * 0.021, -0.025, 0, 0, 0, h); at(box(0.03, 0.07, 0.012, 0x24395f, 0.004, k), 0, -0.01, 0.027, 0, 0, 0, h);
  // knuckle guard
  h.add(sweep([[X * -0.018, 0.05, -0.03], [X * -0.034, 0.035, -0.058], [X * -0.036, -0.02, -0.066], [X * -0.026, -0.062, -0.045], [X * -0.008, -0.074, -0.014]], cham(0.007, 0.0045, 0.002), GRIP, k, 14, [0, 0, 1]));
  const hd = new THREE.Group(); at(hd, X * -0.004, 0.066, -0.004, 0.62, X * -0.1, 0, h); at(plate([[-0.036, -0.034], [0.036, -0.034], [0.042, -0.02], [0.042, 0.018], [0.026, 0.038], [-0.026, 0.038], [-0.042, 0.018], [-0.042, -0.02]], 0.02, GRIP, k), 0, 0, 0, -Math.PI / 2, 0, 0, hd); at(plate([[-0.034, -0.03], [0.034, -0.03], [0.037, -0.018], [0.037, 0.016], [0.023, 0.033], [-0.023, 0.033], [-0.037, 0.016], [-0.037, -0.018]], 0.002, GUN3, 0.0008, 0.001), 0, 0.0245, 0, -Math.PI / 2, 0, 0, hd);
  const T = 0.028; at(cyl(0.0135, 0.0145, 0.004, BLK, 18, 0.0008), X * 0.016, T, 0.002, 0, 0, 0, hd); at(cyl(0.006, 0.007, 0.01, BLK, 12, 0.0008), X * 0.016, T + 0.005, 0.002, 0, 0, 0, hd); at(cyl(0.012, 0.0105, 0.006, GUN, 18, k), X * 0.016, T + 0.012, 0.002, -0.12, 0, 0.1 * X, hd);
  for (const [bx, bz, c] of [[-0.017, 0.013, lit[0]], [-0.019, -0.011, lit[1]]]) { at(cyl(0.0095, 0.0095, 0.003, BLK, 18, 0.0008), X * bx, T, bz, 0, 0, 0, hd); at(new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0075, 0.006, 18), basic(c)), X * bx, T + 0.003, bz, 0, 0, 0, hd); }
  at(box(0.05, 0.02, 0.018, 0xd22f27, 0.005, k), 0, 0.012, -0.044, 0.25, 0, 0, hd); at(box(0.013, 0.036, 0.016, 0xd22f27, 0.005, k), 0, 0.034, -0.04, 0.35, 0, 0, h);
  const gl = glove(X); gl.userData.dyn = 1; h.add(gl); s.userData.dyn = 1; s.userData.glove = gl; return s;
}
// a lever that swings about a pin in its slot: g takes the parts, in the slot's own measurements
const hinge = (base) => { const o = new THREE.Group(), g = new THREE.Group(); o.userData.dyn = 1; o.position.set(0, 0.008, 0.02); g.position.set(0, -0.008, -0.02); o.add(g); base.add(o); o.g = g; return o; };
export const SCREENS = { left: [-0.275, -0.36, -0.58, -0.45, 0.42], mid: [0, -0.385, -0.65, -0.45, 0], right: [0.275, -0.36, -0.58, -0.45, -0.42] }; // x, y, z, tilt, turn
export function cockpit(o) {
  const C = new THREE.Group(), refs = C.userData; sd = 7; const D2 = GUN2, k = 0.002;
  // the tub's inside: it hangs nose-down round the pilot, so its floor is behind him and its walls stand beside his elbows
  const W = at(new THREE.Group(), 0, 0, -0.42, -Math.PI / 2, 0, 0, C); at(box(0.94, 0.03, 2.1, GUN3, 0.005, k), 0, -0.9, -0.38, 0, 0, 0, W); at(box(0.94, 0.66, 0.03, GUN3, 0.005, k), 0, -0.58, -1.42, 0, 0, 0, W); at(box(0.94, 0.66, 0.03, GUN3, 0.005, k), 0, -0.55, 0.66, 0, 0, 0, W);
  for (const s of [-1, 1]) { at(box(0.03, 0.7, 2.1, GUN2, 0.005, k), s * 0.485, -0.57, -0.38, 0, 0, 0, W); at(box(0.05, 0.05, 2.15, GUN, 0.012, k), s * 0.475, -0.225, -0.38, 0, 0, 0, W); for (let i = 0; i < 9; i++) at(box(0.006, 0.02, 0.05, i % 3 ? GUN3 : YEL, 0.002, 0.0008), s * 0.448, -0.225, 0.4 - i * 0.2, 0, 0, 0, W);
    // hardware on the wall, facing the pilot. x runs towards the front, y up
    const T = at(new THREE.Group(), s * 0.468, -0.12, 0.13, 0, -s * Math.PI / 2, 0, C), f = -s;
    for (const [y0, y1, c] of [[0.13, 0.36, GUN], [-0.14, 0.11, GUN3], [-0.38, -0.16, GUN]]) at(plate([[-0.26, y0], [0.26, y0], [0.26, y1], [-0.26, y1]], 0.004, c, 0.0012, 0.002), 0, 0, -0.002, 0, 0, 0, T); screws(T, [[-0.25, 0.35], [0.25, 0.35], [-0.25, 0.1], [0.25, 0.1], [-0.25, -0.17], [0.25, -0.17]]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const q = rnd(); put(T, q < 0.45 ? tog() : q < 0.6 ? knob(0.011) : key(0.03, 0.015, q < 0.72 ? 0xffb42e : q < 0.78 ? RED : ICE, q > 0.7 && q < 0.86), -0.21 + i * 0.0525, 0.315 - r * 0.062); }
    for (let i = 0; i < 3; i++) put(T, guard(i ? 0x3a3d44 : RED), f * (0.19 - i * 0.045), 0.055); for (let i = 0; i < 4; i++) put(T, knob(0.015), f * (0.19 - i * 0.05), -0.03); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) put(T, key(0.02, 0.015, ICE), f * (-0.05 - i * 0.027), 0.065 - r * 0.026); put(T, key(0.014, 0.1, ICE, 1), f * -0.2, 0.02); put(T, key(0.014, 0.1, 0xffb42e, 1), f * -0.225, 0.02); lines(T, [[0, 0.013, 0.46, 0.0012], [f * -0.02, 0, 0.0012, 0.18]]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) put(T, i < 6 ? key(0.036, 0.018, [ICE, ICE, 0x3f78b8][r]) : tog(), f * (0.21 - i * 0.056), -0.205 - r * 0.058);
    // arm rest, with a shelf at its front end for the lever
    at(box(0.075, 0.035, 0.62, GUN2, 0.012, k), s * 0.33, -0.622, 0.02, 0, 0, 0, C); at(box(0.06, 0.03, 0.26, SEAT, 0.012, k), s * 0.33, -0.594, 0.2, 0, 0, 0, C); at(box(0.12, 0.03, 0.2, GUN2, 0.01, k), s * 0.38, -0.622, -0.4, 0, 0, 0, C);
    C.add(between((l) => cyl(0.011, 0.011, l, GUN, 10, SK), [s * 0.335, -0.62, -0.47], [s * 0.285, -0.43, -0.625])); C.add(between((l) => cyl(0.009, 0.009, l, GUN, 10, SK), [s * 0.25, -0.4, -0.64], [s * 0.05, -0.43, -0.7]));
    // seat
    at(outlined(new RoundedBoxGeometry(0.09, 0.14, 0.42, 1, 0.035), toon(SEAT), k), s * 0.235, -0.74, 0.12, 0.08, 0, 0, C); at(outlined(new RoundedBoxGeometry(0.17, 0.1, 0.46, 1, 0.04), toon(SEAT), k), s * 0.095, -0.8, 0.08, 0.12, 0, 0, C); at(outlined(new RoundedBoxGeometry(0.17, 0.6, 0.09, 1, 0.035), toon(SEAT), k), s * 0.1, -0.42, 0.33, 0.06, 0, 0, C); }
  at(box(0.44, 0.7, 0.05, GUN3, 0.03, k), 0, -0.4, 0.39, 0.06, 0, 0, C); at(outlined(new RoundedBoxGeometry(0.24, 0.2, 0.08, 1, 0.03), toon(GRIP), k), 0, 0.03, 0.29, 0, 0, 0, C);
  // three screens in a row; under them the glass runs on down to the feet
  for (const [n, w, h] of [['left', 0.132, 0.165], ['mid', 0.262, 0.19], ['right', 0.132, 0.165]]) { const g = new THREE.Group(), p = SCREENS[n]; g.rotation.order = 'YXZ'; at(g, p[0], p[1], p[2], p[3], p[4], 0, C); const m = mfd(w, h, o[n]); g.add(m); at(box(w * 0.7, h * 0.7, 0.03, GUN3, 0.008, k), 0, 0, -0.016, 0, 0, 0, g); refs[n] = m.userData.screen; refs[n].userData.dyn = 1;
    if (n === 'mid') [RED, 0xffb42e, 0x54e08a, 0x54e08a, 0xffb42e, RED].forEach((c, i) => at(key(0.022, 0.009, c, i > 0 && i < 5), (i - 2.5) * 0.034, h / 2 + 0.027, 0.004, 0, 0, 0, g)); }
  // hunt selector under the middle screen: a small screen and the dial
  const B = at(new THREE.Group(), 0, -0.565, -0.625, -0.78, 0, 0, C); at(plate([[-0.115, 0.045], [0.115, 0.045], [0.122, 0.03], [0.122, -0.035], [0.105, -0.05], [-0.105, -0.05], [-0.122, -0.035], [-0.122, 0.03]], 0.025, GUN2, k), 0, 0, -0.03, 0, 0, 0, B); refs.ped = at(mfd(0.095, 0.052, o.ped), -0.045, 0, -0.004, 0, 0, 0, B).userData.screen; refs.ped.userData.dyn = 1;
  const DL = refs.dial = new THREE.Group(); DL.userData.dyn = 1; at(DL, 0.072, -0.002, 0, 0, 0, 0, B); at(cyl(0.021, 0.025, 0.022, GUN, 14, SK), 0, 0, 0.013, Math.PI / 2, 0, 0, DL); at(box(0.009, 0.044, 0.014, YEL, 0.002, 0.0008), 0, 0, 0.028, 0, 0, 0, DL); for (let i = -2.5; i < 3; i++) { const a = i * 0.5; at(new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.009), basic(0xffffff)), 0.072 + Math.sin(a) * 0.034, -0.002 + Math.cos(a) * 0.034, 0.0005, 0, 0, -a, B); }
  // eject handle, at the front of the seat between the knees
  const st = cv(256, 32, (g) => { for (let i = -1; i < 9; i++) { g.fillStyle = i % 2 ? '#15161b' : '#eeb124'; g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 32, 32); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } }); st.wrapS = THREE.RepeatWrapping; st.repeat.set(3, 1);
  const E = at(new THREE.Group(), 0, -0.655, -0.17, -0.25, 0, 0, C); at(box(0.12, 0.06, 0.035, BLK, 0.005), 0, -0.01, 0, 0, 0, 0, E); at(box(0.05, 0.16, 0.03, GUN3, 0.005), 0, -0.1, 0, 0, 0, 0, E); const EH = refs.eject = new THREE.Group(); EH.userData.dyn = 1; E.add(EH); const path = new THREE.CatmullRomCurve3([[-0.05, -0.06, 0], [-0.05, -0.005, 0], [-0.053, 0.03, 0], [-0.04, 0.058, 0], [0.04, 0.058, 0], [0.053, 0.03, 0], [0.05, -0.005, 0], [0.05, -0.06, 0]].map(vec)); EH.add(outlined(new THREE.TubeGeometry(path, 32, 0.0095, 6), new THREE.MeshToonMaterial({ map: st, gradientMap: G3 }), 0.0015));
  refs.stickL = at(stick(-1, o.btnL), -0.33, -0.445, -0.2, 0, 0.06, 0, C); refs.stickR = at(stick(1, o.btnR), 0.33, -0.445, -0.2, 0, -0.06, 0, C);
  // loading lever (left) and power lever (right), at the front ends of the arm rests
  const LL = new THREE.Group(); at(LL, -0.4, -0.6, -0.42, 0, 0, 0, C); at(box(0.05, 0.016, 0.15, BLK, 0.004), 0, 0.004, 0, 0, 0, 0, LL); const LM = refs.load = hinge(LL); for (const x of [-0.016, 0.016]) LM.g.add(between((l) => box(0.007, l, 0.016, GUN, 0.002, SK), [x, 0, 0.02], [x, 0.1, -0.025])); at(box(0.062, 0.028, 0.03, YEL, 0.007, 0.0015), 0, 0.106, -0.028, -0.4, 0, 0, LM.g); at(box(0.064, 0.007, 0.032, BLK, 0.002, 0.0006), 0, 0.106, -0.028, -0.4, 0, 0, LM.g);
  const PL = new THREE.Group(); at(PL, 0.4, -0.6, -0.42, 0, 0, 0, C); at(box(0.07, 0.016, 0.12, BLK, 0.004), 0, 0.004, 0, 0, 0, 0, PL); const PM = refs.power = hinge(PL); for (const x of [-0.024, 0.024]) PM.g.add(between((l) => cyl(0.005, 0.005, l, 0x9aa1ad, 10, SK), [x, 0.01, 0.02], [x, 0.082, -0.02])); at(outlined(new THREE.CapsuleGeometry(0.0115, 0.06, 5, 12), toon(0xd22f27), 0.0015), 0, 0.086, -0.022, 0, 0, Math.PI / 2, PM.g);
  // charm
  const bird = cv(400, 300, (g) => { g.lineJoin = 'round'; const b = new Path2D('M380 92 L330 78 Q300 40 256 56 Q222 70 206 110 L120 150 L14 236 L40 248 L150 206 Q220 236 282 190 Q326 150 326 104 Z'); g.strokeStyle = '#e8c48a'; g.lineWidth = 20; g.stroke(b); g.fillStyle = '#1b2036'; g.fill(b); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(258, 168, 46, 30, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(180, 152, 40, 13, -0.45, 0, 7); g.fill(); g.fillStyle = '#2f6fd0'; g.beginPath(); g.moveTo(130, 176); g.lineTo(34, 236); g.lineTo(140, 196); g.fill(); g.fillStyle = '#f0b429'; g.beginPath(); g.moveTo(382, 92); g.lineTo(326, 76); g.lineTo(326, 104); g.fill(); });
  const ch = new THREE.Group(); ch.userData.dyn = 1; refs.charm = ch; at(ch, -0.3, 0.45, -0.64, 0, 0.25, o.swing || 0.14, C); at(cyl(0.001, 0.001, 0.1, 0xffffff, 5, 0.0005), 0, -0.05, 0, 0, 0, 0, ch); at(new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.056), new THREE.MeshBasicMaterial({ map: bird, alphaTest: 0.5, side: THREE.DoubleSide })), 0, -0.122, 0, 0, 0, 0, ch);
  return C;
}
