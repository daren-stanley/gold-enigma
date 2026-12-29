import * as THREE from 'three';
import { loadScenery } from './scenery.js';
import { STAGES, SKY, fetchStage, buildStage, stage, stageFailed, drawMap } from './stages.js';
import { NEST, Nest, Flag } from './nest.js';
import * as K from './cockpit.js';
import { bake } from '../kestrel/bake.js';
import { Mecha } from './mecha.js';
import { HUNTS, POINTS, Score } from './hunts.js';
import { Missiles } from './missiles.js';
import { Hud, strokes, arc } from './hud.js';
import { Sfx } from './sfx.js';
import { Targets } from './targets.js';
import { Shells } from './shells.js';
import { Glass, Scope } from './glass.js';

const V = THREE.Vector3, Q = THREE.Quaternion, $ = (id) => document.getElementById(id), RAD = Math.PI / 180;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (rate, dt) => 1 - Math.exp(-rate * dt), smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const TUNE = { eye: 8, room: 3.2, free: 35 * RAD, gunYaw: 52 * RAD, gunUp: 42 * RAD, gunDown: -30 * RAD, step: [3.9, 5], run: 1.6, bounce: 0.25, mag: 30, reload: 2.2, climb: 1.8, flag: 9, push: [0.03, 0.1], throw: 0.1, boot: 3.4, fast: 0.35, eject: 1.5, detent: 0.45, ping: 8, known: 7, cone: 30 * RAD, duck: 1.9, crawl: 0.55, high: 9, pick: 1.4, armour: 5, mend: 12 };
// three.js asks every frame for detected room planes, even one whose session has just ended, and that throws. This game has no use for them.
if (window.XRFrame && 'detectedPlanes' in XRFrame.prototype) Object.defineProperty(XRFrame.prototype, 'detectedPlanes', { get: () => undefined, configurable: true });

// ---- settings, changed on the right-hand screen and remembered
const ROWS = [['BOUNCE', [0, 5, 10, 15, 20], (v) => v + ' MM'], ['TURN', [0, 1], (v) => (v ? 'SNAP 30' : 'SMOOTH')], ['TURN RATE', [20, 30, 40, 55, 70], (v) => v + ' D/S'], ['WALK', [3, 4, 5, 6, 8, 10, 12], (v) => v + ' M/S'], ['AIM LIFT', [-10, 0, 10, 20, 30], (v) => v + ' DEG'], ['PUSH WALK', [0, 1], (v) => (v ? 'ON' : 'OFF')], ['HOVER', [0.4, 0.7, 1, 1.5], (v) => v + ' M/S'], ['CRAB FIRE', [0, 1], (v) => (v ? 'ON' : 'OFF')]]; // new rows go at the end, so saved choices still fit
const set = { v: [3, 0, 2, 2, 1, 1, 2, 1], row: 0 }; try { const s = JSON.parse(localStorage.getItem('mechaWalk')); if (Array.isArray(s)) s.forEach((x, i) => { if (ROWS[i] && x in ROWS[i][1]) set.v[i] = x; }); } catch (e) { /* first visit */ }
const opt = (i) => ROWS[i][1][set.v[i]];

// ---- renderer and scene
const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.xr.enabled = true; r.xr.setReferenceSpaceType('local'); r.xr.setFoveation(0.6); document.body.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(80, 1, 0.08, 1400);
const rig = new THREE.Group(), pit = new THREE.Group(), hull = new THREE.Group(), seat = new THREE.Group(); // rig: walks and turns, level. pit: cockpit frame. hull: the big machine. seat: the pilot's real head and hands
scene.add(rig); rig.add(pit, hull, seat); seat.add(cam);
const size = () => { if (r.xr.isPresenting) return; const w = innerWidth, h = innerHeight; r.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 96 : 78; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

const msg = $('msg'), sfx = new Sfx();
// place: where he is now (see js/stages.js). map: its walk map. bvh: its search tree. start: x, z and heading at the start of a hunt
let place = await buildStage('port'), map = place?.map, bvh = place?.bvh, start = STAGES.port.start; if (!place) throw new Error('data/port.bin did not load'); const port = place; scene.add(port.root);
scene.fog = new THREE.Fog(0xffffff, 1e5, 2e5); // there from the start, so putting it to use does not rebuild every shader
const sky = (() => { // sky and sea, drawn last so nothing hidden costs anything
  const paint = (L) => { const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, 512); L.forEach((a) => d.addColorStop(...a)); g.fillStyle = d; g.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const day = paint([[0, '#2f7fc4'], [0.35, '#79b9e2'], [0.5, '#d9eef5'], [1, '#d9eef5']]), dusk = paint([[0, '#141a3c'], [0.25, '#2b2a5e'], [0.4, '#7a3f74'], [0.47, '#e0685a'], [0.5, '#ffb067'], [1, '#ffb067']]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 24), new THREE.MeshBasicMaterial({ map: day, side: THREE.BackSide, depthWrite: false, fog: false })); dome.renderOrder = 5; dome.position.set(30, 0, 50); scene.add(dome);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1700, 1700), new THREE.MeshBasicMaterial({ color: 0x3fa3c4 })); sea.rotation.x = -Math.PI / 2; sea.position.set(30, -5.2, 50); sea.renderOrder = 4; scene.add(sea);
  const h = new THREE.HemisphereLight(), s = new THREE.DirectionalLight(), flood = new THREE.SpotLight(0xfff0cf, 0, 110, 0.42, 0.45, 0); flood.visible = false; flood.position.set(0, 1.6, -0.8); rig.add(flood, flood.target); scene.add(h, s); let night = null, bad = false; const maps = {};
  // another place: its own sky, haze and ground plane; the port's by day or dusk
  const go = (w, n) => { const S = w.S; for (const id of Object.keys(STAGES)) { const q = stage(id); if (q) q.root.visible = q === w; } if (night) night.root.visible = false; if (w === port) { scene.fog.near = 1e5; scene.fog.far = 2e5; dome.position.set(30, 0, 50); sea.position.set(30, -5.2, 50); use(n); return; }
    if (!w.root.parent) scene.add(w.root); if (!maps[w.id]) { const t = maps[w.id] = new THREE.CanvasTexture(SKY[w.id]()); t.colorSpace = THREE.SRGBColorSpace; } lamps(w.light); dome.material.map = maps[w.id]; scene.fog.color.set(S.fog[0]); [, scene.fog.near, scene.fog.far] = S.fog; sea.material.color.set(S.ground[0]); sea.position.set(0, S.ground[1], -200); if (S.lift) h.intensity += S.lift; flood.visible = false; };
  const lamps = (L) => { h.color.set(L.hc); h.groundColor.set(L.hg); h.intensity = L.hi * 3; s.color.set(L.sc); s.intensity = L.si * 3; s.position.set(...L.sd); };
  const use = (n) => { lamps((n ? night : port).light); dome.material.map = n ? dusk : day; sea.material.color.set(n ? 0x3a3566 : 0x3fa3c4); port.root.visible = !n; if (night) night.root.visible = !!n; flood.visible = !!n; };
  const load = () => (bad = false, load.p ||= loadScenery('port', true).then((p) => { if (!p) return; p.root.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; }); p.root.visible = false; scene.add(p.root); night = p; }).catch(() => {}).then(() => { if (!night) { load.p = null; bad = true; } })); // only fetched for the first dusk hunt
  use(false); return { go, follow: (p) => { if (place !== port) dome.position.copy(p); }, load, flood, ready: () => !!night, failed: () => bad };
})();
const ray = new THREE.Ray(), nest = new Nest(scene), flag = new Flag(scene), cast = (o, d) => { ray.origin.copy(o); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide), n = nest.cast(o, d); return n < (h ? h.distance : 1e9) ? { distance: n } : h; };

// ---- cockpit
const gun = { n: TUNE.mag, max: TUNE.mag, burst: true, load: 0, mis: 8 }, gunTex = K.gunScreen(gun), bodyTex = K.bodyScreen({ kmh: 0, mode: 'HOLD', arm: 5, max: 5 }), pedTex = K.pedScreen('STANDBY', 'RED LEVER', '#ffc14a'); let fps = 0;
const setupState = () => ({ fps, row: set.row, rows: ROWS.map(([k, , f], i) => [k, f(opt(i))]) }), setupTex = K.setupScreen(setupState());
const mapTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 2048; drawMap(c, port); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.matrixAutoUpdate = false; return t; })();
const model = K.cockpit({ mid: mapTex, left: gunTex, right: bodyTex, ped: pedTex, btnL: [0x6fd3ff, 0x6fd3ff], btnR: [0xffc14a, 0xffc14a] }), R0 = model.userData, C = bake(model, -10), ref = (o) => C.map.get(o); pit.add(C.out);
const sticks = [ref(R0.stickL), ref(R0.stickR)], stickQ = sticks.map((s) => s.quaternion.clone()), gripped = [ref(R0.stickL.userData.glove), ref(R0.stickR.userData.glove)], charm = ref(R0.charm), midScr = ref(R0.mid), rightScr = ref(R0.right), leftScr = ref(R0.left), pedScr = ref(R0.ped);
const free = [-1, 1].map((s) => { const g = new THREE.Group(); g.add(K.glove(s)); const b = bake(g, -10).out; b.visible = false; seat.add(b); return b; });
// map screen: north turns with the mecha, blips ride on top
const MAPW = 0.262, MAPH = 0.19, RANGES = [50, 95, 150]; let MAPR = 95; // metres of port across half the screen's width
let mapLines; const blipM = new THREE.MeshBasicMaterial({ color: 0xffffff }), blips = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0042, 4), blipM, 48); blips.frustumCulled = false; blips.renderOrder = -8; blips.position.z = 0.0006; midScr.add(blips);
{ const g = [{ l: [[0, 9], [6, -7], [0, -3], [-6, -7]], fill: 1, c: 0x7dffae }]; for (const q of [0.33, 0.66]) g.push({ l: arc(MAPW * 500 * q, 0, Math.PI * 2, 48), w: 0.7, c: 0x1f8a55 }); const m = new THREE.Mesh(strokes(g, 0.001), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, clamp(p.getX(i), -MAPW / 2, MAPW / 2)); p.setY(i, clamp(p.getY(i), -MAPH / 2 + 0.0317, MAPH / 2 + 0.0317)); } m.position.set(0, -0.0317, 0.0004); m.renderOrder = -8; m.frustumCulled = false; midScr.add(m); mapLines = m; }
// amber edge round the screen being looked at
const screens = [[leftScr, 0.132, 0.165, new V(...K.SCREENS.left)], [midScr, MAPW, MAPH, new V(...K.SCREENS.mid)], [rightScr, 0.132, 0.165, new V(...K.SCREENS.right)], [pedScr, 0.095, 0.052, new V(-0.045, -0.565, -0.625)]].map(([o, w, h, p]) => { const a = w / 2 - 0.0015, b = h / 2 - 0.0015, e = new THREE.Mesh(strokes([{ l: [[-a, -b], [a, -b], [a, b], [-a, b]].map((q) => q.map((x) => x * 1000)), close: 1, w: 3, c: 0xffc14a }], 0.001), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })); e.position.z = 0.0008; e.renderOrder = -7; e.visible = false; o.add(e); return { o, e, p }; });
// ---- things to reach for. t: 0 at rest, 1 fully thrown (power lever: 1 is on). at: the handle, in the moving part's own space
const glowM = new THREE.MeshBasicMaterial({ color: 0xffc14a, transparent: true, opacity: 0.45, depthWrite: false });
const ctl = [['load', ref(R0.load), [0, 0.098, -0.048], [0.078, 0.044, 0.046], 0.15], ['power', ref(R0.power), [0, 0.078, -0.042], [0.1, 0.038, 0.038], 0.15], ['eject', ref(R0.eject), [0, 0.05, 0], [0.125, 0.04, 0.032], 0.1], ['dial', ref(R0.dial), [0, 0, 0.02], [0.056, 0.056, 0.034], 0.13]].map(([k, o, p, s, r]) => { const glow = new THREE.Mesh(new THREE.BoxGeometry(...s), glowM); glow.position.set(...p); glow.visible = false; glow.renderOrder = -6; o.add(glow); return { k, o, at: new V(...p), r, glow, t: 0, t0: 0, h: -1, was: 0, p: new V(), base: o.position.clone() }; }), lever = Object.fromEntries(ctl.map((c) => [c.k, c]));
const grab = [null, null], hand = [new V(), new V()], from = [new V(), new V()], homeAt = [new V(), new V()], near = [null, null];

// ---- the machine outside the glass
const mecha = new Mecha(); TUNE.eye = mecha.eye; hull.add(mecha.root); hull.add(mecha.gun); for (const m of mecha.root.children[0].children) m.renderOrder = -9;
const tmp = [...Array(12)].map(() => new V()), tq = new Q(), tq2 = new Q(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new V(0, 1, 0);

// ---- effects: tracers, sparks and splinters
const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshBasicMaterial({ color: 0xfff1b0 })); flash.visible = false; mecha.gun.add(flash); flash.position.copy(mecha.muzzle).add(new V(0, 0, -0.4));
const TR = 12, tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 5), new THREE.MeshBasicMaterial({ color: 0xffe07a }), TR), shots = []; tracers.frustumCulled = false; tracers.count = 0; scene.add(tracers);
const BITS = 380, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), BITS), bit = Array.from({ length: BITS }, () => ({ life: 0, p: new V(), v: new V(), s: 1, spin: 0, max: 1, grow: 0 })); bits.frustumCulled = false; for (let i = 0; i < BITS; i++) bits.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(bits); let bi = 0;
const cc = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a);
function burst(p, n, cols, sp, sz, life, grow = 0) { for (let i = 0; i < n; i++) { const k = bi++ % BITS, b = bit[k]; b.p.copy(p); b.v.set(rnd(-1, 1), rnd(0, 1.3), rnd(-1, 1)).multiplyScalar(sp); b.s = sz * rnd(0.6, 1.3); b.max = b.life = life * rnd(0.7, 1.2); b.spin = rnd(-9, 9); b.grow = grow; bits.setColorAt(k, cc.set(cols[i % cols.length])); } bits.instanceColor.needsUpdate = true; }
const targets = new Targets(scene), hud = new Hud(32, 10); rig.add(hud.root); scene.add(hud.world);
const glass = new Glass(rig), scope = new Scope(hud.ret);
const down = new V(0, -1, 0);
// boards, map screen and radar marks of the place he is in
function furnish() {
  const h = H(); targets.load(place.S.layout, !!h.turn, h.goal === 'nest' ? NEST.eggs : 0); if (h.move) targets.survey((x, y, z) => cast(tmp[0].set(x, y, z), down)?.distance ?? 99, (a, b) => { const L = a.distanceTo(b), q = cast(a, tmp[1].copy(b).sub(a).divideScalar(L)); return !q || q.distance > L; });
  targets.list.forEach((t, i) => blips.setColorAt(i, cc.set(t.kind ? 0x6fd3ff : t.egg ? 0xff5aa8 : 0xff5b45))); blips.setColorAt(targets.list.length, cc.set(0xffd34a)); blips.instanceColor.needsUpdate = true;
  if (mapTex.id0 !== place.id) { mapTex.id0 = place.id; drawMap(mapTex.image, place); mapTex.needsUpdate = true; }
}
const score = new Score(), pods = [new V(), new V()], missiles = new Missiles(scene, (p) => burst(p, 1, [0xe9e6dc, 0xcfccc4], 0.4, 0.42, 0.9, 1.8), (p, t) => {
  const [pn, k] = pan(p); sfx.boom(pn, k); burst(p, 9, [0xffe07a, 0xff8a2a, 0xd2452c], 9, 0.7, 0.6); burst(p, 7, [0xf1c27a, 0x8d8780], 2.4, 1, 1.1, 2); pulse(2, 0.5 * k, 90); for (const w of targets.men) if (w.up && w.c.distanceTo(p) < 6) worker(w); if (t.up) { if (!t.egg) knock(t, 'MISSILE HIT', POINTS.missile); else if ((t.hp -= 3) <= 0) crack(t); else t.vw += 3; } });
// radar: a ring runs out over the ground and every crab shows for a while, walls or not
const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6fd3ff, transparent: true, depthWrite: false, side: THREE.DoubleSide })); ring.visible = false; ring.renderOrder = 6; ring.frustumCulled = false; scene.add(ring);

// ---- state
const G = { x: start[0], z: start[1], yaw: start[2], fv: 0, sig: 0, clueT: 0, left: 0, leftT: 0, y: 0, vy: 0, vx: 0, vz: 0, rate: 0, phase: 0, side: 1, gait: 0, stride: false, idle: 0, legs: 0, kick: 0, jolt: 0, jv: 0, snapT: 0, t: 0, time: 0, going: false, done: 0, hits: 0, msg: '', sub: '', msgT: 0, bad: 0, reach: 0, on: false, live: false, boot: 0, look: -1, ejT: 0, fade: 0, out: false, bodyT: 0, bodyK: '', glance: false, cool: 0, queue: 0, shotT: 0, hunt: 0, want: 0, swap: -1, dark: 0, ping: 0, pingT: 9, flood: true, trigL: false, low: false, duck: 0, dip: 0, dv: 0, air: 0, av: 0, fly: false, rise: false, puff: 0, tuck: 0, pick: 0, shot: false, edgeT: 0, arm: 5, armT: 0, down: 0 };
try { const h = +localStorage.getItem('mechaHunt'); if (HUNTS[h]) G.hunt = G.want = h; } catch (e) { /* first visit */ }
const H = () => HUNTS[G.hunt], pedal = () => { const h = HUNTS[G.want], b = score.best(h.k); K.pedScreen(h.k, G.want !== G.hunt ? (G.pick > 0 ? 'STARTING' : 'LET GO: START') : G.look === 3 ? 'B: NEXT HUNT' : b ? 'BEST ' + b : 'READY', G.want !== G.hunt ? '#ffc14a' : undefined, pedTex); };
G.y = map.floor(G.x, G.z); if (H().stage || H().night) G.hunt = G.want = 0; furnish(); // the page itself always shows the port; the headset loads the hunt he left
// what the pilot is asking for; filled by the headset, or by touch and keys on a flat screen
const I = { grip: [false, false], amt: 1, hold: [false, false], walk: [0, 0], turn: 0, lift: 0, yaw: 0, pitch: 0, fire: 0, lock: 0 }; // yaw: left is positive
const aim = { yaw: 0, pitch: 0 }, ptr = new V(0, 0, -1), gunDir = new V(0, 0, -1), eye = new V(), point = new V(), muzzle = new V(); let dist = 60;
const say = (a, b = '', t = 2, c) => { G.msg = a; G.sub = b; G.msgT = t; G.msgC = c; };
const pulse = (h, k, ms) => { const s = r.xr.getSession(); if (!s) return; for (const src of s.inputSources) if (h === 2 || src.handedness === (h ? 'right' : 'left')) { const a = src.gamepad?.hapticActuators?.[0]; if (a) a.pulse(k, ms)?.catch?.(() => {}); } };

// ---- buttons
// B steps through the hunts before one begins, after one ends, or while he looks down at the hunt dial. The one on show starts after a short pause.
const picking = () => G.swap < 0 && (G.look === 3 || !!G.done || (!G.going && !G.shot));
const fetchFor = (i) => { const h = HUNTS[i]; if (h.night) sky.load(); if (h.stage) fetchStage(h.stage).catch(() => {}); };
function nextHunt() { G.want = (G.want + 1) % HUNTS.length; G.pick = TUNE.pick; fetchFor(G.want); sfx.click(700 + G.want * 150); pulse(1, 0.6, 30); pedal(); say(HUNTS[G.want].name, G.want === G.hunt ? 'B: NEXT HUNT' : 'STARTING. B: NEXT HUNT', TUNE.pick + 0.3); }
function pickHunt(dt) { if (G.pick <= 0 || (G.pick -= dt) > 0) return; if (G.want !== G.hunt) choose(G.want); else if (G.done) choose(G.hunt); else pedal(); }
const act = {
  A() { if (!gun.load && gun.n < gun.max) { gun.load = TUNE.reload; sfx.reload(); K.gunScreen(gun, gunTex); } },
  B() { if (picking()) { nextHunt(); return; } gun.burst = !gun.burst; sfx.click(); K.gunScreen(gun, gunTex); },
  stride() { G.stride = !G.stride; if (G.stride) G.low = false; sfx.click(700); },
  zoom() { scope.on = !scope.on; sfx.click(scope.on ? 1500 : 1000); },
  low() { if (G.low || G.fly) return; G.low = true; G.stride = false; sfx.servoStep(false); },
  up() { if (G.low) { G.low = false; sfx.servoStep(true); } else hover(); },
  X() { if (!H().night) { say('FLOODLIGHTS', 'FOR THE DUSK HUNT', 1.4); return; } G.flood = !G.flood; sfx.clunk(); say(G.flood ? 'LIGHTS ON' : 'LIGHTS OFF', '', 1); },
  Y() { if (G.ping > 0) { sfx.click(400); return; } G.ping = TUNE.ping; G.pingT = 0; ring.position.set(G.x, G.y + 1.2, G.z); sfx.ping(); let n = 0; for (const t of targets.crabs) if (t.up && Math.hypot(t.x - G.x, t.z - G.z) < 150) { t.known = TUNE.known; n++; } if (nest.up) { signal(n); return; } say('RADAR', n + (n === 1 ? ' CONTACT' : ' CONTACTS'), 1.6, 0x6fd3ff); },
  row(d) { set.row = (set.row + d + ROWS.length) % ROWS.length; sfx.click(1100); K.setupScreen(setupState(), setupTex); },
  val(d) { const i = set.row; set.v[i] = clamp(set.v[i] + d, 0, ROWS[i][1].length - 1); sfx.click(1300); K.setupScreen(setupState(), setupTex); try { localStorage.setItem('mechaWalk', JSON.stringify(set.v)); } catch (e) { /* private window */ } },
};
// ---- power, start-up and the way out
function power(on) { if (G.on === on) return; G.on = on; sfx.power(on); sfx.clunk(); pulse(2, 0.7, 90); if (on) G.jv += 3; else { G.live = G.stride = G.low = scope.on = false; gun.load = 0; G.queue = G.pick = 0; G.want = G.hunt; K.pedScreen('STANDBY', 'RED LEVER', '#ffc14a', pedTex); } }
function boot(dt) {
  G.boot = clamp(G.boot + (G.on ? dt : -dt * 6), 0, 4); const live = G.on && G.boot > TUNE.boot; if (live && !G.live) { pedal(); K.gunScreen(gun, gunTex); sfx.chime(true); G.down = 0; if (G.hits || G.going) say('READY', '', 1.5, 0x7dffae); else say(H().name, H().tip, 4, 0x7dffae); } G.live = live; sfx.pow = Math.min(1, G.boot / 3); glass.update(dt, 1 - smooth((G.boot - 1.3) / (TUNE.boot - 1.3)));
  const lit = (t0) => { const k = clamp((G.boot - t0) / 0.4, 0, 1); return k > 0 && k < 1 ? k * (Math.sin(G.boot * 90 + t0 * 7) > -0.2 ? 1 : 0.25) : k; };
  [[leftScr, 0.7], [midScr, 1.3], [rightScr, 1.9]].forEach(([o, t0]) => o.material.color.setScalar(lit(t0))); blips.visible = mapLines.visible = G.boot > 1.9; hud.world.visible = G.boot > 2.7;
}
// ---- levers
const v1 = new V(), v2 = new V(), mI = new THREE.Matrix4(), CLICK = { load: 0.85, eject: 0.85 };
// the hunt dial turns with the wrist; letting go starts the hunt it points at
const twist = (q0, q) => { tq.copy(q0).invert().multiply(q); return 2 * Math.atan2(tq.z, tq.w); }, held = new Q();
function dial(c, dt) {
  if (c.h >= 0 && G.live && G.swap < 0) { let a = twist(held, free[c.h].quaternion); a = Math.atan2(Math.sin(a), Math.cos(a)); const w = clamp(c.t0 + Math.round(-a / TUNE.detent), 0, HUNTS.length - 1); if (w !== G.want) { G.want = w; sfx.click(700 + w * 150); pulse(c.h, 0.6, 30); pedal(); fetchFor(w); } say(HUNTS[G.want].name, G.want === G.hunt ? 'TURN YOUR WRIST' : 'LET GO TO START', 0.2); }
  c.o.rotation.z += (-(G.want - 2.5) * 0.5 - c.o.rotation.z) * ease(16, dt);
}
function choose(i) { if (G.swap >= 0) return; G.want = G.swap = i; fetchFor(i); sfx.clunk(); }
const ready = (h) => (h.stage ? !!stage(h.stage) : !h.night || sky.ready()), failed = (h) => (h.stage ? stageFailed(h.stage) : h.night && sky.failed());
function enter(h) { place = stage(h.stage || 'port'); map = place.map; bvh = place.bvh; nest.hide(); flag.hide(); sky.go(place, !!h.night); furnish(); }
function swap(dt) { // a short blackout while the place changes
  if (G.swap >= 0 && G.dark >= 1) { const h = HUNTS[G.swap]; wait.visible = !ready(h) && (G.waitT = (G.waitT || 0) + dt) > 0.3; if (ready(h)) { G.waitT = 0; G.hunt = G.swap; G.swap = -1; try { localStorage.setItem('mechaHunt', G.hunt); } catch (e) { /* private window */ } enter(H()); home(); if (G.live) { pedal(); say(H().name, H().tip, 4, 0x7dffae); } }
    else if (failed(h)) { G.waitT = 0; G.swap = -1; G.want = G.hunt; wait.visible = false; if (G.live) pedal(); say('IT DID NOT LOAD', 'CHECK THE WIFI AND TRY AGAIN', 4, 0xff6a52); if (!ready(H())) { G.hunt = G.want = 0; enter(H()); home(); } }
    else if (h.stage) buildStage(h.stage); }
  G.dark = clamp(G.dark + (G.swap >= 0 ? dt / 0.25 : -dt / 0.5), 0, 1);
}
const nearest = (h) => { let b = null, d = 9; for (const c of ctl) { const q = c.p.distanceTo(hand[h]); if (c.h < 0 && q < c.r && q < d) { d = q; b = c; } } return b; };
function release(h) { const c = grab[h]; if (!c) return; if (c.k === 'dial' && G.live && G.want !== G.hunt) choose(G.want); grab[h] = null; c.h = -1; sfx.click(400); }
function levers(dt) {
  mI.copy(rig.matrixWorld).invert();
  for (const c of ctl) {
    if (c.k === 'dial') dial(c, dt); else {
    if (c.h >= 0) { const d = v1.copy(hand[c.h]).sub(from[c.h]), m = c.k === 'load' ? d.z : c.k === 'power' ? -d.z : (d.z + d.y) * 0.9; c.t = clamp(c.t0 + m / TUNE.throw, 0, 1); } else { const rest = c.k === 'power' && G.on ? 1 : 0; c.t += (rest - c.t) * ease(14, dt); }
    if (c.k === 'power') { if (c.h >= 0) { if (!G.on && c.t > 0.85) power(true); else if (G.on && c.t < 0.15) power(false); } c.o.rotation.x = (1 - c.t) * 0.9; }
    else { const past = c.t > CLICK[c.k]; if (c.h >= 0 && past && !c.was) { c.was = 1; pulse(c.h, 0.8, 60); if (c.k === 'load') { sfx.rack(true); if (G.live && (gun.load || gun.n < gun.max)) { gun.load = TUNE.fast; G.quick = true; K.gunScreen(gun, gunTex); } } else sfx.clunk(); } if (c.was && c.t < 0.4) { c.was = 0; if (c.k === 'load') sfx.rack(false); }
      if (c.k === 'load') c.o.rotation.x = c.t * 1.05; else c.o.position.set(c.base.x, c.base.y + c.t * 0.055, c.base.z); } }
    c.o.updateWorldMatrix(true, false); c.p.copy(c.at).applyMatrix4(c.o.matrixWorld).applyMatrix4(mI); c.glow.visible = near[0] === c || near[1] === c || (c.k === 'power' && !G.on && c.h < 0 && G.t % 1 < 0.5);
  }
  const e = lever.eject; if (e.h >= 0 && e.t > 0.85 && !G.out) { const a = Math.floor(G.ejT / 0.3); G.ejT += dt; if (Math.floor(G.ejT / 0.3) > a || G.ejT === dt) { sfx.alarm(); pulse(e.h, 0.6, 60); } if (G.ejT > TUNE.eject) { G.out = true; sfx.blast(); pulse(2, 1, 200); } } else if (!G.out) G.ejT = 0;
  G.fade = clamp(G.fade + (G.out ? dt / 0.5 : -dt * 2), 0, 1); shade.visible = G.fade > 0 || G.dark > 0; shade.material.opacity = Math.max(G.fade, G.dark); shade.material.color.setScalar(G.fade > 0 ? 1 : 0); if (G.out && G.fade >= 1) leave();
}
const shade = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false })); shade.renderOrder = 99; shade.frustumCulled = false; shade.visible = false; cam.add(shade);
const wait = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.font = '700 54px monospace'; g.textAlign = 'center'; g.fillStyle = '#7dffae'; g.fillText('TRAVELLING', 256, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, fog: false })); m.position.z = -1.2; m.renderOrder = 100; m.visible = false; cam.add(m); return m; })();
// ---- what the hunt is about: the nest, the flag
function goal() {
  const h = H(); start = place.S.start; Object.assign(G, { sig: 0, clueT: 0, leftT: 0, left: 0 }); nest.hide(); flag.hide();
  if (h.goal === 'flag') { const [a, b] = h.turn ? [place.ends[1], place.ends[0]] : place.ends; start = [a.x, a.z, a.yaw]; flag.place(b.x, map.floor(b.x, b.z), b.z); }
  if (h.goal === 'nest') { nest.place(place.S.nests, (x, z) => map.floor(x, z), G.spot); const around = (R, k, n, off = 0) => { const a = k / n * Math.PI * 2 + off; return [nest.x + Math.sin(a) * R, nest.z + Math.cos(a) * R, a]; };
    targets.eggs.forEach((t, k) => { const [x, z, a] = around(NEST.ring, k, NEST.eggs); targets.move(t, x, map.floor(x, z), z, a); });
    targets.crabs.filter((t) => t.guard).forEach((t, k) => { for (let j = 0; j < 12; j++) { const [x, z, a] = around(NEST.guards - (j % 4) * 1.5, k + j * 0.13, 4, 0.5); if (map.room(x, z) > 3.4) { targets.move(t, x, map.floor(x, z), z, a); return; } } targets.move(t, nest.x, -60, nest.z, 0); t.up = 0; }); targets.place(); }
}
const bearing = (p) => Math.atan2(-(p.x - G.x), -(p.z - G.z));
function signal(n) { const d = nest.far(G); G.sig = clamp(6 - Math.ceil(d / 60), 1, 5); if (d < 60) for (const t of targets.eggs) if (t.up) t.known = TUNE.known; say('NEST SIGNAL ' + G.sig + '/5', d < 60 ? 'IT IS CLOSE' : n + (n === 1 ? ' CONTACT' : ' CONTACTS'), 2.5, 0x6fd3ff); }
function quest(dt) {
  nest.update(dt); flag.update(dt); if (G.clueT > 0) G.clueT -= dt; const h = H(); if (!h.goal || !G.live || G.swap >= 0) return;
  if (nest.up && !nest.found && (nest.far(G) < 26 || targets.eggs.some((t) => t.seen && nest.far(G) < 70))) { nest.found = true; sfx.alarm(); say('NEST FOUND', 'BREAK ALL ' + NEST.eggs + ' EGGS', 4, 0xff5aa8); }
  if (h.goal === 'flag') { if ((G.leftT -= dt) <= 0) { G.leftT = 0.3; let b = 0, m = 1e9; place.line.forEach((p, i) => { const d = (p[0] - G.x) ** 2 + (p[1] - G.z) ** 2 + (p[2] - G.y) ** 2 * 4; if (d < m) { m = d; b = i; } }); const e = place.ends[h.turn ? 0 : 1]; G.left = Math.max(Math.abs(place.cum[e.i] - place.cum[b]), Math.hypot(flag.x - G.x, flag.z - G.z)); }
    if (!G.done && G.going && Math.hypot(flag.x - G.x, flag.z - G.z) < TUNE.flag) { score.n += POINTS.goal; finish('FLAG REACHED ' + clock()); } }
}
const mark = () => { const h = H(); if (G.done || !G.live) return null; if (h.goal === 'flag') return { yaw: bearing(flag), text: 'FLAG' }; if (nest.up && (nest.found || G.clueT > 0)) return { yaw: bearing(nest), text: 'NEST' }; return null; };
const aimText = () => { const h = H(); if (h.goal === 'flag') return G.left >= 1000 ? (G.left / 1000).toFixed(1) + ' KM' : Math.round(G.left / 10) * 10 + ' M'; if (h.goal !== 'nest') return ''; return nest.found || !nest.up ? 'EGGS ' + targets.eggs.filter((t) => t.up).length : G.sig ? 'SIGNAL ' + G.sig + '/5' : 'FIND NEST'; };
function home() { targets.reset(); goal(); targets.patrol(H().move); missiles.reset(); score.reset(); shells.reset(); glass.clean(); scope.on = false; G.ping = 0; G.want = G.hunt;  Object.assign(G, { x: start[0], z: start[1], yaw: start[2], fv: 0, vx: 0, vz: 0, vy: 0, rate: 0, hits: 0, time: 0, bad: 0, done: 0, going: false, msg: '', sub: '', msgT: 0, stride: false, low: false, duck: 0, dip: 0, dv: 0, air: 0, av: 0, fly: false, rise: false, pick: 0, shot: false, arm: TUNE.armour, armT: 0, down: 0, ejT: 0, fade: 0, out: false }); G.y = map.floor(G.x, G.z); gun.n = gun.max; gun.load = 0; gun.mis = missiles.n; }
function leave() { G.out = false; const s = r.xr.getSession(); setTimeout(() => s?.end().catch(() => {})); } // after this frame, never in the middle of it

const press = (k) => { if (!G.live) return; if (G.look === 1 && (k === 'X' || k === 'Y')) { const i = clamp(RANGES.indexOf(MAPR) + (k === 'Y' ? -1 : 1), 0, 2); MAPR = RANGES[i]; sfx.click(1200); say('MAP ' + MAPR + ' M', '', 1); return; } if (G.glance) { if (k === 'Y') act.row(-1); if (k === 'X') act.row(1); if (k === 'B') act.val(1); if (k === 'A') act.val(-1); } else if (act[k]) act[k](); };

// ---- headset input
const was = {}, headP = new V(), headQ = new Q(); let needSeat = 0;
const edge = (k, on) => { const e = on && !was[k]; was[k] = on; return e; };
function sit() { // put the pilot's eyes at the design point, facing forward
  const p = cam.position, f = new V(0, 0, -1).applyQuaternion(cam.quaternion), h = Math.atan2(-f.x, -f.z); seat.rotation.set(0, -h, 0); seat.position.copy(p).applyAxisAngle(UP, -h).negate(); seat.updateMatrixWorld(true);
}
let holdY = 0, pushing = false;
function push(ax, ay) { // moving the left hand away from where it took the stick walks too; the thumb wins
  if (!opt(5)) return; const d = v2.copy(free[0].position).sub(homeAt[0]).applyQuaternion(seat.quaternion), m = Math.hypot(d.x, d.z), k = clamp((m - TUNE.push[0]) / (TUNE.push[1] - TUNE.push[0]), 0, 1), on = m > TUNE.push[0] - (pushing ? 0.008 : 0);
  if (on !== pushing) { pushing = on; pulse(0, on ? 0.5 : 0.25, 25); } if (Math.hypot(ax, ay) > 0.3 || !k) return; I.walk = [d.x / m, -d.z / m]; I.amt = Math.max(0.2, k);
}
function readXR(frame, dt) {
  const s = r.xr.getSession(), sp = r.xr.getReferenceSpace(); I.fire = 0; I.lock = 0; I.walk = [0, 0]; I.turn = I.lift = 0; I.amt = 1; const seen = [0, 0];
  if (needSeat > 0 && frame.getViewerPose(sp)) { if (--needSeat === 0) sit(); }
  for (const src of s.inputSources) { const h = src.handedness === 'left' ? 0 : src.handedness === 'right' ? 1 : -1, gp = src.gamepad; if (h < 0 || !gp) continue;
    const B = gp.buttons, on = (i) => !!B[i]?.pressed, gr = B[1]?.value || 0; seen[h] = 1; const now = gr > (I.grip[h] || grab[h] ? 0.35 : 0.6);
    const rp = frame.getPose(src.targetRaySpace, sp), gpz = src.gripSpace && frame.getPose(src.gripSpace, sp);
    if (rp) { const o = rp.transform.orientation; tq.set(o.x, o.y, o.z, o.w); const p = (gpz || rp).transform.position; free[h].position.set(p.x, p.y, p.z); free[h].quaternion.copy(tq).multiply(tq2.setFromEuler(eu.set(-0.35, 0, 0)));
      if (h) { const d = tmp[4].set(0, 0, -1).applyQuaternion(tq).applyQuaternion(seat.quaternion); I.yaw = Math.atan2(-d.x, -d.z); I.pitch = Math.asin(clamp(d.y, -1, 1)) + opt(4) * RAD; } }
    // squeeze by a lever takes the lever, anywhere else takes the stick
    hand[h].copy(free[h].position).applyMatrix4(seat.matrix);
    if (now && !I.grip[h] && !grab[h]) { const c = nearest(h); if (c) { grab[h] = c; c.h = h; c.t0 = c.k === 'dial' ? G.want : c.t; if (c.k === 'dial') { held.copy(free[h].quaternion); G.pick = 0; } from[h].copy(hand[h]); } else { I.grip[h] = true; homeAt[h].copy(free[h].position); } sfx.click(500); pulse(h, 0.4, 25); }
    if (!now) { I.grip[h] = false; release(h); } I.hold[h] = I.grip[h] && G.live;
    const n = I.grip[h] || grab[h] ? null : nearest(h); if (n && n !== near[h]) pulse(h, 0.25, 20); near[h] = n;
    const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0;
    if (h === 0) { if (I.hold[0]) { I.walk = [ax, -ay]; push(ax, ay); I.lock = B[0]?.value || 0; } if (edge('ls', on(3)) && I.hold[0]) act.stride(); if (edge('X', on(4))) press('X'); if (edge('Y', on(5))) press('Y'); const was1 = holdY; holdY = on(5) ? holdY + dt : 0; if (was1 < 1.2 && holdY >= 1.2) { sit(); say('SEAT CENTRED', '', 1.5); sfx.click(600); } }
    else { if (I.hold[1]) { I.turn = Math.abs(ax) > 0.25 && Math.abs(ax) > Math.abs(ay) ? -ax : 0; const tall = Math.abs(ay) > Math.abs(ax) * 1.3; if (edge('duck', tall && ay > (was.duck ? 0.4 : 0.7))) act.low(); if (edge('jump', tall && ay < (was.jump ? -0.4 : -0.7))) act.up(); if (G.fly && tall && Math.abs(ay) > 0.25) I.lift = clamp(-ay, -1, 1); I.fire = B[0]?.value || 0; } if (edge('rs', on(3)) && I.hold[1]) act.zoom(); if (edge('A', on(4))) press('A'); if (edge('B', on(5))) press('B'); }
  }
  for (const h of [0, 1]) { if (!seen[h]) { I.hold[h] = I.grip[h] = false; near[h] = null; release(h); } free[h].visible = !!seen[h] && !I.grip[h]; gripped[h].visible = I.grip[h]; if (grab[h]) free[h].position.copy(grab[h].p).applyMatrix4(mI.copy(seat.matrix).invert()); }
}

// ---- flat screen: drag to aim, stick or WASD to walk
const flat = { on: false, keys: {}, look: [0, -0.1], stick: [0, 0], fire: 0, lock: 0, lift: 0 };
{ const el = r.domElement, K1 = flat.keys; let drag = null; el.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, I.yaw, I.pitch]; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', (e) => { if (!drag || !flat.on) return; const k = 1.6 / innerHeight; I.yaw = clamp(drag[2] - (e.clientX - drag[0]) * k, -1, 1); I.pitch = clamp(drag[3] - (e.clientY - drag[1]) * k, -1, 0.9); }); el.addEventListener('pointerup', () => { drag = null; });
  addEventListener('keydown', (e) => { if (e.repeat) return; K1[e.code] = 1; if (e.code === 'KeyR') act.A(); if (e.code === 'KeyB') act.B(); if (e.code === 'ShiftLeft') act.stride(); if (e.code === 'KeyX' || e.code === 'KeyY') press(e.code[3]); if (e.code === 'KeyH') next(); if (G.live && e.code === 'KeyC') act.low(); if (G.live && e.code === 'KeyJ') act.up(); if (G.live && e.code === 'KeyZ') act.zoom(); }); addEventListener('keyup', (e) => { K1[e.code] = 0; });
  const st = $('stick'), kn = $('knob'), mv = (e) => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left - 62) / 50, y = (e.clientY - b.top - 62) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } flat.stick = [x, -y]; kn.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; st.addEventListener('pointerdown', (e) => { st.setPointerCapture(e.pointerId); mv(e); }); st.addEventListener('pointermove', (e) => { if (e.buttons) mv(e); }); const up = () => { flat.stick = [0, 0]; kn.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  const f = $('fire'); f.addEventListener('pointerdown', () => { flat.fire = 1; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) f.addEventListener(n, () => { flat.fire = 0; });
  const L = $('lock'); L.addEventListener('pointerdown', () => { flat.lock = 1; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) L.addEventListener(n, () => { flat.lock = 0; }); $('ping').onclick = () => press('Y'); $('light').onclick = () => press('X'); $('hunt').onclick = () => next(); for (const [n, k] of [['zoom', 'zoom']]) $(n).onclick = () => { if (G.live) act[k](); }; for (const [n, k, v] of [['duck', 'low', -1], ['jump', 'up', 1]]) { $(n).addEventListener('pointerdown', () => { flat.lift = v; if (G.live) act[k](); }); for (const u of ['pointerup', 'pointercancel', 'pointerleave']) $(n).addEventListener(u, () => { flat.lift = 0; }); } }
function next() { if (G.live) choose((G.hunt + 1) % HUNTS.length); }
function readFlat() { const k = flat.keys; I.hold[0] = I.hold[1] = G.live; I.amt = 1; I.walk = [flat.stick[0] + (k.KeyD || 0) - (k.KeyA || 0), flat.stick[1] + (k.KeyW || 0) - (k.KeyS || 0)]; I.turn = (k.KeyQ || 0) - (k.KeyE || 0); I.lift = flat.lift || (k.KeyJ || 0) - (k.KeyC || 0); I.fire = flat.fire || k.Space || 0; I.lock = flat.lock || k.KeyF || 0; seat.position.set(0, 0, 0); seat.rotation.set(0, 0, 0); if (flat.free) return; cam.position.set(0, 0, 0); cam.rotation.set(clamp(-0.14 + aim.pitch * 0.35, -0.6, 0.5), aim.yaw * 0.45, 0, 'YXZ'); }

// ---- walking
function footfall(k) { if (G.fly) return; G.side = -G.side; sfx.step(G.side, k); pulse(2, 0.25 + 0.45 * k, 45); G.jv -= 5.5 * k; targets.shake(G.x, G.z, k); }
function walk(dt) {
  let [sx, sy] = I.walk; const m = Math.hypot(sx, sy), go = m > 0.3 && I.hold[0], fast = H().run || TUNE.run; let sp = opt(3) * (G.stride ? fast : G.low ? TUNE.crawl : 1) * I.amt, tx = 0, tz = 0;
  G.idle = go ? 0 : G.idle + dt; if (G.idle > 0.4) G.stride = false; // let go of the stick and the run ends
  // steep ground is taken slowly: the view never rises or falls faster than TUNE.climb
  if (go) { sx /= m; sy /= m; const c = Math.cos(G.yaw), s = Math.sin(G.yaw); if (place.S.slopes) { const dx = sx * c - sy * s, dz = -sx * s - sy * c, k = Math.abs(map.floor(G.x + dx * 4, G.z + dz * 4) - map.floor(G.x - dx, G.z - dz)) / 5; sp = Math.min(sp, TUNE.climb / Math.max(k, 0.01)); } tx = (sx * c - sy * s) * sp; tz = (-sx * s - sy * c) * sp; G.legs = Math.atan2(-sx, sy); if (!G.going && !G.done) G.going = true; }
  if (G.fly && Math.hypot(G.vx + tx, G.vz + tz) > 0.3 && !over(G.vx + tx, G.vz + tz)) tx = tz = G.vx = G.vz = 0; const e = ease(G.fly ? 1.5 : go ? 5 : 7, dt); G.vx += (tx - G.vx) * e; G.vz += (tz - G.vz) * e; const x0 = G.x, z0 = G.z; if (Math.hypot(G.vx, G.vz) > 0.02) { map.move(G, G.vx * dt, G.vz * dt, TUNE.room); nest.push(G); }
  const real = Math.hypot(G.x - x0, G.z - z0) / dt, turning = Math.min(1, Math.abs(G.rate) / 0.35); if (real < 0.4 * Math.hypot(G.vx, G.vz)) { const q = ease(10, dt); G.vx += ((G.x - x0) / dt - G.vx) * q; G.vz += ((G.z - z0) / dt - G.vz) * q; }
  // steps: length grows with speed; turning on the spot shuffles
  const len = TUNE.step[0] + (TUNE.step[1] - TUNE.step[0]) * clamp((real - 4) / 5, 0, 1) + 0.3 * Math.max(0, real - 9), cad = real > 0.4 ? real / len : 0.95 * turning, was = G.phase; G.gait += ((real > 0.4 ? clamp(real / 4, 0.4, 1) : turning * 0.3) - G.gait) * ease(5, dt);
  if (G.fly) G.gait *= 1 - ease(6, dt); else if (cad > 0.08) { G.phase += cad * dt; if (Math.floor(G.phase) > Math.floor(was)) { G.side = Math.floor(G.phase) % 2 ? 1 : -1; footfall(real > 0.4 ? (G.stride ? 1 : 0.8) : 0.4); } } else if (G.phase % 1 > 0.02) { G.phase = Math.ceil(G.phase); footfall(0.45); }
  // floor height, heavily damped: the pilot never feels a kerb
  const f = map.floor(G.x, G.z); if (place.S.slopes) { G.fv += (clamp((f - (G.f0 ?? f)) / dt, -3, 3) - G.fv) * ease(5, dt); } else G.fv = 0; G.f0 = f; G.vy += ((f - G.y) * 9 - (G.vy - G.fv) * 6) * dt; G.y += G.vy * dt; G.real = real; G.len = real > 0.4 ? len : 1.2;
}
// ---- crouch and hover. air: soles above the ground, duck and dip: how far the body has sunk on its knees
const top = new V(), upW = new V(0, 1, 0), LOFT = 2.8; // metres of head above the pilot's eye
const above = (x, z) => cast(top.set(G.x + x, rig.position.y, G.z + z), upW)?.distance ?? 99;
function over(dx, dz) { const l = Math.hypot(dx, dz) || 1, x = dx / l * 3, z = dz / l * 3, h = cast(top.set(G.x + x, rig.position.y, G.z + z), down); return above(x, z) > LOFT && (!h || rig.position.y - h.distance < map.floor(G.x + x, G.z + z) + 1.6); } // in the air: nothing to drift into or on top of
const roof = () => Math.min(...[[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].map(([x, z]) => above(x, z))) - LOFT; // clear metres over the head
function hover() { if (G.fly || !G.live) return; if (roof() < 1.2) { say('NO ROOM TO HOVER', '', 1.2); sfx.click(400); return; } G.fly = G.rise = true; G.stride = false; G.av = 0; G.air = 0.001; sfx.jets(); pulse(2, 0.5, 200); say('BOOSTERS', 'STICK UP OR DOWN. LET GO TO HOLD', 3); }
function touch() { sfx.step(0, 1); pulse(2, 0.7, 110); G.jv -= 3; targets.shake(G.x, G.z, 2); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; burst(tmp[11].set(G.x + Math.cos(a) * 2.6, G.y + 0.4, G.z + Math.sin(a) * 2.6), 1, [0xd8d4c8, 0xb9b3a4], 1.6, 0.9, 0.9, 2); } for (const t of targets.crabs) if (t.up && Math.hypot(t.x - G.x, t.z - G.z) < 7 && Math.abs(t.y - G.y) < 1.5) knock(t, 'STOMPED', POINTS.stomp); }
function legs(dt) {
  if (G.fly) { // slow and even on purpose: anything quicker, or any sudden start or stop, made him feel sick
    const max = opt(6); let want = G.live ? I.lift * max : -max; if (!I.lift) G.rise = false; if (!I.lift && G.air < 0.7) want = -max * 0.6; // too low to hold: settle
    if (want > 0) want = Math.min(want, clamp((Math.min(TUNE.high - G.air, roof() - 0.5)) * 0.8, 0, max)); if (want < 0) want = Math.max(want, -Math.max(0.2, G.air * 0.8)); // ease in at the top and to the ground
    G.av += (want - G.av) * ease(want > 0 && G.rise ? 1.6 : 2.4, dt); G.air += G.av * dt;
    if ((G.puff -= dt) <= 0) { G.puff = G.av > 0.1 ? 0.03 : 0.07; for (const s of [-1, 1]) { burst(tmp[11].set(G.x + s * 0.95, G.y + G.air, G.z), 1, [0xbfefff, 0xffd27a, 0xe9e6dc], 0.7, 0.42, 0.45, 1.2); bit[(bi + BITS - 1) % BITS].v.y = -4; } }
    if (G.air <= 0) { G.air = G.av = 0; G.fly = false; touch(); }
  }
  sfx.boost(G.fly ? 0.5 + 0.5 * clamp(G.av / opt(6), 0, 1) : 0);
  G.duck += ((G.low ? TUNE.duck : 0) - G.duck) * ease(6, dt); G.dv += (-64 * G.dip - 14 * G.dv) * dt; G.dip = clamp(G.dip + G.dv * dt, -0.2, 0.8);
  G.tuck += (0.5 * clamp(G.air / 2, 0, 1) - G.tuck) * ease(4, dt);
}
// ---- paint shells, armour and the emergency restart
const shells = new Shells(scene, cast, {
  wind: (t) => { const [pn] = pan(t.c); sfx.warn(pn); }, fire: (s) => { const [pn, k] = pan(s.p); sfx.lob(pn, k); }, trail: (p) => burst(p, 1, [0xffb066, 0xff8a2a], 0.3, 0.26, 0.45), wall: (p) => { const [pn, k] = pan(p); sfx.splat(pn, k * 0.5); burst(p, 9, [0xff8a2a, 0xffb066], 5, 0.4, 0.7); },
  hit: (p, d) => { const q = tmp[11].copy(d).negate().applyQuaternion(tq.copy(rig.quaternion).invert()), pn = clamp(q.x, -0.8, 0.8); sfx.splat(pn, 1); sfx.clunk(); pulse(2, 1, 160); G.jv -= 4; glass.splat(q); if (G.done || G.down) return;
    G.arm--; G.armT = 0; score.combo = 0; if (G.arm > 0) { say('HIT', 'ARMOUR ' + G.arm, 1.2, 0xff6a52); return; } // out of armour: everything goes dark and starts again
    G.arm = TUNE.armour; G.down = 1; G.boot = 0; G.live = G.stride = scope.on = false; G.queue = 0; gun.load = 0; missiles.locks.length = 0; score.n = Math.max(0, score.n + POINTS.down); sfx.power(false); setTimeout(() => { if (G.down && G.on) sfx.power(true); }, 700); },
});
function armour(dt) { const h = H(), every = opt(7) && G.live && G.going && !G.done && G.swap < 0 && G.time > 4 ? h.fire || 0 : 0; shells.update(dt, every, targets.crabs, eye, G.y + G.air, G.yaw); if (G.arm < TUNE.armour && (G.armT += dt) > TUNE.mend) { G.arm++; G.armT = 0; sfx.click(800); } }
function turn(dt) {
  const max = opt(2) * RAD, over = Math.abs(I.yaw) - TUNE.free, live = I.hold[1]; let want = 0; if (live && over > 0) want = Math.sign(I.yaw) * max * smooth(over / (15 * RAD)); if (I.turn) want = clamp(want + I.turn * max, -1.6 * max, 1.6 * max);
  if (opt(1)) { G.rate = 0; G.snapT -= dt; const d = Math.sign(want) * (Math.abs(want) > 0.25 * max ? 1 : 0); if (!d) G.snapT = Math.min(G.snapT, 0.15); else if (G.snapT <= 0) { G.yaw += d * 30 * RAD; G.snapT = 0.7; footfall(0.6); } return; }
  G.rate += (want - G.rate) * ease(want ? 4 : 8, dt); if (Math.abs(G.rate) < 1e-4) G.rate = 0; G.yaw += G.rate * dt;
}
// ---- gun
const dirOf = (o, y, p) => o.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
function gunning(dt) {
  const ty = I.hold[1] ? clamp(I.yaw, -TUNE.gunYaw, TUNE.gunYaw) : 0, tp = I.hold[1] ? clamp(I.pitch, TUNE.gunDown, TUNE.gunUp) : -0.32, steady = I.fire > 0.12, e = ease(I.hold[1] ? (steady ? 7 : 13) * (scope.on ? 0.5 : 1) : 3, dt), y0 = aim.yaw, p0 = aim.pitch; aim.yaw += (ty - aim.yaw) * e; aim.pitch += (tp - aim.pitch) * e; const sp = Math.hypot(aim.yaw - y0, aim.pitch - p0) / dt;
  dirOf(gunDir, aim.yaw, aim.pitch); dirOf(ptr, clamp(I.yaw, -1.2, 1.2), clamp(I.pitch, -1, 1));
  eye.set(0, 0, 0).applyMatrix4(rig.matrixWorld); const wd = tmp[5].copy(gunDir).applyQuaternion(rig.quaternion), hs = cast(eye, wd), ht = targets.hit(eye, wd, hs ? hs.distance : 300), d = ht ? ht.d : hs ? hs.distance : 300; point.copy(eye).addScaledVector(wd, Math.max(d, 9)); dist += (clamp(d, 10, 150) - dist) * ease(9, dt); G.under = ht;
  // the left arm would cross the window, so it only comes up when he touches the trigger, and never while he looks down
  G.steadyT = steady && I.hold[1] ? 1.6 : (G.steadyT || 0) - dt; const lookDown = tmp[7].set(0, 0, -1).applyQuaternion(cam.quaternion).applyQuaternion(seat.quaternion).y < -0.42;
  G.kick += -G.kick * ease(11, dt); mecha.aim(aim.yaw, aim.pitch, tmp[6].copy(gunDir).multiplyScalar(Math.max(d, 14)).sub(hull.position), G.kick, dt, G.steadyT > 0 && !lookDown); sfx.servo(Math.min(1, Math.abs(G.rate) / 0.7), Math.min(1, sp / 1.2), G.gait);
  // trigger
  if (gun.load > 0) { gun.load -= dt; if (gun.load <= 0) { gun.load = 0; gun.n = gun.max; K.gunScreen(gun, gunTex); if (G.quick) say('LOADED', '', 0.8, 0x7dffae); G.quick = false; sfx.click(500); pulse(1, 0.5, 40); } }
  G.cool -= dt; const pull = I.fire > 0.75, first = pull && !G.trig; if (I.fire < 0.5) G.trig = false; if (pull) G.trig = true;
  if (first && G.done && G.t > G.done + 2.5) return restart();
  if (G.done || G.swap >= 0) G.queue = 0; else if (first && !gun.load) { if (gun.n) G.queue = gun.burst ? 3 : 1; else { sfx.click(400); act.A(); } }
  if (G.queue && G.cool <= 0) { G.queue--; if (gun.n) { G.cool = gun.burst && G.queue ? 0.1 : 0.22; shoot(); } if (!gun.n) { G.queue = 0; act.A(); } }
  flash.visible = G.t - G.shotT < 0.045;
}
function shoot() {
  G.shot = true; gun.n--; K.gunScreen(gun, gunTex); G.shotT = G.t; G.kick = 1; sfx.shot(); pulse(1, 0.9, 60); flash.rotation.z = Math.random() * 3; mecha.gun.updateWorldMatrix(true, false); muzzle.copy(mecha.muzzle).applyMatrix4(mecha.gun.matrixWorld);
  const d = tmp[5].copy(point).sub(muzzle), L = d.length(); d.divideScalar(L); if (d.dot(tmp[6].copy(gunDir).applyQuaternion(rig.quaternion)) < 0.2) d.copy(tmp[6]);
  const h = cast(muzzle, d), max = h ? h.distance : 320, t = targets.hit(muzzle, d, max); shots.push({ p: muzzle.clone(), d: d.clone(), left: t ? t.d : max, t, wall: !t && !!h }); if (shots.length > TR) shots.shift();
}
const pan = (p) => { tmp[10].copy(p).sub(eye).applyQuaternion(tq.copy(rig.quaternion).invert()); const l = tmp[10].length(); return [tmp[10].x / (l || 1) * 0.8, clamp(1.2 - l / 160, 0.25, 1)]; };
function land(s) {
  const [pn, k] = pan(s.p); if (s.wall) { burst(s.p, 5, [0xfff1b0, 0xffb42e], 5, 0.22, 0.35); burst(s.p, 3, [0xd8d4c8], 0.8, 0.5, 0.6, 2.4); sfx.metal(pn, k * 0.5); return; } if (!s.t || !s.t.t.up) return; const t = s.t.t; sfx.wood(pn, k); burst(s.p, 7, [0xd9b27a, 0xb98d55, t.kind ? 0xff8a1f : t.egg ? 0xe85aa0 : 0x57456e], 6, 0.38, 0.8);
  if (t.kind) { worker(t); return; }
  t.hp -= s.t.ring ? 3 : 1; t.vw += 2.2; if (t.egg) { if (t.hp <= 0) crack(t); return; } if (t.hp <= 0) knock(t, s.t.ring ? 'BULLSEYE' : 'TARGET DOWN', s.t.ring ? POINTS.ring : POINTS.body);
}
function worker(t) { targets.drop(t); if (G.done) return; score.worker(); if (!H().limit) G.time += 10; G.bad++; say(place === port ? 'DOCK WORKER HIT' : 'BYSTANDER HIT', H().limit ? '-200' : '-200 AND 10 SECONDS', 2.5, 0xff6a52); sfx.chime(false); }
function knock(t, why, pts) { targets.drop(t); if (G.done) return; G.hits++; sfx.chime(true); const p = score.crab(pts); if (nest.up && !nest.found) { G.clueT = 7; say(why, p + '  THEY RUN HOME', 1.8, 0x7dffae); return; } if (!H().goal && !H().back && G.hits === targets.crabs.length) finish('HUNT CLEAR ' + clock()); else say(why, p, 1.2, 0x7dffae); }
// an egg breaks; with the last one the whole nest comes down
function crack(t) {
  targets.drop(t); if (G.done) return; const p = score.crab(POINTS.egg), n = targets.eggs.filter((e) => e.up).length; burst(t.c, 16, [0xe85aa0, 0xffd34a, 0xf4ead2], 7, 0.5, 1); nest.found = true; sfx.splat(...pan(t.c)); sfx.chime(true); if (n) { say('EGG BROKEN', p + '  ' + n + ' LEFT', 1.6, 0xff5aa8); return; }
  nest.burst(); const c = tmp[9].set(nest.x, nest.y + 3, nest.z), [pn, k] = pan(c); sfx.boom(pn, k); sfx.blast(); pulse(2, 1, 400); burst(c, 60, [0xd9b27a, 0xb98d55, 0x7d5a36, 0xff7a2a], 15, 1, 2); burst(c, 24, [0xf1c27a, 0x8d8780], 5, 2.2, 1.8, 2.5); for (const g of targets.crabs) if (g.guard && g.up) targets.drop(g); score.n += POINTS.goal; finish('NEST DESTROYED ' + clock());
}
function finish(title) { if (!H().limit) score.n += Math.max(0, Math.round(((H().par || POINTS.par) - G.time) * POINTS.second)); const top = score.save(H().k); G.done = G.t; G.going = false; G.queue = 0; sfx.clear(); say(title, 'SCORE ' + score.n + (top ? '  NEW BEST' : '  BEST ' + score.best(H().k)), 1e9, top ? 0x7dffae : undefined); pedal(); }
function restart() { if (H().goal) { choose(G.hunt); return; } targets.reset(); score.reset(); shells.reset(); G.arm = TUNE.armour; G.hits = G.time = G.bad = G.done = G.pick = 0; G.want = G.hunt; pedal(); G.shot = G.trig = true; say('GO', '', 1.2, 0x7dffae); }
const clock = () => { const s = Math.max(0, H().limit ? Math.ceil(H().limit - G.time) : Math.floor(G.time)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// missiles, radar, floodlight, the clock and crabs that get up again
function systems(dt) {
  score.update(dt); const wd = tmp[5].copy(gunDir).applyQuaternion(rig.quaternion), h = H();
  const ev = missiles.aim(dt, I.lock > 0.4 && I.hold[0] && G.live && !G.done, (got) => { let b = null, a = TUNE.cone; for (const t of targets.prey) if (t.up && t.seen && !got.includes(t) && !missiles.fly.some((f) => f.t === t)) { const q = tmp[6].copy(t.c).sub(eye).angleTo(wd); if (q < a) { a = q; b = t; } } return b; });
  if (ev === 'lock') { sfx.lock(missiles.locks.length); pulse(0, 0.5, 30); } else if (ev === 'fire') { pulse(0, 1, 140); if (!G.going && !G.done) G.going = true; }
  const pull = I.lock > 0.4 && I.hold[0] && G.live; if (pull && !G.trigL && !missiles.n) { sfx.click(400); say('NO MISSILES', 'ONE EVERY 9 SECONDS', 1.2); } G.trigL = pull;
  for (const j of [0, 1]) pods[j].copy(mecha.pods[j]).applyMatrix4(hull.matrixWorld); missiles.update(dt, pods, (p) => { sfx.launch(pan(p)[0]); G.jv -= 1.2; }); if (gun.mis !== missiles.n) { gun.mis = missiles.n; if (G.live) K.gunScreen(gun, gunTex); }
  if (G.ping > 0) G.ping -= dt; G.pingT += dt; ring.visible = G.pingT < 1.4; if (ring.visible) { ring.scale.setScalar(1 + G.pingT * 110); ring.material.opacity = 0.8 * (1 - G.pingT / 1.4); }
  for (const t of targets.prey) { if (t.known > 0) t.known -= dt; if (t.seen && t.known < 2) t.known = 2; const back = h.back || (t.guard && nest.up && t.y > -50 ? NEST.back : 0); if (back && !t.up && !t.egg && t.gone > back && !G.done && Math.hypot(t.x - G.x, t.z - G.z) > 14) targets.raise(t); }
  if (h.night) { const on = G.flood && G.on, f = sky.flood; f.intensity += ((on ? 5 : 0) - f.intensity) * ease(12, dt); f.target.position.copy(gunDir).multiplyScalar(20).add(f.position); f.target.updateMatrixWorld(); targets.light((t) => { const q = tmp[6].copy(t.c).sub(eye), l = q.length(), k = on && t.up ? smooth((0.5 - q.angleTo(wd)) / 0.2) * clamp(1.6 - l / 90, 0, 1) : 0, g = 0.36 + 0.64 * k; t.dim += (g - t.dim) * ease(10, dt); return t.dim; }); } else if (targets.lit !== 0) targets.light((t) => { t.dim = 1; return 1; }); targets.lit = h.night ? 1 : 0;
  if (h.limit && !G.done && G.time >= h.limit) { missiles.locks.length = 0; finish('TIME UP'); }
}
function effects(dt) {
  let n = 0; const o = hud.o; for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i], q = Math.min(s.left, 260 * dt), hit = shells.shot(s.p, s.d, q); if (hit) { shots.splice(i, 1); const [pn, k] = pan(hit.p); sfx.splat(pn, k); burst(hit.p, 12, [0xff8a2a, 0xffb066, 0xffe07a], 7, 0.45, 0.7); if (!G.done) { score.n += POINTS.shell; say('SHELL DOWN', '+' + POINTS.shell, 0.9, 0x7dffae); } continue; } s.p.addScaledVector(s.d, q); s.left -= q; if (s.left <= 0.01) { shots.splice(i, 1); land(s); continue; } o.position.copy(s.p); o.quaternion.setFromUnitVectors(FWD, s.d); o.scale.setScalar(1); o.updateMatrix(); tracers.setMatrixAt(n++, o.matrix); } tracers.count = n; tracers.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < BITS; i++) { const b = bit[i]; if (b.life > 0) { b.life -= dt; if (!b.grow) b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); } const k = b.life > 0 ? b.s * (b.grow ? (1 + b.grow * (1 - b.life / b.max)) * Math.min(1, b.life / b.max * 2.5) : Math.min(1, b.life / b.max * 3)) : 0; o.position.copy(b.p); o.rotation.set(b.spin * b.life, b.spin * b.life * 0.7, 0); o.scale.set(k, b.grow ? k : k * 0.4, k); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); } bits.instanceMatrix.needsUpdate = true;
}
const FWD = new V(0, 0, -1);
// ---- screens, marks and messages
let losI = 0; const seenA = [], seenB = [];
function instruments(dt) {
  // which boards are in plain sight: two checks a frame
  for (let k = 0; k < 2; k++) { const t = targets.list[losI++ % targets.list.length], d = tmp[5].copy(t.c).sub(eye), l = d.length(); d.divideScalar(l); const h = l < 150 && t.up ? cast(eye, d) : null; t.seen = t.up && l < 150 && (!h || h.distance > l - 1.5); }
  seenA.length = seenB.length = 0; for (const t of targets.list) { t.hot = G.under?.t === t; if (t.up && (t.seen || t.known > 2)) { if (t.kind) { if (t.seen) seenB.push(t); } else seenA.push(t); } } hud.marks(seenA, 0, eye); hud.marks(seenB, 1, eye); hud.marks(missiles.locks, 2, eye);
  // map
  const [bx, bz, bs] = place.S.box, s = MAPR * 2 / bs, c = Math.cos(G.yaw), n = Math.sin(G.yaw), a = MAPH / MAPW, u0 = (G.x - bx) / bs, v0 = 1 - (G.z - bz) / bs, cy = 0.333; mapTex.matrix.set(s * c, -s * a * n, u0 - s * c / 2 + s * a * n * cy, s * n, s * a * c, v0 - s * n / 2 - s * a * c * cy, 0, 0, 1);
  const o = hud.o, k = MAPW / 2 / MAPR; targets.list.forEach((t, i) => { const dx = t.x - G.x, dz = t.z - G.z, x = (dx * c - dz * n) * k, y = (-dx * n - dz * c) * k - 0.0317, on = t.up && (t.kind || t.known > 0) && Math.abs(x) < MAPW / 2 - 0.004 && Math.abs(y) < MAPH / 2 - 0.004; o.position.set(x, y, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(on ? 1 : 0); o.updateMatrix(); blips.setMatrixAt(i, o.matrix); }); { const w = H().goal === 'flag' ? flag : nest.up && (nest.found || G.clueT > 0) ? nest : null; let x = 0, y = 0; if (w) { const dx = w.x - G.x, dz = w.z - G.z; x = (dx * c - dz * n) * k; y = (-dx * n - dz * c) * k; const q = Math.min(1, (MAPW / 2 - 0.008) / Math.max(1e-6, Math.abs(x)), y > 0 ? (MAPH / 2 + 0.0317 - 0.008) / y : (MAPH / 2 - 0.0317 - 0.008) / Math.max(1e-6, -y)); x *= q; y *= q; } o.position.set(x, y - 0.0317, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(w ? 1.7 : 0); o.updateMatrix(); blips.setMatrixAt(targets.list.length, o.matrix); } blips.count = targets.list.length + 1; blips.instanceMatrix.needsUpdate = true;
  // looking down at the right-hand screen turns it into the setup page
  const hd = tmp[5].set(0, 0, -1).applyQuaternion(cam.quaternion).applyQuaternion(seat.quaternion), hp = tmp[6].copy(cam.position).applyMatrix4(seat.matrix); let look = -1, best = 16; if (r.xr.isPresenting && G.live) screens.forEach((q, i) => { const a = hd.angleTo(tmp[7].copy(q.p).sub(hp)) / RAD - (G.look === i ? 5 : 0); if (a < best) { best = a; look = i; } });
  if (look !== G.look) { G.look = look; screens.forEach((q, i) => { q.e.visible = i === look; }); if (G.live && !G.down) pedal(); } const g = look === 2;
  G.bodyT -= dt; if (!g && G.live && G.bodyT <= 0) { G.bodyT = 0.4; const run = G.stride && G.real > 0.4, b = { kmh: Math.round(G.real * 3.6), mode: G.fly ? 'HOVER' : G.low ? 'LOW' : run ? 'RUN' : G.real > 0.4 ? 'WALK' : 'HOLD', legs: G.gait > 0.1, arms: gun.load > 0 || G.t - G.shotT < 0.5, arm: G.arm, max: TUNE.armour }, key = JSON.stringify(b); if (key !== G.bodyK) { G.bodyK = key; K.bodyScreen(b, bodyTex); } }
  if (g !== G.glance) { G.glance = g; rightScr.material.map = g ? setupTex : bodyTex; if (g) { K.setupScreen(setupState(), setupTex); sfx.click(1000); } }
  if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) G.msg = G.sub = ''; } let m = G.msg, b = G.sub, col = G.msgC; if (G.ejT > 0) { m = 'EJECT ' + Math.max(1, Math.ceil(TUNE.eject - G.ejT)); b = 'LET GO TO CANCEL'; col = 0xff6a52; } else if (G.down) { m = 'SYSTEMS DOWN'; b = 'RESTARTING. ' + POINTS.down; col = 0xff6a52; } else if (!G.live && r.xr.isPresenting) { m = G.on ? 'STARTING UP' : 'PUSH THE RED LEVER'; b = G.on ? '' : 'RIGHT SIDE. SQUEEZE TO GRAB IT'; col = undefined; } else if (!G.done && r.xr.isPresenting && !(I.hold[0] && I.hold[1]) && !grab[0] && !grab[1] && !G.msg) { m = 'SQUEEZE BOTH GRIPS'; b = 'TO TAKE THE STICKS'; col = undefined; } if (!m && gun.load) { m = 'LOADING'; col = undefined; } if (!m && G.live && !G.done && picking()) { m = H().name; b = 'WALK TO START. B: NEXT HUNT'; col = undefined; }
  const tags = !G.live ? [] : seenA.map((t) => { const p = t.tag ||= new V(); p.copy(t.c).sub(eye); const d = p.length(); p.applyQuaternion(tq.copy(rig.quaternion).invert()); return { p, d, r: Math.max(t.r, d * 0.028), hot: t.hot, seen: t.seen }; });
  hud.update({ on: G.boot > 2.7 && (G.boot > 3 || Math.sin(G.boot * 80) > 0), t: G.t, yaw: G.yaw, time: clock(), hits: G.hits, total: H().back ? 0 : targets.crabs.length, aim: aimText(), mark: mark(), score: score.n, combo: score.combo, locks: missiles.locks.length, moving: G.real > 0.4, legs: G.legs, foot: G.gait > 0.05 ? -G.side : 0, stride: G.stride, low: G.low, alt: G.fly ? G.air : -1, foot2: G.done && !G.pick && G.t > G.done + 2.5 ? 'TRIGGER: AGAIN   B: NEXT HUNT' : '', arm: G.arm, armMax: TUNE.armour, soon: shells.soon(eye), zoom: scope.on, gun: gunDir, ptr, dist, armed: I.hold[1], ammo: gun.load ? 1 - gun.load / TUNE.reload : gun.n / gun.max, turn: opt(1) ? 0 : G.rate, msg: m, sub: b, msgC: col, tags });
}
let charmA = 0, charmV = 0;
export function step(dt) {
  G.t += dt; if (G.going) G.time += dt; pickHunt(dt); swap(dt); boot(dt); turn(dt); walk(dt); legs(dt); scope.update(dt);
  // the machine bounces, the frame a little, the pilot not at all
  const s = Math.abs(Math.sin(Math.PI * (G.phase % 1))), up = (s - 0.6) * G.gait; G.jv += (-160 * G.jolt - 16 * G.jv) * dt; G.jolt += G.jv * dt; rig.position.set(G.x, G.y + TUNE.eye + G.air - G.duck - G.dip, G.z); rig.rotation.y = G.yaw; const sw = Math.sin(Math.PI * G.phase) * G.gait;
  hull.position.set(sw * 0.07, up * TUNE.bounce + G.jolt * 0.35, 0); hull.rotation.z = -sw * 0.008; const f = opt(0) / 1000; pit.position.set(sw * f * 0.3, up * f + G.jolt * f * 1.6, 0); rig.updateMatrixWorld(true); levers(dt);
  gunning(dt); mecha.walk(G.phase, G.len, G.real > 0.4 ? G.legs : 0, G.gait, G.duck + G.dip + G.tuck); mecha.finish(tmp[9].copy(pit.position).sub(hull.position)); effects(dt); targets.update(dt); systems(dt); quest(dt); sky.follow(rig.position); armour(dt); if (G.air < 1.5) for (const t of targets.crabs) if (t.up && Math.hypot(t.x - G.x, t.z - G.z) < 4 && Math.abs(t.y - G.y) < 1.5) { sfx.wood(0, 1); burst(t.c, 8, [0xd9b27a, 0x57456e], 6, 0.4, 0.8); knock(t, 'STOMPED', POINTS.stomp); }
  charmV += (-38 * charmA - 1.6 * charmV + G.rate * 5 * (Math.abs(G.rate) > 0.02 ? 1 : 0)) * dt + G.jv * dt * 0.35; charmA = clamp(charmA + charmV * dt, -0.9, 0.9); charm.rotation.z = charmA;
  tq.setFromEuler(eu.set(I.hold[0] ? -I.walk[1] * 0.12 : 0, 0, I.hold[0] ? -I.walk[0] * 0.12 : 0)); sticks[0].quaternion.copy(stickQ[0]).multiply(tq); tq.setFromEuler(eu.set(I.hold[1] ? clamp(aim.pitch, -0.5, 0.5) * 0.3 : 0, I.hold[1] ? aim.yaw * 0.4 : 0, 0)); sticks[1].quaternion.copy(stickQ[1]).multiply(tq); instruments(dt);
}
// ---- loop
const gunCam = () => scope.render(r, scene, eye, G.yaw + aim.yaw, aim.pitch, [pit, hull, seat, hud.root, glass.tint, ...glass.spots.map((s) => s.o)]);
let last = 0, fN = 0, fT = 0;
function frame(t, xf) { const raw = (t - last) / 1000; last = t; const dt = clamp(raw, 0.001, 0.05); fN++; fT += raw; if (fT >= 1) { fps = Math.round(fN / fT); fN = fT = 0; if (G.glance) K.setupScreen(setupState(), setupTex); } if (r.xr.isPresenting) { if (xf) readXR(xf, dt); } else readFlat(); if (r.xr.isPresenting || flat.on || !flat.shown) { step(dt); gunCam(); r.render(scene, cam); flat.shown = 1; } }
const vr = $('vr'), fl = $('flat'), card = $('card');
r.xr.addEventListener('sessionstart', () => { needSeat = 12; $('err').style.display = 'none'; card.style.display = 'none'; I.yaw = I.pitch = 0; const s = r.xr.getSession(); if (s.supportedFrameRates && s.updateTargetFrameRate) { const f = [...s.supportedFrameRates]; if (f.includes(72)) s.updateTargetFrameRate(72).catch(() => {}); } r.xr.getReferenceSpace()?.addEventListener('reset', () => { needSeat = 3; }); let last = 0; try { last = +localStorage.getItem('mechaHunt') || 0; } catch (e) { /* first visit */ } if (HUNTS[last] && last !== G.hunt) { G.want = last; choose(last); } else home(); G.on = G.live = false; G.boot = 0; K.pedScreen('STANDBY', 'RED LEVER', '#ffc14a', pedTex); });
r.xr.addEventListener('sessionend', () => { flat.on = false; flat.shown = 0; card.style.display = ''; I.hold = [false, false]; I.grip = [false, false]; near[0] = near[1] = null; release(0); release(1); G.on = false; home(); for (const f of free) f.visible = false; for (const g of gripped) g.visible = true; size(); });
vr.onclick = async () => { sfx.start(); vr.disabled = true; try { await r.xr.setSession(await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local'] })); } catch (e) { msg.textContent = 'VR did not start: ' + e.message; } vr.disabled = false; };
fl.onclick = () => { sfx.start(); flat.on = true; home(); power(true); card.style.display = 'none'; $('pad').className = matchMedia('(pointer:coarse)').matches ? 'on' : ''; };
if (new URLSearchParams(location.search).has('test')) Object.assign(window, { T: { nest, flag, quest, enter, stage, buildStage, crack, knock, mapTex, sky2: sky, get place() { return place; }, get fps() { return fps; }, shells, glass, scope, gunCam, hover, nextHunt, picking, opt, power, lever, grab, hand, ctl, near, G, I, aim, step, r, scene, cam, seat, flat, targets, gun, set, map, act, press, rig, mecha, hull, hud, missiles, score, sky, home, choose, finish, HUNTS, screens,  port, THREE, setupTex, bodyTex, rightScr, K, setupState, sfx, free, gripped, sit, start: () => r.setAnimationLoop(frame) } });
else r.setAnimationLoop(frame);
fl.disabled = false; const ok = await navigator.xr?.isSessionSupported?.('immersive-vr').catch(() => false); vr.disabled = !ok; msg.textContent = ok ? 'Sit down, headset on, then press Enter VR.' : 'Open this page in the Quest browser to walk it. Here you can take a look around: drag to aim, stick to walk.';
window.ready = 1;
