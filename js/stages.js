// The places a hunt can happen in: the port, Akihabara by night and Haruna by day. Each has scenery (data/*.bin), a walk map, a start, a sky and boards to shoot.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { loadScenery } from './scenery.js';
import { WalkMap } from './walk.js';
import PORT from './layout.js';
import SPOTS from './spots.js';
// box: corner and size in metres of the square the map screen shows. fog: colour, start, end. srgb: true colours (see scenery.js)
export const STAGES = {
  port: { name: 'PORT', files: ['port.bin', 'walk.bin', 'line.json'], start: [52.5, 120, 0], box: [-152, -124, 360], layout: PORT, road: 17 },
  city: { name: 'AKIHABARA', files: ['city.bin', 'city.walk', 'city.line.json'], start: [-21, 22, 0], box: [-301, -383, 480], ...SPOTS.city, road: 14, blocks: 1, srgb: 1, fog: [0x1b1638, 60, 460], ground: [0x15161f, -0.4], lift: 0.55 },
  pass: { name: 'HARUNA', files: ['pass.bin', 'pass.walk', 'pass.line.json'], box: [-482, -787, 960], ...SPOTS.pass, road: 14, fog: [0xd5e4e6, 260, 1150], ground: [0x9fb48a, -52], slopes: 1 },
};
const got = {}, built = {}, busy = {}, bad = {};
// fetching can happen while he plays; building freezes a frame or two, so it waits for the blackout
export const fetchStage = (id) => (got[id] ||= Promise.all(STAGES[id].files.map((f) => fetch('data/' + f).then((r) => { if (!r.ok) throw new Error(f); return f.endsWith('json') ? r.json() : r.arrayBuffer(); }))).catch((e) => { got[id] = null; throw e; }));
export const stageFailed = (id) => !!bad[id];
export const stage = (id) => built[id];
export function buildStage(id) {
  if (built[id] || busy[id]) return busy[id]; bad[id] = false;
  return busy[id] = (async () => {
    const S = STAGES[id], [bin, walk, line] = await fetchStage(id), P = await loadScenery(id, false, id === 'port', bin, !!S.srgb); if (!P) throw new Error(id);
    P.root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    const w = { id, S, root: P.root, light: P.light, map: new WalkMap(walk), line, bvh: tree(P.root), start: S.start };
    if (S.slopes) { // a road from the summit to the valley: distance along it, and a start and a flag at each end
      const c = w.cum = [0]; for (let i = 1; i < line.length; i++) c.push(c[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      const end = (i, d) => ({ i, x: line[i][0], z: line[i][1], yaw: Math.atan2(-(line[i + d * 4][0] - line[i][0]), -(line[i + d * 4][1] - line[i][1])) }), n = line.length; w.ends = [end(12, 1), end(n - 13, -1)]; }
    built[id] = w; return w;
  })().catch((e) => { console.warn('stage', id, e); bad[id] = true; }).finally(() => { busy[id] = null; });
}
// one search tree over everything solid, for bullets and line of sight
function tree(root) {
  let nv = 0, ni = 0; const L = root.children.filter((m) => m.isMesh && (!m.material.transparent || (!m.material.map && m.material.opacity > 0.6))); for (const m of L) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni); let a = 0, b = 0; for (const m of L) { P.set(m.geometry.attributes.position.array, a * 3); const x = m.geometry.index.array; for (let i = 0; i < x.length; i++) I[b + i] = x[i] + a; a += m.geometry.attributes.position.count; b += x.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return new MeshBVH(g, { maxLeafTris: 8 });
}
// the map screen's picture: road, and in the city the blocks between the streets
export function drawMap(c, w) {
  const g = c.getContext('2d'), n = c.width, [bx, bz, size] = w.S.box, k = n / size, T = (p) => [(p[0] - bx) * k, (p[1] - bz) * k]; g.fillStyle = '#061212'; g.fillRect(0, 0, n, n);
  if (w.S.blocks) { const m = w.map, s = Math.ceil(m.c * k); g.fillStyle = '#123a30'; for (let j = 0; j < m.d; j++) for (let i = 0; i < m.w; i++) if (m.a[j * m.w + i] < 6) { const [x, y] = T([m.x0 + i * m.c, m.z0 + j * m.c]); g.fillRect(x - s / 2, y - s / 2, s, s); } }
  g.lineJoin = 'round'; for (const [q, s] of [[w.S.road + 4, '#1f8a55'], [w.S.road, '#0f4a32']]) { g.lineWidth = q * k; g.strokeStyle = s; g.beginPath(); w.line.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...T(p))); if (!w.S.slopes) g.closePath(); g.stroke(); }
}
// painted skies
const grad = (c, L) => { const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, c.height); L.forEach((a) => d.addColorStop(...a)); g.fillStyle = d; g.fillRect(0, 0, c.width, c.height); return g; };
export const SKY = {
  city() { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = grad(c, [[0, '#070817'], [0.3, '#141233'], [0.46, '#332452'], [0.5, '#4a2c5c'], [0.52, '#1b1638'], [1, '#1b1638']]); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (const [n, h, col, lit] of [[90, 46, '#231c44', 0], [70, 30, '#15122b', 0.4]]) for (let i = 0; i < n; i++) { const x = i / n * 2048, w = 14 + r() * 24, t = 8 + r() ** 2 * h; g.fillStyle = col; g.fillRect(x, 256 - t, w, t + 5); for (let k = 0; k < t * w * lit / 26; k++) { g.fillStyle = ['#ffd58a', '#9fd8ff', '#ff8ac0', '#ffe9c0'][Math.floor(r() * 4)]; g.fillRect(x + 2 + r() * (w - 5), 256 - t + 2 + r() * (t - 2), 1.6, 1.4); } }
    return c; },
  pass() { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = grad(c, [[0, '#3f8fd0'], [0.34, '#8fc6e6'], [0.49, '#d5e4e6'], [1, '#d5e4e6']]);
    for (const [y, a, col, p] of [[250, 13, '#b7ced9', 1.7], [254, 9, '#a3bfc6', 4.1]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 262); for (let x = 0; x <= 2048; x += 8) { const u = x / 2048 * 6.2832; g.lineTo(x, y - a * (0.6 * Math.sin(3 * u + p) + 0.35 * Math.sin(7 * u + p * 2) + 0.2 * Math.abs(Math.sin(19 * u + p)))); } g.lineTo(2048, 262); g.fill(); }
    return c; },
};
