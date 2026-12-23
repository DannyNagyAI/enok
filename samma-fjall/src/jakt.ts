import * as THREE from 'three';
import type { Land, Shared } from './data';
import type { Flight } from './flight';
import { COMMON } from './glsl';
import { lit, Shape, type Beast, type Home, type V3 } from './props';

const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
/** Ripans riktiga storlek bredvid örnen, också på håll. */
const SIZE = 1.15;
type Bird = { b: Beast; p: THREE.Vector3; yaw: number; v: number; bank: number; wings: [THREE.Mesh, THREE.Mesh]; turn: number; gone: number };

/** Ripjakten. Flocken går på heden, smattrar upp när örnen kommer, och en av dem blir bytet. Inget blod, bara dun som yr. */
export class Hunt {
  group = new THREE.Group(); state: 'av' | 'mark' | 'flykt' | 'fast' | 'bo' = 'av'; misses = 0; center = new THREE.Vector3();
  onFlush: () => void = () => {}; onCatch: () => void = () => {}; onMiss: () => void = () => {};
  private birds: Bird[] = []; private q!: Bird; private t = 0; private first = new THREE.Vector2(); private down: THREE.Points; private dt0 = 99; private o = new THREE.Vector3(); private e = new THREE.Euler(0, 0, 0, 'YXZ'); private r = new THREE.Quaternion();

  constructor(shared: Shared, private land: Land, private home: Home) {
    const W: V3 = [.80, .77, .74], G: V3 = [.42, .36, .32], m = lit(shared);
    const wing = (s: number) => { const g = new Shape(), n = [0, .10, .20, .28, .33], lead = [-.055, -.075, -.070, -.045, -.005], trail = [.075, .070, .055, .040, .010];
      g.grid(4, 3, (u, v) => { const i = Math.round(u * 4); return g.vert(s * n[i], .012 * Math.sin(v * 3.14) - .02 * u * u, mix(lead[i], trail[i], v), i === 0 || v > .9 ? G : W); }); return g.geo(); };
    const L = wing(-1), R = wing(1);
    for (const b of home.grouse) { const w = [new THREE.Mesh(L, m), new THREE.Mesh(R, m)] as [THREE.Mesh, THREE.Mesh]; for (const x of w) { x.frustumCulled = false; x.visible = false; b.mesh.add(x); } w[0].position.set(-.055, .165, -.01); w[1].position.set(.055, .165, -.01); this.birds.push({ b, p: new THREE.Vector3(), yaw: 0, v: 0, bank: 0, wings: w, turn: 0, gone: 0 }); }
    const N = 18, a = new Float32Array(N * 3); for (let i = 0; i < a.length; i++) { const s = Math.sin(i * 127.1 + 9) * 43758.5; a[i] = s - Math.floor(s); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.down = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...shared, uO: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uT: { value: 99 }, uPx: { value: 1 } }, transparent: true, depthWrite: false,
      vertexShader: COMMON + `uniform vec3 uO, uV; uniform float uT, uPx; varying float vA, vR; void main(){ vec3 q = position*2.-1.; float s = 1.-exp(-uT*2.2); vec3 p = uO+uV*(1.-exp(-uT*.9))/.9*(.86+.26*position.y)+q*vec3(1.7,1.2,1.7)*s; p.y -= uT*uT*.10+uT*.12; p.x += sin(uT*2.+q.z*6.)*.18*uT; p.xz += uWind*uT*.35;
        vA = smoothstep(4.2,1.4,uT)*smoothstep(0.,.05,uT); vR = q.x*3.+uT*2.*q.y; vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = clamp(uPx*(26.+40.*position.x)/max(-v.z,.5), 1.5*uPx, 26.*uPx); }`,
      fragmentShader: `varying float vA, vR; void main(){ vec2 p = gl_PointCoord-.5; p = mat2(cos(vR),-sin(vR),sin(vR),cos(vR))*p; p.y += p.x*p.x*.9-.05; float d = length(p*vec2(1.,2.7)); gl_FragColor = vec4(1.,.93,.84,smoothstep(.5,.2,d)*vA*.92); }` }));
    this.down.frustumCulled = false; this.down.visible = false; this.group.add(this.down);
  }

  /** Som ny, när man blir örn igen. */
  om() { this.state = 'av'; this.t = 0; this.dt0 = 99; this.misses = 0; this.home.air = false; this.home.reach = 160; for (const w of this.birds) { w.b.mesh.scale.setScalar(1); w.b.mesh.rotation.set(0, 0, 0); w.wings[0].visible = w.wings[1].visible = false; w.gone = 0; } }
  /** Lägg flocken på heden. */
  start(x: number, z: number) { this.first.set(x, z); this.misses = 0; this.put(x, z); }
  private put(x: number, z: number) {
    this.state = 'mark'; this.home.air = false; this.home.reach = 520; this.home.settle(x, z); this.center.set(x, this.land.ground(x, z), z); this.t = 0;
    for (const w of this.birds) { w.b.mesh.scale.setScalar(SIZE); w.wings[0].visible = w.wings[1].visible = false; w.gone = 0; }
  }
  /** Bytet syns, och är värt att titta mot. */
  get target() { return this.state === 'flykt' ? this.q.p : this.state === 'mark' ? this.center : null; }

  private flush(fl: Flight) {
    this.state = 'flykt'; this.t = 0; this.home.air = true; let best = -9;
    for (const w of this.birds) { w.p.copy(w.b.mesh.position); const dx = w.p.x - fl.pos.x, dz = w.p.z - fl.pos.z, k = (dx * fl.dir.x + dz * fl.dir.z) / Math.hypot(dx, dz); if (k > best) { best = k; this.q = w; } }
    this.birds.forEach((w, i) => { const me = w === this.q; w.yaw = fl.yaw + (me ? .15 : (i % 2 ? 1 : -1) * (.55 + i * .22)); w.v = 5; w.turn = i * 1.7; w.wings[0].visible = w.wings[1].visible = true; }); this.onFlush();
  }
  update(dt: number, time: number, fl: Flight) {
    if (this.dt0 < 5) { this.dt0 += dt; } const u = (this.down.material as THREE.ShaderMaterial).uniforms; u.uT.value = this.dt0; u.uPx.value = devicePixelRatio > 1.6 ? 1.6 : 1; this.down.visible = this.dt0 < 4.3;
    fl.prey = null; fl.stalk = this.state === 'mark' ? this.center : null; if (this.state === 'av') return; const P = fl.pos;
    if (this.state === 'mark') { this.t += dt; const d = Math.hypot(this.center.x - P.x, this.center.z - P.z); if (fl.mode === 'luft' && this.t > 1 && d < 78 && d > 24 && fl.agl < 27 && ((this.center.x - P.x) * fl.dir.x + (this.center.z - P.z) * fl.dir.z) / d > .72) this.flush(fl); return; }
    if (this.state === 'flykt') {
      this.t += dt; const q = this.q, D = q.p.distanceTo(P);
      for (const w of this.birds) {
        const me = w === q, near = D < 70, want = me ? near ? clamp(fl.speed - 7.5 - this.misses * 2 - this.t * .4, 6, 32) : 14 : 17; w.v = damp(w.v, want, this.t < 1 ? 3 : 4, dt);
        const weave = me ? Math.sin(this.t * 1.5 + w.turn) * .42 / (1 + this.misses) : 0; w.yaw += weave * dt; w.bank = damp(w.bank, weave * 1.6, 4, dt);
        w.p.x -= Math.sin(w.yaw) * w.v * dt; w.p.z -= Math.cos(w.yaw) * w.v * dt; const g = this.land.ground(w.p.x, w.p.z);
        if (!me && this.t > 5) w.gone += dt; const h = w.gone ? Math.max(.1, 5 - w.gone * 2) : 6.2 + Math.sin(this.t * 1.1 + w.turn) * .8; w.p.y = Math.max(g + .1, damp(w.p.y, g + h, 1.7, dt)); this.pose(w, time, w.gone < 3);
      }
      fl.prey = this.t > .25 ? q.p : null; fl.preyPull = Math.min(1.2, .95 + this.misses * .15);
      this.o.copy(P).addScaledVector(fl.dir, .5); this.o.y -= .3; if (this.t > .6 && this.o.distanceTo(q.p) < 3.2 + this.misses * .5) { this.grab(fl); return; }
      if (this.t > 24 || D > 230 || this.t > 4 && D > 120 && (q.p.x - P.x) * fl.dir.x + (q.p.z - P.z) * fl.dir.z < 0) { this.misses++; let x = q.p.x, z = q.p.z; const k = Math.hypot(x - this.first.x, z - this.first.y); if (k > 260 || this.land.isWater(x, z)) { x = this.first.x + (x - this.first.x) * 260 / Math.max(k, 260); z = this.first.y + (z - this.first.y) * 260 / Math.max(k, 260); } if (this.land.isWater(x, z)) { x = this.first.x; z = this.first.y; } fl.prey = null; this.put(x, z); this.onMiss(); }
      return;
    }
    const m = this.q.b.mesh;
    if (this.state === 'fast') { // hänger i klorna
      this.o.set(0, -.47, .0).applyQuaternion(fl.quat).add(P); m.position.copy(this.o); this.e.set(.10 + Math.sin(time * 2.2) * .03, 1.05, Math.sin(time * 1.7) * .04); m.quaternion.copy(fl.quat).multiply(this.r.setFromEuler(this.e)); m.visible = true; m.scale.setScalar(SIZE);
    } else m.visible = this.t > 0;
  }
  private pose(w: Bird, time: number, show: boolean) {
    const m = w.b.mesh, beat = this.t < 1.6 || Math.sin(this.t * 2.1 + w.turn) > -.2, a = beat ? Math.sin(time * 52 + w.turn) * .95 : -.18; m.visible = show; w.b.sh.mesh.visible = false;
    m.position.copy(w.p); m.rotation.set(.12, w.yaw, w.bank, 'YXZ'); w.wings[0].rotation.set(0, 0, -a); w.wings[1].rotation.set(0, 0, a);
  }
  private grab(fl: Flight) {
    this.state = 'fast'; fl.prey = null; fl.carry = true; const u = (this.down.material as THREE.ShaderMaterial).uniforms; (u.uO.value as THREE.Vector3).copy(this.q.p); (u.uV.value as THREE.Vector3).copy(fl.dir).multiplyScalar(fl.speed + 6); this.dt0 = 0;
    for (const w of this.birds) if (w !== this.q) w.b.mesh.visible = false; for (const x of this.q.wings) x.visible = false; this.onCatch();
  }
  /** Hemma: maten läggs på bokanten, och efter en stund är den uppäten. */
  serve(fl: Flight, at: THREE.Vector3) { this.state = 'bo'; fl.carry = false; this.t = 1; const m = this.q.b.mesh; m.position.copy(at); m.rotation.set(.12, .9, 1.38, 'YXZ'); m.scale.setScalar(SIZE); }
  /** Uppäten. Riporna går på marken vid boet igen. */
  done() { this.state = 'av'; this.home.air = false; this.home.reach = 160; for (const w of this.birds) { w.b.mesh.scale.setScalar(SIZE); w.wings[0].visible = w.wings[1].visible = false; } }
}
