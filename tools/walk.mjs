// Makes data/walk.bin from the port's own triangles: where the mecha can walk. Run: node tools/walk.mjs [picture.ppm]
import fs from 'fs';
import { readPort } from './port.mjs';
const { T } = readPort(), C = 0.5, X0 = -132, Z0 = -65, W = 640, D = 485, col = Array.from({ length: W * D }, () => null);
for (let i = 0; i < T.length; i += 9) {
  const a = [T[i], T[i + 1], T[i + 2]], u = [T[i + 3] - a[0], T[i + 4] - a[1], T[i + 5] - a[2]], v = [T[i + 6] - a[0], T[i + 7] - a[1], T[i + 8] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = Math.abs(n[1]) / (Math.hypot(...n) || 1) > 0.7;
  const N = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2])) / 0.33));
  for (let p = 0; p <= N; p++) for (let q = 0; q <= N - p; q++) { const s = p / N, t = q / N, cx = Math.floor((a[0] + u[0] * s + v[0] * t - X0) / C), cz = Math.floor((a[2] + u[2] * s + v[2] * t - Z0) / C); if (cx < 0 || cz < 0 || cx >= W || cz >= D) continue; const y = a[1] + u[1] * s + v[1] * t; (col[cz * W + cx] ||= []).push(up ? y : y + 1000); }
}
// floor = highest flat thing low enough to be ground (the ramp inside the warehouse climbs to 3 m); blocked = anything between shin and head
const F = new Float32Array(W * D).fill(-9), B = new Uint8Array(W * D);
for (let k = 0; k < W * D; k++) { const c = col[k], x = X0 + (k % W + 0.5) * C, z = Z0 + (Math.floor(k / W) + 0.5) * C, cap = x > -76 && x < -15 && z > -50 && z < 3 ? 3.3 : 2.3; let f = -9; if (c) for (const y of c) if (y < cap && y > f) f = y; F[k] = f; if (f < -0.6) { B[k] = 1; continue; } for (let y of c) { if (y > 500) y -= 1000; if (y > f + 1.25 && y < f + 12) { B[k] = 1; break; } } }
// exact distance to the nearest blocked cell (two-pass parabola method, one axis at a time)
const dt1 = (f, n) => { const v = [0], z = [-1e9, 1e9], d = new Float32Array(n); for (let q = 1; q < n; q++) { let s; for (;;) { const p = v[v.length - 1]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); if (s <= z[v.length - 1] && v.length > 1) { v.pop(); z.length = v.length + 1; } else break; } v.push(q); z[v.length - 1] = s; z[v.length] = 1e9; } let k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } return d; };
const S = new Float32Array(W * D); for (let k = 0; k < W * D; k++) S[k] = B[k] || k % W === 0 || k % W === W - 1 || k < W || k >= W * (D - 1) ? 0 : 1e6;
for (let x = 0; x < W; x++) { const f = new Float32Array(D); for (let z = 0; z < D; z++) f[z] = S[z * W + x]; const d = dt1(f, D); for (let z = 0; z < D; z++) S[z * W + x] = d[z]; } for (let z = 0; z < D; z++) S.set(dt1(S.slice(z * W, z * W + W), W), z * W);
// 1 m corners
const w = 320, d = 243, out = Buffer.alloc(8 + 2 * w * d); [X0, Z0, w, d].forEach((v, i) => out.writeInt16LE(v, i * 2));
for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { let m = 1e9, fl = 0, n = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const cx = Math.max(0, i * 2 + a), cz = Math.max(0, j * 2 + b), k = Math.min(D - 1, cz) * W + cx; m = Math.min(m, Math.sqrt(S[k]) * C); if (F[k] > -0.6) { fl += F[k]; n++; } } out[8 + j * w + i] = Math.min(255, Math.round(m * 10)); out[8 + w * d + j * w + i] = Math.max(0, Math.min(255, Math.round(((n ? fl / n : 0) + 1) * 50))); }
fs.writeFileSync(new URL('../data/walk.bin', import.meta.url), out);
if (process.argv[2]) { const im = Buffer.alloc(W * D * 3); for (let k = 0; k < W * D; k++) { const r = Math.sqrt(S[k]) * C, f = F[k]; im.set(f < -0.6 ? [10, 20, 60] : B[k] ? [170, 40, 40] : r < 3.2 ? [90, 90, 40] : [60 + f * 40, 130 + f * 40, 90], k * 3); } fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P6 ${W} ${D} 255\n`), im])); }
