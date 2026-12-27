// Drives the game in a simulated Quest 3 (IWER). In /home/claude/t: npm i three@0.170.0 three-mesh-bvh@0.7.8 iwer; serve the repo on port 8123; node tools/xr-test.mjs
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1000, height: 800 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text().slice(0, 300)));
await p.route('https://cdn.jsdelivr.net/npm/**', r => { const m = r.request().url().match(/npm\/(three|three-mesh-bvh)@[^/]+\/(.*)/); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(`/home/claude/t/node_modules/${m[1]}/${m[2]}`) }); });
await p.addInitScript({ content: fs.readFileSync('/home/claude/t/node_modules/iwer/build/iwer.js', 'utf8') + ';window.dev=new IWER.XRDevice(IWER.metaQuest3);dev.installRuntime({forceInstall:true});' });
await p.addInitScript(() => { try { localStorage.mechaWalk = '[1,0,3,4,1]'; } catch (e) {} });
await p.goto('http://localhost:8123/?test'); await p.waitForFunction('window.ready', null, { timeout: 120000 });
console.log('migrated', await p.evaluate(() => JSON.stringify(T.set.v)));
await p.evaluate(() => { T.power(false); T.G.on = false; T.flat.free = 0; document.getElementById('card').style.display = ''; T.r.render = (s, c) => { if (T.r.xr.isPresenting) { T.scene.updateMatrixWorld(); T.r.xr.updateCamera(c); } }; T.start(); });
await p.click('#vr'); await p.waitForTimeout(1500);
const st = () => p.evaluate(() => { const { G, I, grab, lever, gun } = T; return JSON.stringify({ on: G.on, live: G.live, grab: grab.map(g => g && g.k), grip: I.grip, hold: I.hold, walk: I.walk.map(x => +x.toFixed(2)), amt: +I.amt.toFixed(2), real: +(G.real || 0).toFixed(1), stride: G.stride, look: G.look, n: gun.n, load: +gun.load.toFixed(2), pt: +lever.power.t.toFixed(2), xr: T.r.xr.isPresenting, msg: G.msg, hunt: G.hunt, want: G.want, mis: T.missiles.n, locks: T.missiles.locks.length, score: T.score.n, ping: +G.ping.toFixed(1), x: +G.x.toFixed(1), z: +G.z.toFixed(1), shown: T.free.map(f => f.visible) }); });
const say = async (n) => console.log(n.padEnd(26), await st());
// hand to a place given in the cockpit frame; the head starts at its own height
const to = (h, x, y, z) => p.evaluate(([h, x, y, z]) => { const s = T.seat, q = new T.THREE.Vector3(x, y, z); s.updateMatrixWorld(true); q.applyMatrix4(s.matrix.clone().invert()); const c = dev.controllers[h], ref = new T.THREE.Vector3(); c.position.set(q.x, q.y + dev.position.y - T.cam.position.y, q.z); }, [h, x, y, z]);
const at = (k) => p.evaluate((k) => T.lever[k].p.toArray(), k), grip = (h, v) => p.evaluate(([h, v]) => dev.controllers[h].updateButtonValue('squeeze', v), [h, v]), btn = (h, b, v) => p.evaluate(([h, b, v]) => dev.controllers[h].updateButtonValue(b, v), [h, b, v]), w = (t) => p.waitForTimeout(t);
await say('cold'); await to('left', -.33, -.4, -.2); await to('right', .3, -.4, -.2); await grip('left', 1); await w(300); await say('grip left while cold');
let a = await at('power'); await to('right', ...a); await w(300); await say('right near power'); await grip('right', 1); await w(300); await say('grabbed'); await to('right', a[0], a[1], a[2] - .11); await w(400); await say('pushed'); await grip('right', 0); await w(6000); await say('booted');
await to('right', .33, -.4, -.2); await w(200); await grip('right', 1); await w(300); await say('both sticks');
await p.evaluate(() => { T.set.v[5] = 1; }); await to('left', -.33, -.4, -.22); await w(500); await say('push 2 cm'); await to('left', -.33, -.4, -.26); await w(700); await say('push 6 cm'); await to('left', -.33, -.4, -.32); await w(900); await say('push 12 cm');
await btn('left', 'thumbstick', 1); await w(200); await btn('left', 'thumbstick', 0); await w(700); await say('run while pushing'); await to('left', -.21, -.4, -.2); await w(700); await say('push right'); await to('left', -.33, -.4, -.2); await w(1500); await say('back to centre'); await p.evaluate(() => { T.set.v[5] = 0; }); await to('left', -.33, -.4, -.32); await w(700); await say('option off');
await btn('right', 'trigger', 1); await w(1500); await btn('right', 'trigger', 0); await w(300); await say('burst');
// radar, missiles: face a crab, hold the left trigger, let go
await btn('left', 'y-button', 1); await w(200); await btn('left', 'y-button', 0); await say('radar');
await p.evaluate(() => { T.home(); T.G.yaw = 0; }); await w(800); await btn('left', 'trigger', 1); await w(1500); await say('locking'); await btn('left', 'trigger', 0); await w(4500); await say('missiles landed');
// the hunt dial: grab, turn the wrist, let go
await grip('right', 0); a = await at('dial'); await to('right', ...a); await w(300); await grip('right', 1); await w(200); const roll = (d) => p.evaluate((d) => { const c = dev.controllers.right, q = new T.THREE.Quaternion().setFromAxisAngle(new T.THREE.Vector3(0, 0, 1), -d); c.quaternion.set(q.x, q.y, q.z, q.w); }, d);
await roll(.5); await w(300); await say('dial one on'); await roll(.95); await w(300); await say('dial two on'); await grip('right', 0); await roll(0); await w(9000); await say('dusk hunt'); await btn('left', 'x-button', 1); await w(200); await btn('left', 'x-button', 0); await w(200); await say('lights');
await p.evaluate(() => { T.targets.drop(T.targets.crabs[5]); T.G.going = true; T.G.time = 170; }); await w(9500); await say('crab back ' + await p.evaluate(() => T.targets.crabs[5].up)); await w(5000); await say('time up'); await to('right', .33, -.4, -.2);
await grip('left', 0); a = await at('load'); await to('left', ...a); await w(300); await grip('left', 1); await w(300); await to('left', a[0], a[1], a[2] + .1); await w(150); await say('loading lever'); await w(1500); await say('loaded'); await grip('left', 0); await w(300);
a = await at('eject'); await to('left', ...a); await w(300); await grip('left', 1); await w(200); await to('left', a[0], a[1] + .08, a[2] + .05); await w(500); await say('eject held'); await grip('left', 0); await w(600); await say('eject let go'); await to('left', ...a); await w(300); await grip('left', 1); await w(200); await to('left', a[0], a[1] + .08, a[2] + .05); await w(6000); await say('ejected');
await grip('left', 0); await grip('right', 0); await p.click('#vr'); await w(1200); await say('second visit');
await b.close();
