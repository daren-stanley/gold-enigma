// Target positions round the loop. `top` stands a board on the containers under it. Run: node tools/layout.mjs  -> js/layout.js
import fs from 'fs';
import { readPort } from './port.mjs';
const { T } = readPort(), P = Math.PI;
const L = [
  { x: 50.6, z: 87, r: 0 }, { x: 74.5, z: 84.5, s: 6, r: -0.4, top: 1 }, { x: 7, z: 72, r: 1.35 }, { x: 1, z: 118, s: 6, r: 2.4, top: 1 }, { x: 13, z: 157, r: P }, { x: -39, z: 153, r: 1.35 },
  { x: -52, z: 90, s: 6.5, r: 0.9, top: 1 }, { x: -36, z: 46.5, r: 0 }, { x: -107, z: 6.5, r: 0 }, { x: 22, z: 12, r: -P / 2 }, { x: -66, z: -15, s: 7, r: P / 2, deck: 1 }, { x: 136, z: 71, s: 7, r: 2.2, top: 1 },
  { w: 1, x: 45.9, z: 99.5, r: 0 }, { w: 1, x: 4, z: 156, r: P }, { w: 1, x: -46, z: 48.5, r: 0.35 }, { w: 1, x: 17, z: 4.5, r: -P / 2 }, { w: 1, x: 153, z: 58, r: P },
];
const tops = (x, z, cap) => { let m = 0; for (let i = 0; i < T.length; i += 9) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = T.subarray(i, i + 9), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-6) continue; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * ay + v * by + (1 - u - v) * cy; if (y < cap && y > m) m = y; } return m; };
const out = L.map(({ top, deck, ...t }) => { const s = (t.s || 8) * 0.25, a = [-s, 0, s].map((k) => tops(t.x + Math.cos(t.r) * k, t.z - Math.sin(t.r) * k, top ? 14 : deck ? 3.3 : 2)); t.y = +Math.max(...a).toFixed(2); t.r = +t.r.toFixed(3); console.log(t, a.map((v) => v.toFixed(1)).join()); return t; });
fs.writeFileSync(new URL('../js/layout.js', import.meta.url), '// Made by tools/layout.mjs. w: dock worker, s: crab width in metres.\nexport default ' + JSON.stringify(out).replace(/\},/g, '},\n') + ';\n');
