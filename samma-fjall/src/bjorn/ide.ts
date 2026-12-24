import * as THREE from 'three';
import type { Shared } from '../data';
import { COMMON, FRAG } from '../glsl';
import type { Steg } from '../jamn';
import { Shape, type V3 } from '../props';
import { nets } from '../rav';

/* Idet inuti: en kort gång ner under den gamla myrstacken, en rund kammare och en bädd av kvistar, ris och mossa.
   l pekar ut mot dagen, q åt sidan, y räknas från marken utanför. Mått i meter. */
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const DEEP = -.78, UT = 4.3; export const BADD = [-.42, -.22] as const;
const golv = (l: number) => l < 1.4 ? DEEP : DEEP + (l - 1.4) / (UT - 1.4) * .52;

export class Ide {
  group = new THREE.Group(); private ox: number; private oz: number; /** björnens plats, för skuggan under den */ skugga = { value: new THREE.Vector4(0, 0, 0, 1) }; /** 0 dag, 1 natt */ natt = { value: 0 }; klar = false;
  constructor(private shared: Shared, private x: number, private z: number, private y: number, a: number) { this.ox = Math.cos(a); this.oz = Math.sin(a); this.group.visible = false; }
  /** från idets egna mått till världen */ put(v: THREE.Vector3, l: number, q: number, y = 0) { v.set(this.x + this.ox * l - this.oz * q, this.y + y, this.z + this.oz * l + this.ox * q); return v; }
  /** riktning i världen för en björn som går mot (l, q) */ yaw(l: number, q: number) { return Math.atan2(-(this.ox * l - this.oz * q), -(this.oz * l + this.ox * q)); }
  golv = (x: number, z: number) => { const dx = x - this.x, dz = z - this.z, l = dx * this.ox + dz * this.oz, q = -dx * this.oz + dz * this.ox, n = Math.hypot(l - BADD[0], q - BADD[1]); return this.y + golv(l) + .055 * ss(1.15, .75, n); };
  *bygg(): Steg {
    const { shared, y: Y } = this, W = (l: number, q: number): [number, number] => [this.x + this.ox * l - this.oz * q, this.z + this.oz * l + this.ox * q];
    const luft = (x: number, y: number, z: number) => {
      let d = (Math.hypot(x / 2.3, (y + .10) / 1.10, z / 2.75) - 1) * 1.05; const k = Math.min(1, Math.max(0, (x - 1.2) / 3.4)), e = Math.hypot(Math.min(0, x - 1.2) + Math.max(0, x - 4.6), (y - (-.16 + k * .55)) / 1.02, z) - .66, h = Math.max(0, .3 - Math.abs(d - e)) / .3; d = Math.min(d, e) - h * h * .075;
      return Math.max(d + (Math.sin(x * 4.4 + z * 2) * Math.sin(y * 5.3 + x * 1.7) * Math.sin(z * 3.9 - y * 2.4) * .055 + Math.sin(x * 11 + y * 8) * Math.sin(z * 10) * .016) * ss(golv(x), golv(x) + .25, y), golv(x) - y);
    };
    const c = new Shape();
    yield* nets(luft, [-2.7, -1.0, -3.1], [4.65, 1.3, 3.1], .105, p => { const [x, z] = W(p[0], p[2]), s = Math.sin(p[1] * 11 + p[0] * 3) * .5 + .5; return c.vert(x, Y + p[1], z, mix3(mix3([.120, .076, .048], [.175, .115, .070], s * .7), [.095, .062, .040], ss(golv(p[0]) + .2, golv(p[0]), p[1]))); }, (a, b, d) => c.ix.push(a, d, b));
    const mun = this.put(new THREE.Vector3(), 4.6, 0, .42), golvet = this.put(new THREE.Vector3(), .55, 0, DEEP), U = { ...shared, uM: { value: mun }, uS: { value: golvet }, uD: { value: golvet.clone().sub(mun).normalize() }, uSk: this.skugga, uNatt: this.natt };
    // dagsljuset faller in genom gången, träffar golvet vid bädden och studsar mjukt i rummet
    const LJUS = /* glsl */ `uniform vec3 uM, uD, uS; uniform vec4 uSk; uniform float uNatt; float strale(vec3 p){ vec3 r = p-uM; float t = dot(r,uD); return smoothstep(.72,.22,length(r-uD*t))*step(0.,t); }
      vec3 inne(vec3 p, vec3 n){ vec3 s = uS+vec3(0.,.35,0.)-p, g = uM-p; float d2 = dot(s,s), g2 = dot(g,g); vec2 b = p.xz-uSk.xy; float sk = 1.-.62*uSk.w*exp(-dot(b,b)*2.6)*smoothstep(.45,.0,p.y-uS.y);
        vec3 dag = vec3(2.5,1.62,.95)*strale(p)*max(dot(n,-uD)*.8+.2,0.)+vec3(1.75,1.08,.62)*max(dot(n,normalize(s))*.6+.4,0.)/(1.+1.05*d2)*1.15+vec3(1.25,1.12,1.05)*max(dot(n,normalize(g))*.7+.3,0.)/(1.+.9*g2)*1.2+vec3(.29,.205,.165)*(.75+.25*n.y);
        return dag*mix(vec3(1.),vec3(.62,.66,.90),uNatt)*sk; }`;
    const VERT = COMMON + 'attribute vec3 aC; varying vec3 vC, vN, vW; void main(){ vW = position; vC = aC; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }';
    const jord = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: FRAG + COMMON + LJUS + /* glsl */ `varying vec3 vC, vN, vW; void main(){ vec3 n = normalize(vN); if (dot(n,vW-uCam) > 0.) n = -n; vec3 w = abs(n), q = vW; vec2 uv = w.y > .6 ? q.xz : w.x > w.z ? q.zy : q.xy;
      vec2 a = texture2D(tNoise,uv/3.4).rb, b = texture2D(tNoise,uv/1.05).rb, b2 = texture2D(tNoise,(uv+vec2(.016))/1.05).rb; float d = texture2D(tNoise,uv/.31).b; vec3 c = vC*vec3(.86,.94,1.06)*(.40+.55*a.x+.35*b.y+.35*d); /* barr från stacken och små stenar */ c = mix(c,vec3(.25,.16,.085)*(.6+.8*d),smoothstep(.52,.70,b.x)*.55); c = mix(c,vec3(.20,.185,.17)*(.6+.6*d),smoothstep(.80,.88,a.y+b.x*.12)*.5);
      float sno = smoothstep(1.9,.5,distance(q,uM)+(a.x-.5)*1.2)*smoothstep(.45,.85,n.y); c = mix(c,vec3(.66,.68,.74),sno); n = normalize(n+vec3(b.x-b2.x,b.y-b2.y,b2.x-b.x)*.65); gl_FragColor = vec4(finish(c*inne(q,n)*1.4),1.); }` });
    const ting = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VERT, fragmentShader: FRAG + COMMON + LJUS + 'varying vec3 vC, vN, vW; void main(){ vec3 n = normalize(vN); if (dot(n,vW-uCam) > 0.) n = -n; float t = texture2D(tNoise,vW.xz/.42+vW.y).b*.7+texture2D(tNoise,vW.zx/.11).r*.6; gl_FragColor = vec4(finish(vC*(.45+.95*t)*inne(vW,n)*1.15),1.); }' });
    this.lagg(new THREE.Mesh(yield* c.geos(), jord));
    // bädden: en krans av kvistar, granris, blåbärsris och mossa
    const g = new Shape(), R = rnd(617), A = new THREE.Vector3(), B = new THREE.Vector3(), y0 = Y + DEEP, N = this.put(new THREE.Vector3(), BADD[0], BADD[1]), hojd = (r: number) => .035 + .17 * ss(.55, .95, r) * ss(1.32, 1.02, r);
    g.grid(16, 48, (u, v) => { const a = v * 6.2832, r = u * 1.28 * (1 + .05 * Math.sin(a * 5)); return g.vert(N.x + Math.cos(a) * r, y0 + hojd(r) * .85 * ss(1.28, 1.15, r), N.z + Math.sin(a) * r, mix3([.085, .095, .028], [.125, .085, .040], R())); });
    for (let i = 0; i < 420; i++) { const a = R() * 6.2832, r = mix(.15, 1.22, Math.sqrt(R())), s = mix(.025, .070, R()); g.ball([N.x + Math.cos(a) * r, y0 + hojd(r), N.z + Math.sin(a) * r], [s * 1.3, s * .45, s], n => { const l = .78 + .32 * n.y, k = R(); return [(.070 + k * .075) * l, (.082 + k * .070) * l, (.026 + k * .015) * l]; }, 7, 5, R()); if (i % 40 === 0) yield; }
    for (let i = 0; i < 1500; i++) { if (i % 120 === 0) yield; const a = R() * 6.2832, r = mix(.12, 1.30, Math.pow(R(), .55)), w = a + Math.PI / 2 + (R() - .5) * 1.7, l = mix(.10, .30, R()), h = hojd(r) + R() * .05; A.set(N.x + Math.cos(a) * r - Math.cos(w) * l, y0 + h, N.z + Math.sin(a) * r - Math.sin(w) * l); B.set(N.x + Math.cos(a) * r + Math.cos(w) * l, y0 + h + (R() - .3) * .08, N.z + Math.sin(a) * r + Math.sin(w) * l); const e = R();
      if (e < .45) g.stick(A, B, .004 + R() * .006, mix3([.24, .155, .095], [.33, .24, .16], R())); else if (e < .80) { /* granris */ const u = B.clone().sub(A), k = new THREE.Vector3(-u.z, 0, u.x).normalize(); g.stick(A, B, .004, [.17, .10, .055]); for (let j = 1; j < 9; j++) for (const s of [-1, 1]) { const p = A.clone().addScaledVector(u, j / 9), f = p.clone().addScaledVector(k, s * .045 * (1.1 - j / 11)).addScaledVector(u, .06); f.y += .008; const b = g.vert(p.x, p.y, p.z, [.045, .075, .026]); g.vert(p.x + u.x * .05, p.y, p.z + u.z * .05, [.045, .075, .026]); g.vert(f.x, f.y, f.z, [.085, .135, .045]); g.ix.push(b, b + 1, b + 2); } }
      else { /* blåbärsris med höstlöv */ g.stick(A, B, .003, [.14, .13, .04]); for (let j = 0; j < 6; j++) { const p = A.clone().lerp(B, R()), s = .018 + R() * .014, t = R() * 6.28, k: V3 = R() < .5 ? [.36, .07, .02] : R() < .5 ? [.40, .19, .03] : [.13, .15, .035], b = g.vert(p.x, p.y + .01, p.z, k); g.vert(p.x + Math.cos(t) * s, p.y + .022, p.z + Math.sin(t) * s, k); g.vert(p.x + Math.cos(t + .7) * s * 1.7, p.y + .018, p.z + Math.sin(t + .7) * s * 1.7, k); g.vert(p.x + Math.cos(t + 1.4) * s, p.y + .022, p.z + Math.sin(t + 1.4) * s, k); g.ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } } }
    // rötter som letar sig ner genom taket
    for (let i = 0; i < 62; i++) { if (i % 6 === 0) yield; const a = R() * 6.2832, r = Math.sqrt(R()) * 2.0, l = Math.cos(a) * r, q = Math.sin(a) * r; let y = .2; while (y < 1.2 && luft(l, y, q) < 0) y += .03; let rad = mix(.006, .020, R() * R()); const [x, z] = W(l, q), n = 3 + Math.floor(R() * 4); A.set(x, Y + y + .05, z); for (let j = 0; j < n; j++) { B.copy(A); B.y -= mix(.04, .10, R()); B.x += (R() - .5) * .11; B.z += (R() - .5) * .11; g.stick(A, B, rad, mix3([.22, .15, .10], [.33, .245, .165], R())); A.copy(B); rad *= .70; } }
    // stenar längs väggen
    for (let i = 0; i < 46; i++) { const a = R() * 6.2832, r = mix(.86, .97, R()), l = Math.cos(a) * r * 1.75, q = Math.sin(a) * r * 2.1; if (l > 1.0 && Math.abs(q) < .8) continue; const [x, z] = W(l, q), s = mix(.03, .12, R() * R()); g.ball([x, y0 + s * .25, z], [s * 1.25, s * .75, s], n => { const k = .7 + .3 * n.y; return [.20 * k, .185 * k, .17 * k]; }, 9, 7, R()); }
    this.lagg(new THREE.Mesh(yield* g.geos(), ting)); yield;
    // vinterdagen utanför, med snö som faller
    const dag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FRAG + COMMON + /* glsl */ `varying vec2 vU; uniform float uNatt; void main(){ vec3 c = mix(vec3(1.05,1.0,1.08),vec3(1.05,.78,.66),smoothstep(.30,.52,vU.y)); c = mix(c,vec3(.55,.62,.98),smoothstep(.50,.80,vU.y)); float f = 0.; for (int i = 0; i < 3; i++) { float k = 9.+float(i)*6.; vec2 p = vU*k; p.x += sin(uTime*.5+float(i)*2.)*.4; p.y += uTime*(1.5+float(i)*.5); vec2 g = floor(p); float r = fract(sin(dot(g,vec2(12.98,78.23)))*43758.5); f = max(f,smoothstep(.17,.06,length(fract(p)-vec2(.3+.4*r,.3+.4*fract(r*7.))))*step(.35,r)); } c = mix(c,vec3(2.2),f*.9); gl_FragColor = vec4(finish(c*.85*mix(vec3(1.),vec3(.16,.22,.46),uNatt)),1.); }` })); dag.position.copy(this.put(A, 4.62, 0, .45)); dag.rotation.y = Math.atan2(this.ox, this.oz); this.lagg(dag);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(.36, .62, 4.2, 28, 1, true), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vY = uv.y; vec4 p = modelViewMatrix*vec4(position,1.); vV = -p.xyz; vN = normalMatrix*normal; gl_Position = projectionMatrix*p; }', fragmentShader: 'precision highp float; uniform float uNatt; varying vec3 vN, vV; varying float vY; void main(){ float f = abs(dot(normalize(vN),normalize(vV))); gl_FragColor = vec4(mix(vec3(1.,.78,.52),vec3(.3,.4,.8)*.5,uNatt)*pow(f,2.2)*.085*smoothstep(0.,.4,vY),1.); }' })); cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), U.uD.value); cyl.position.copy(mun).addScaledVector(U.uD.value, 2.1); cyl.renderOrder = 6; this.lagg(cyl); this.klar = true;
  }
  private lagg(m: THREE.Object3D) { m.frustumCulled = false; this.group.add(m); }
}
