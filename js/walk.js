// data/walk.bin, made by tools/walk.mjs: per 1 m grid corner, distance to the nearest thing the mecha would hit (0.1 m steps)
// and floor height (2 cm steps from -1 m).
export class WalkMap {
  constructor(buf) { const h = new Int16Array(buf, 0, 4); [this.x0, this.z0, this.w, this.d] = h; const n = this.w * this.d; this.a = new Uint8Array(buf, 8, n); this.f = new Uint8Array(buf, 8 + n, n); }
  s(A, x, z) { const u = Math.max(0, Math.min(this.w - 1.001, x - this.x0)), v = Math.max(0, Math.min(this.d - 1.001, z - this.z0)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * this.w + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + this.w] * (1 - a) + A[k + this.w + 1] * a) * b; }
  room(x, z) { return this.s(this.a, x, z) * 0.1; }
  floor(x, z) { return this.s(this.f, x, z) * 0.02 - 1; }
  // moves p by (dx, dz), sliding along whatever is in the way; keeps r metres clear
  move(p, dx, dz, r) {
    const x0 = p.x, z0 = p.z; let x = x0 + dx, z = z0 + dz;
    for (let i = 0; i < 4; i++) { const d = this.room(x, z); if (d >= r) break; const e = 0.6; let gx = this.room(x + e, z) - this.room(x - e, z), gz = this.room(x, z + e) - this.room(x, z - e); const l = Math.hypot(gx, gz); if (l < 1e-4) break; x += gx / l * (r - d); z += gz / l * (r - d); }
    if (this.room(x, z) < r - 0.08) { if (this.room(x0, z0) < r - 0.08 && this.room(x, z) >= this.room(x0, z0)) { p.x = x; p.z = z; } return; }
    const l = Math.hypot(x - x0, z - z0), m = Math.hypot(dx, dz); if (l > m && l > 0) { const q = m / l, nx = x0 + (x - x0) * q, nz = z0 + (z - z0) * q; if (this.room(nx, nz) >= r - 0.08) { x = nx; z = nz; } }
    p.x = x; p.z = z;
  }
}
