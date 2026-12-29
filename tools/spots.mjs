// Places crabs, people and nests: writes js/spots.js from the road lines and the walk maps. Run: node tools/spots.mjs
import fs from 'fs'; import { WalkMap } from '../js/walk.js';
const read = (f) => fs.readFileSync(new URL('../data/' + f, import.meta.url)), ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), out = {}; let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, r2 = (v) => +v.toFixed(2);
for (const id of ['city', 'pass']) {
  const m = new WalkMap(ab(read(id + '.walk'))), L = JSON.parse(read(id + '.line.json')), city = id === 'city', cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const at = (s) => { let i = cum.findIndex((c) => c >= s); i = Math.max(1, i < 0 ? L.length - 1 : i); const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: b[0], z: b[1], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l }; };
  const nests = city ? [[137, -151], [-112, -312], [-164, -263], [-261, -82], [-163, 57], [-21, -345], [-241, -212]] : [], start = city ? [-21, 22] : null, T = [], far = (x, z, d) => T.every((t) => Math.hypot(t.x - x, t.z - z) > d), put = (o) => T.push({ ...o, x: r2(o.x), z: r2(o.z), r: r2(o.r), y: r2(m.floor(o.x, o.z) + (city ? 0.02 : -0.05)) });
  const N = city ? 14 : 19, gap = city ? cum.at(-1) / 60 : (cum.at(-1) - 260) / N; let side = 1;
  for (let k = 0, s = city ? 0 : 140; k < 400 && T.length < N; k++) { const p = at(s % cum.at(-1)), o = side * (city ? 4 + rnd() * 7 : 3.4), x = p.x - p.tz * o, z = p.z + p.tx * o, ok = city ? m.room(x, z) > 4.6 && far(x, z, 38) && Math.hypot(x - start[0], z - start[1]) > 48 && nests.every((n) => Math.hypot(n[0] - x, n[1] - z) > 30) : m.room(x, z) > 2.4;
    s += city ? gap * (1 + rnd()) : ok ? gap : 6; if (!ok) continue; side = -side; put({ x, z, s: city ? 7 : 6, r: Math.atan2(-p.tx, -p.tz) + (rnd() - 0.5) * 0.7 }); }
  const crabs = [...T]; for (let k = 0; k < 6; k++) { const c = crabs[Math.floor((k + 0.5) * crabs.length / 6)], a0 = rnd() * 6.28; for (let j = 0; j < 40; j++) { const a = a0 + j * 0.7, d = 9 + j * 0.2, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; if (m.room(x, z) > 2 && far(x, z, 7)) { put({ w: 1, x, z, r: c.r + (rnd() - 0.5) }); break; } } }
  if (city) for (let k = 0; k < 4; k++) T.push({ g: 1, x: 0, z: 0, s: 6, r: 0, y: 0.02 }); // the nest's own guards, placed when a hunt starts
  out[id] = { layout: T, nests }; console.log(id, T.length, 'boards, nest room', nests.map((n) => m.room(...n).toFixed(0)).join());
}
fs.writeFileSync(new URL('../js/spots.js', import.meta.url), '// Made by tools/spots.mjs. w: a person, s: crab width in metres, g: guards the nest.\nexport default ' + JSON.stringify(out).replace(/\},/g, '},\n') + ';\n');
