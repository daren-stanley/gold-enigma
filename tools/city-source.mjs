// Akihabara without a race track in it: writes a copy of the Slideways game whose city has no guardrails, kerb blocks, medians, road closures, taxi queue,
// hatching, start line or grid, and whose buildings keep their full height (the game cuts them down for its high camera). Bridge parapets stay.
//   node tools/city-source.mjs PATH_TO_SLIDEWAYS OUT_FOLDER     then bake it: see tools/stages.sh. Slideways itself is never changed.
import fs from 'fs'; import path from 'path';
const [SRC, OUT] = process.argv.slice(2); let h = fs.readFileSync(path.join(SRC, 'game/drift-prototype.html'), 'utf8');
const sub = (a, b) => { const n = h.split(a).length - 1; if (n !== 1) throw new Error(n + ' times in the game, expected once: ' + a); h = h.replace(a, () => b); };
sub("const railMesh = new THREE.InstancedMesh(", "rails.splice(0, rails.length, ...rails.filter((r) => r.water)); const railMesh = new THREE.InstancedMesh("); // the parapets over the canal
sub("trackGroup.add(medMesh);", ""); sub("G.add(shell, det); AKN.taxis = n;", "AKN.taxis = 0;");
sub("const put = (geo, mat, x, y, z, rot) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = rot; trackGroup.add(m); return m; };\n  const blockPts", "const put = () => null;\n  const blockPts");
sub("const run = (A, B, w, h, c0, c1, l) => {", "const run = (A, B, w, h, c0, c1, l) => { return;");
sub("for (let t = 12; t < 142; t += 2.6) {", "for (let t = 12; t < 0; t += 2.6) {"); // riverside railing
sub("const hatch = (sd, inBox, back, dir) => {", "const hatch = (sd, inBox, back, dir) => { return;");
sub("MEDS.forEach((m) => { if (m[4] && akiTaxiSpot(m[0], m[1])) return;", "MEDS.forEach((m) => { return;");
sub("for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 20 / 0.5; iz++) { g.fillStyle = (ix + iz) % 2 ? '#14161b' : '#f2efe6';", "for (let ix = 0; ix < 0; ix++) for (let iz = 0; iz < 20 / 0.5; iz++) { g.fillStyle = (ix + iz) % 2 ? '#14161b' : '#f2efe6';");
sub("for (let r = 0; r < 4; r++) for (const side of [-1, 1]) g.strokeRect(-9 - r * 9, side * 3.5 - 1.2, 5, 2.4);\n    g.restore();\n    // neon light pools", "g.restore();\n    // neon light pools");
sub("if (hits * sampM >= 15) { b.h = Math.max(7, need); lowered++; }", "");
for (const [a, b] of [['setInst(dk, i, x, 6.6, z', 'setInst(dk, i, x, 13.4, z'], ['gx, 7.5, gz', 'gx, 14.3, gz'], ['gx, 8.12, gz', 'gx, 14.92, gz']]) sub(a, b); // the station footbridge goes up so a 12 m mecha fits under it
fs.mkdirSync(path.join(OUT, 'game'), { recursive: true }); fs.cpSync(path.join(SRC, 'game'), path.join(OUT, 'game'), { recursive: true }); fs.writeFileSync(path.join(OUT, 'game/drift-prototype.html'), h);
