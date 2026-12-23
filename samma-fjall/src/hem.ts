import * as THREE from 'three';
import type { Steg } from './jamn';
import { COMMON, FRAG, DEN_AT } from './glsl';
import { Shape, type V3 } from './props';
import { nets } from './rav';
import type { Den } from './lya';
import type { Shared } from './data';

/* Hemmet under marken: en gång ner, en rund kammare, gångar vidare in i mörkret och ett mjukt bo av gräs.
   l pekar ut mot dagen, q åt sidan, y räknas från golvet i öppningen. Mått i meter. */
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const DEEP = -.66, NESTL = -.42, NESTQ = -.42, EXIT = 2.45;

export class Hem {
  group = new THREE.Group(); nest = new THREE.Vector3(); exit = new THREE.Vector3(); mid = new THREE.Vector3(); y!: number; private o!: THREE.Vector2; private t!: THREE.Vector2; private dust!: THREE.Points;
  constructor(private shared: Shared, private den: Den) {}
  *bygg(): Steg {
    const { shared, den } = this;
    const o = this.o = den.out, t = this.t = new THREE.Vector2(-o.y, o.x); this.y = den.floor(den.mouth.x, den.mouth.z); void t;
    this.put(this.nest, NESTL, NESTQ); this.put(this.exit, EXIT, 0); this.put(this.mid, .05, 0);
    const cap = (x: number, y: number, z: number, a: V3, b: V3, r: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k, z - a[2] - dz * k) - r; };
    const air = (x: number, y: number, z: number) => {
      let d = (Math.hypot(x / 1.22, (y + .30) / .60, z / 1.36) - 1) * .62; d = Math.max(d, DEEP - y);
      for (const e of [cap(x, y, z, [1, -.40, 0], [2.9, .20, 0], .245), cap(x, y, z, [-.75, -.42, .85], [-1.7, -.30, 1.7], .17), cap(x, y, z, [-.8, -.36, -.8], [-1.5, .05, -1.7], .16)]) { const k = .10, h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - h * h * k * .25; }
      return d + (Math.sin(x * 9 + z * 4) * Math.sin(y * 11 + x * 3) * Math.sin(z * 8 - y * 5) * .022 + Math.sin(x * 23 + y * 17) * Math.sin(z * 21) * .007) * ss(DEEP, DEEP + .15, y);
    };
    const c = new Shape(), W = (l: number, q: number): [number, number] => [DEN_AT[0] + o.x * l + t.x * q, DEN_AT[1] + o.y * l + t.y * q];
    yield* nets(air, [-2.05, -.80, -2.05], [2.75, .50, 2.05], .055, p => { const [x, z] = W(p[0], p[2]), s = Math.sin(p[1] * 21 + p[0] * 5) * .5 + .5; return c.vert(x, this.y + p[1], z, mix3(mix3([.125, .080, .052], [.165, .112, .072], s * .7), [.10, .066, .043], ss(DEEP + .10, DEEP, p[1]))); }, (a, b, d) => c.ix.push(a, d, b));
    const U = { ...shared, uM: { value: new THREE.Vector4(...[W(2.75, 0)[0], this.y + .26, W(2.75, 0)[1], 0]) }, uD: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3() }, uQ: { value: new THREE.Vector3(o.x, 0, o.y) } };
    const spot = W(.35, .02); U.uS.value.set(spot[0], this.y + DEEP, spot[1]); U.uD.value.copy(U.uS.value).sub(new THREE.Vector3(U.uM.value.x, U.uM.value.y, U.uM.value.z)).normalize();
    // solen faller in genom gången, träffar golvet och studsar varmt i hela rummet
    const LIGHT = /* glsl */ `uniform vec4 uM; uniform vec3 uD, uS; float beam(vec3 p){ vec3 r = p-uM.xyz; float t = dot(r,uD); return smoothstep(.30,.10,length(r-uD*t))*step(0.,t); }
      vec3 inne(vec3 p, vec3 n){ vec3 s = uS+vec3(0.,.12,0.)-p; float d2 = dot(s,s); vec3 g = uM.xyz-p; float g2 = dot(g,g); return SUNC*beam(p)*max(dot(n,-uD)*.8+.2,0.)*.95+vec3(1.75,1.0,.52)*max(dot(n,normalize(s))*.6+.4,0.)/(1.+3.4*d2)*1.15+vec3(1.5,1.05,.75)*max(dot(n,normalize(g))*.7+.3,0.)/(1.+5.*g2)+vec3(.34,.215,.145)*(.75+.25*n.y); }`;
    const VERT = COMMON + 'attribute vec3 aC; varying vec3 vC, vN, vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vC = aC; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }';
    const walls = new THREE.ShaderMaterial({ side: THREE.FrontSide, uniforms: U, vertexShader: VERT, fragmentShader: FRAG + COMMON + LIGHT + /* glsl */ `varying vec3 vC, vN, vW; void main(){ vec3 n = normalize(vN), w = abs(n), q = vW; vec2 uv = w.y > .6 ? q.xz : w.x > w.z ? q.zy : q.xy;
      vec2 a = texture2D(tNoise,uv/2.6).rb, b = texture2D(tNoise,uv/.83).rb, b2 = texture2D(tNoise,(uv+vec2(.012))/.83).rb; vec3 c = vC*(.72+.40*a.x+.28*b.y); float st = smoothstep(.80,.90,a.y+b.x*.12); c = mix(c, vec3(.205,.19,.18)*(.6+.7*b.x), st*.35); float rt = smoothstep(.035,.0,abs(texture2D(tNoise,uv*vec2(1.,.35)/1.3+.4).g-.52)); c = mix(c, vec3(.21,.15,.10), rt*.25);
      n = normalize(n+vec3(b.x-b2.x,(b.y-b2.y),b2.x-b.x)*.55); gl_FragColor = vec4(finish(c*inne(q,n)*1.45),1.); }` });
    const things = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: FRAG + COMMON + LIGHT + 'varying vec3 vC, vN, vW; void main(){ vec3 v = normalize(vW-uCam), n = normalize(vN); if (dot(n,v) > 0.) n = -n; gl_FragColor = vec4(finish(vC*inne(vW,n)*1.2),1.); }' });
    this.add(new THREE.Mesh(yield* c.geos(), walls));
    // boet: torrt gräs, mossa och mammas vita vinterpäls
    const g = new Shape(), R = rnd(733), A = new THREE.Vector3(), B = new THREE.Vector3(), N = this.nest, y0 = this.y + DEEP;
    g.grid(10, 30, (u, v) => { const a = v * 6.2832, r = u * .56; return g.vert(N.x + Math.cos(a) * r, y0 + .012 + .085 * Math.pow(ss(.35, .85, u), 1) * ss(1.05, .85, u), N.z + Math.sin(a) * r, mix3([.17, .125, .058], [.10, .072, .036], R())); });
    for (let i = 0; i < 2100; i++) { if (i % 150 === 0) yield; const k = R(), a = R() * 6.2832, r = mix(.02, .60, Math.pow(k, .6)), w = a + Math.PI / 2 + (R() - .5) * 1.5, l = mix(.05, .14, R()), h = .015 + .10 * ss(.18, .46, r) * ss(.64, .50, r); A.set(N.x + Math.cos(a) * r - Math.cos(w) * l, y0 + h + R() * .015, N.z + Math.sin(a) * r - Math.sin(w) * l); B.set(N.x + Math.cos(a) * r + Math.cos(w) * l, y0 + h + R() * .045, N.z + Math.sin(a) * r + Math.sin(w) * l); const e = R(); g.stick(A, B, .0022 + R() * .0012, e < .72 ? mix3([.46, .35, .17], [.27, .21, .10], R()) : e < .84 ? [.12, .15, .05] : [.62, .60, .56]); }
    yield;
    // rötter som hänger från taket
    for (let i = 0; i < 46; i++) { yield; const a = R() * 6.2832, r = Math.sqrt(R()) * 1.0; let l = Math.cos(a) * r, q = Math.sin(a) * r, y = .28; while (y > -.5 && air(l, y, q) > -.005) y -= .02; const n = 3 + Math.floor(R() * 4); let rad = mix(.003, .008, R()); const [x, z] = W(l, q); A.set(x, this.y + y + .03, z); for (let j = 0; j < n; j++) { B.copy(A); B.y -= mix(.02, .055, R()); B.x += (R() - .5) * .05; B.z += (R() - .5) * .05; g.stick(A, B, rad, mix3([.23, .155, .10], [.33, .24, .16], R())); A.copy(B); rad *= .68; } void l; void q; }
    yield;
    // småsten, ripfjädrar och ett gammalt renhorn att tugga på
    for (let i = 0; i < 34; i++) { const a = R() * 6.2832, r = mix(.75, 1.05, R()), [x, z] = W(Math.cos(a) * r, Math.sin(a) * r * 1.12), s = mix(.012, .045, R() * R()); g.ball([x, y0 + s * .3, z], [s * 1.2, s * .7, s], n => { const l = .7 + .3 * n.y; return [.21 * l, .19 * l, .18 * l]; }, 8, 6, R()); }
    for (let i = 0; i < 4; i++) { const [x, z] = W(mix(-.2, .7, R()), mix(.35, .95, R())), a = R() * 6; g.grid(6, 4, (u, v) => { const w = (v - .5) * .030 * Math.sin(Math.PI * Math.min(1, u * .92 + .06)), l = u * .10; return g.vert(x + Math.cos(a) * l - Math.sin(a) * w, y0 + .008 + .016 * u * u - Math.abs(v - .5) * .006, z + Math.sin(a) * l + Math.cos(a) * w, Math.abs(v - .5) < .1 ? [.45, .38, .28] : [.72, .69, .64]); }); }
    { const [x, z] = W(.28, .95), pt = (k: number) => new THREE.Vector3(x + o.x * k * -.42, y0 + .022 + Math.sin(k * 2.6) * .07, z + o.y * k * -.42).add(new THREE.Vector3(t.x, 0, t.y).multiplyScalar(Math.sin(k * 3) * .08)); const bone: V3 = [.40, .33, .25]; for (let k = 0; k < 9; k++) g.stick(pt(k / 9), pt((k + 1.25) / 9), .015 * (1 - k * .07), bone); for (const [k, s] of [[.3, 1], [.58, 1], [.78, -1]]) { const p = pt(k), e = p.clone().add(new THREE.Vector3(t.x * .07 * s, .075, t.y * .07 * s)); g.stick(p, e, .010, bone); } }
    this.add(new THREE.Mesh(yield* g.geos(), things));
    yield;
    // dagen utanför, och strålen med damm i
    const far = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared, vertexShader: 'varying vec2 vU; void main(){ vU = uv-.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FRAG + COMMON + 'varying vec2 vU; void main(){ gl_FragColor = vec4(finish(mix(vec3(2.6,1.75,.95),vec3(1.3,1.0,.85),smoothstep(-.3,.35,vU.y))),1.); }' })); this.add(far); far.position.set(U.uM.value.x, U.uM.value.y - .05, U.uM.value.z); far.rotation.y = Math.atan2(o.x, o.y);
    const sh = new THREE.CylinderGeometry(.21, .33, 2.75, 28, 1, true), ray = new THREE.Mesh(sh, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared, vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vY = uv.y; vec4 p = modelViewMatrix*vec4(position,1.); vV = -p.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*p; }', fragmentShader: 'precision highp float; varying vec3 vN, vV; varying float vY; void main(){ float f = abs(dot(normalize(vN),normalize(vV))); gl_FragColor = vec4(vec3(1.,.66,.34)*pow(f,2.2)*.135*smoothstep(0.,.35,vY),1.); }' })); this.add(ray); ray.renderOrder = 6;
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), U.uD.value); ray.position.set(U.uM.value.x, U.uM.value.y, U.uM.value.z).addScaledVector(U.uD.value, 1.4);
    const n = 150, dp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = R() * 2.7, a = R() * 6.28, r = Math.sqrt(R()) * .26; dp.set([U.uM.value.x + U.uD.value.x * k + t.x * Math.cos(a) * r, U.uM.value.y + U.uD.value.y * k + Math.sin(a) * r, U.uM.value.z + U.uD.value.z * k + t.y * Math.cos(a) * r], i * 3); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); this.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: { ...shared, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + 'uniform float uPx; varying float vA; void main(){ vec3 p = position+vec3(sin(uTime*.31+position.z*40.),sin(uTime*.23+position.x*50.),cos(uTime*.27+position.y*60.))*.05; vA = .45+.45*sin(uTime*1.3+position.x*90.); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*.006/distance(p,uCam),1.5,9.); }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(1.,.76,.45)*smoothstep(.5,.1,length(gl_PointCoord-.5))*vA*.8,1.); }' })); this.add(this.dust); this.dust.renderOrder = 7; this.group.visible = false;
  }
  private add(m: THREE.Object3D) { m.frustumCulled = false; this.group.add(m); }
  /** från lyans egna mått till världen */ put(v: THREE.Vector3, l: number, q: number) { v.set(DEN_AT[0] + this.o.x * l + this.t.x * q, 0, DEN_AT[1] + this.o.y * l + this.t.y * q); v.y = this.floor(v.x, v.z); return v; }
  at(x: number, z: number): [number, number] { const dx = x - DEN_AT[0], dz = z - DEN_AT[1]; return [dx * this.o.x + dz * this.o.y, dx * this.t.x + dz * this.t.y]; }
  floor = (x: number, z: number) => { const [l, q] = this.at(x, z), n = Math.hypot(l - NESTL, q - NESTQ); return this.y + (l < 1 ? DEEP : DEEP + (l - 1) / 1.9 * .60) + .022 * ss(.62, .40, n) + .018 * ss(.30, .45, n) * ss(.62, .5, n); };
  /** Håller djuren innanför väggarna. */
  keep(p: THREE.Vector3, m = 0) {
    let [l, q] = this.at(p.x, p.z); if (l > .88) { const w = mix(.55, .05, ss(.88, 1.12, l)); q = Math.max(-w, Math.min(w, q)); } else { const a = .98 - m, b = 1.10 - m, k = Math.hypot(l / a, q / b); if (k > 1 && !(l > .6 && Math.abs(q) < .5)) { l /= k; q /= k; } }
    this.put(p, l, q);
  }
  /** hur mycket sol som når hit */
  sun(x: number, z: number) { const [l, q] = this.at(x, z); return .22 + .68 * ss(.42, .10, Math.abs(q)) * ss(-.15, .3, l); }
  update(px: number) { ((this.dust.material as THREE.ShaderMaterial).uniforms.uPx).value = px; }
}
