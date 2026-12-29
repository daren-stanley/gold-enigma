// Pictures from any spot, after running any code: node tools/shot.mjs "name=x|y|z|pitch|yaw|fov|code" ... (setup as in xr-test.mjs; writes /home/claude/t/name.png, prints draws and triangles)
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 900, height: 760 } });
p.on('pageerror', e => console.log('ERR', e.stack.slice(0,600))); p.on('console', m => m.type() === 'error' && console.log('CON', m.text().slice(0, 400)));
await p.route('https://cdn.jsdelivr.net/npm/**', r => { const m = r.request().url().match(/npm\/(three|three-mesh-bvh)@[^/]+\/(.*)/); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(`/home/claude/t/node_modules/${m[1]}/${m[2]}`) }); });
await p.goto('http://localhost:8123/?test'); await p.waitForFunction('window.ready', null, { timeout: 120000 });
await p.evaluate(() => { document.getElementById('card').style.display = 'none'; window.run = (n, dt = .02) => { for (let i = 0; i < n; i++) T.step(dt); }; T.flat.free = 1; T.power(true); T.I.hold[0] = T.I.hold[1] = true; run(200); });
for (const a of process.argv.slice(2)) { const i = a.indexOf('='), n = a.slice(0, i), [x, y, z, pitch, yaw, fov, ...rest] = a.slice(i + 1).split('|'), code = rest.join('|');
  const v = await p.evaluate(async ([c, code]) => { const out = await (new (Object.getPrototypeOf(async function(){}).constructor)(code))(); T.cam.position.set(...c.slice(0, 3)); T.cam.rotation.set(c[3], c[4], 0, 'YXZ'); T.cam.fov = c[5]; T.cam.aspect = 900/760; T.cam.updateProjectionMatrix(); T.seat.updateMatrixWorld(true); T.step(.0005); T.scope.n = 0; T.gunCam(); T.r.render(T.scene, T.cam); return [out, T.r.info.render.calls, T.r.info.render.triangles]; }, [[x, y, z, pitch, yaw, fov].map(Number), code]);
  console.log(n, JSON.stringify(v)); await p.screenshot({ path: `/home/claude/t/${n}.png` }); }
await b.close();
