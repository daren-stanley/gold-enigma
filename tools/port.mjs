// Reads data/port.bin (Slideways' baked Yokohama scenery) in node: day triangles as a flat [x,y,z]*3 list, game metres.
import fs from 'fs';
import { raiseDoors } from '../js/doors.js';
export function readPort(file = new URL('../data/port.bin', import.meta.url)) {
  const b = fs.readFileSync(file), hl = b.readUInt32LE(0), H = JSON.parse(b.subarray(4, 4 + hl)), base = 4 + hl, B = H.bounds.d;
  const lo = [B.x0, B.y0, B.z0], sp = [B.x1 - B.x0, B.y1 - B.y0, B.z1 - B.z0], T = [];
  for (const g of H.groups) { if (!(g.m & 1)) continue;
    const n = g.pos[1] / 2, P = new Float32Array(n); for (let k = 0; k < n; k++) P[k] = lo[k % 3] + (b.readInt16LE(base + g.pos[0] + k * 2) / 32767 + 1) / 2 * sp[k % 3];
    raiseDoors(P);
    const m = g.idx[1] / 2; for (let k = 0; k < m; k++) { const i = b.readUInt16LE(base + g.idx[0] + k * 2) * 3; T.push(P[i], P[i + 1], P[i + 2]); } }
  return { T: new Float32Array(T), H, B };
}
