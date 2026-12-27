// The cockpit glass: starts almost black and clears as the power comes up, takes paint splats, and shows the gun camera.
import * as THREE from 'three';
const V = THREE.Vector3, DEPTH = 1.7; // everything further out than this is behind the glass
const flat = (z) => `gl_Position.z = (projectionMatrix[2][2] * -${z.toFixed(2)} + projectionMatrix[3][2]) / ${z.toFixed(2)} * gl_Position.w;`;
export class Glass {
  constructor(parent) {
    this.dim = 1; const m = new THREE.MeshBasicMaterial({ color: 0x04070c, transparent: true, depthWrite: false, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + flat(DEPTH)); }; m.customProgramCacheKey = () => 'tint';
    this.tint = new THREE.Mesh(new THREE.SphereGeometry(DEPTH, 16, 12), m); this.tint.renderOrder = 15; this.tint.frustumCulled = false; parent.add(this.tint);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, blob = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
    for (const [col, k] of [['#7a2f08', 5], ['#ff8a2a', 0]]) { seed = 5; g.fillStyle = col; blob(128, 112, 44 + k); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.3, d = 48 + r() * 48, q = 5 + r() * 9; for (let j = 0; j < 8; j++) blob(128 + Math.cos(a) * d * j / 8, 112 + Math.sin(a) * d * j / 8, q * (1.25 - j / 11) * 0.8 + k); blob(128 + Math.cos(a) * d, 112 + Math.sin(a) * d, q + k); } } g.fillStyle = '#ffc48a'; blob(112, 96, 11); blob(136, 90, 5);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.spots = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.visible = false; o.renderOrder = 16; parent.add(o); return { o, t: 0, y: 0, e: 0 }; }); this.i = 0; this.v = new V();
  }
  // dir: where it came from, in the cockpit frame. It lands beside the line of aim, never on it
  splat(dir) { const s = this.spots[this.i++ % 4], y = Math.atan2(-dir.x, -dir.z), k = Math.random() < 0.5 ? -1 : 1, a = Math.max(-0.75, Math.min(0.75, y)) + k * (0.24 + Math.random() * 0.12), e = 0.02 + Math.random() * 0.26; s.t = 5.5; s.a = a; s.e = e; s.o.rotation.z = 0; s.k = 0.3 + Math.random() * 0.1; }
  clean() { for (const s of this.spots) { s.t = 0; s.o.visible = false; } }
  update(dt, want) {
    this.dim += (want - this.dim) * (1 - Math.exp(-9 * dt)); this.tint.visible = this.dim > 0.01; this.tint.material.opacity = 0.95 * this.dim;
    for (const s of this.spots) { if (s.t <= 0) { s.o.visible = false; continue; } s.t -= dt; s.e -= 0.022 * dt; const R = 1.05, o = s.o; o.position.set(-Math.sin(s.a) * Math.cos(s.e) * R, Math.sin(s.e) * R, -Math.cos(s.a) * Math.cos(s.e) * R); o.rotation.set(0, s.a, 0); const q = s.k * Math.min(1, (5.5 - s.t) / 0.07); o.scale.set(q, q * (1 + (5.5 - s.t) * 0.05), 1); o.material.opacity = Math.min(0.92, s.t / 2); o.visible = true; }
  }
}
// The gun camera: a round picture on the reticle, three times closer
export class Scope {
  constructor(ret, size = 230, zoom = 3) {
    this.on = false; this.k = 0; this.n = 0; const T = this.rt = new THREE.WebGLRenderTarget(416, 416, { samples: 4 }); T.isXRRenderTarget = true; T.texture.colorSpace = THREE.SRGBColorSpace; T.texture.internalFormat = 'RGBA8'; // looks like the headset's own target, so no shader is built twice
    this.cam = new THREE.PerspectiveCamera(2 * Math.atan(size * 1.5 / 2048 / 0.95) * 180 / Math.PI / zoom, 1, 4, 1400); this.cam.rotation.order = 'YXZ';
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: T.texture } }, vertexShader: `varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${flat(1.5)} }`,
      fragmentShader: `uniform sampler2D map; varying vec2 v; void main() { vec2 p = (v - 0.5) * 2.0, a = abs(p); float r = length(p); vec3 c = texture2D(map, v).rgb * (1.0 - 0.45 * smoothstep(0.75, 0.97, r));
        float l = max(step(a.x, 0.007) * step(0.1, a.y) * step(a.y, 0.45), step(a.y, 0.007) * step(0.1, a.x) * step(a.x, 0.45)); l = max(l, 1.0 - smoothstep(0.014, 0.022, r)); c = mix(c, vec3(0.49, 1.0, 0.68), l); c = mix(c, vec3(0.02, 0.09, 0.06), smoothstep(0.955, 0.965, r)); gl_FragColor = vec4(c, 1.0); }` });
    this.o = new THREE.Mesh(new THREE.CircleGeometry(size, 48), m); this.o.renderOrder = 22; this.o.frustumCulled = false; this.o.visible = false; ret.add(this.o);
  }
  update(dt) { this.k += ((this.on ? 1 : 0) - this.k) * (1 - Math.exp(-14 * dt)); if (this.k < 0.02 && !this.on) this.k = 0; this.o.visible = this.k > 0; this.o.scale.setScalar(Math.max(0.01, this.k)); }
  // hide: things that must not be in the picture. Every second frame is enough
  render(r, scene, eye, yaw, pitch, hide) {
    if (!this.o.visible || this.n++ % 2) return; const c = this.cam; c.position.copy(eye); c.rotation.set(pitch, yaw, 0); const old = r.getRenderTarget(), xr = r.xr.enabled, auto = scene.matrixWorldAutoUpdate, was = hide.map((o) => o.visible);
    for (const o of hide) o.visible = false; r.xr.enabled = false; scene.matrixWorldAutoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(old); r.xr.enabled = xr; scene.matrixWorldAutoUpdate = auto; hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
