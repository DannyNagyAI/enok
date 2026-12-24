import * as THREE from 'three';
import { direkt, type Steg } from './jamn';
import { COMMON, FRAG, NEST_AT } from './glsl';
import type { Land, Shared } from './data';
import { form } from './lammel';
import { BONES, furMat } from './rav';
import { ripform } from './ripa';

/* Boet på klippan, minnet av våren, och maten som springer nedanför. Mått i meter. */
export type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Ytornas riktning, uträknad lite i taget. */
export function *normaler(p: Float32Array, ix: number[]): Steg<Float32Array<ArrayBuffer>> {
  const n = new Float32Array(p.length); yield;
  for (let i = 0; i < ix.length; i += 3) {
    if (i % 24000 === 0) yield; const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[c] - p[b], uy = p[c + 1] - p[b + 1], uz = p[c + 2] - p[b + 2], vx = p[a] - p[b], vy = p[a + 1] - p[b + 1], vz = p[a + 2] - p[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  yield; for (let i = 0; i < n.length; i += 3) { if (i % 60000 === 0) yield; const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

export class Shape {
  p: number[] = []; c: number[] = []; ix: number[] = [];
  vert(x: number, y: number, z: number, c: V3) { this.p.push(x, y, z); this.c.push(...c); return this.p.length / 3 - 1; }
  grid(nu: number, nv: number, f: (u: number, v: number) => number) {
    const id: number[][] = []; for (let i = 0; i <= nu; i++) { id.push([]); for (let j = 0; j <= nv; j++) id[i].push(f(i / nu, j / nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]]; this.ix.push(a, b, c, a, c, d); }
  }
  /** Samma nät, en rad i taget. */
  *grids(nu: number, nv: number, f: (u: number, v: number) => number): Steg {
    const id: number[][] = []; for (let i = 0; i <= nu; i++, yield) { id.push([]); for (let j = 0; j <= nv; j++) id[i].push(f(i / nu, j / nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]]; this.ix.push(a, b, c, a, c, d); }
  }
  /** Klot som kan dras ut, vridas i höjdled och färgas efter läge på ytan. */
  ball(o: V3, r: V3, col: (n: THREE.Vector3) => V3, nu = 12, nv = 10, tilt = 0) {
    const n = new THREE.Vector3(), ct = Math.cos(tilt), st = Math.sin(tilt);
    this.grid(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; n.set(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); const y = n.y * r[1], z = n.z * r[2]; return this.vert(o[0] + n.x * r[0], o[1] + y * ct - z * st, o[2] + y * st + z * ct, col(n)); });
  }
  stick(a: THREE.Vector3, b: THREE.Vector3, r: number, c: V3) {
    const d = b.clone().sub(a).normalize(), e = new THREE.Vector3(.3, 1, .2).cross(d).normalize(), f = d.clone().cross(e), m = a.clone().lerp(b, .5).addScaledVector(e, r * 1.8);
    this.grid(2, 3, (u, v) => { const q = (u < .3 ? a : u > .7 ? b : m).clone(), an = v * Math.PI * 2, k = r * (1 - .55 * u); q.addScaledVector(e, Math.cos(an) * k).addScaledVector(f, Math.sin(an) * k); return this.vert(q.x, q.y, q.z, mix3(c, [c[0] * .6, c[1] * .6, c[2] * .6], v % 1)); });
  }
  /** Samma som geo, men ytornas riktning räknas ut lite i taget. */
  *geos(): Steg<THREE.BufferGeometry> {
    const p = new Float32Array(this.p), n = yield* normaler(p, this.ix), ix = this.ix;
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); yield; g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 3)); yield; g.setIndex(ix); return g;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.ix); g.computeVertexNormals(); return g; }
}

export function lit(shared: Shared, o: { flat?: boolean; fur?: number; fjader?: boolean } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...shared, uGlow: { value: 0 } },
    vertexShader: COMMON + /* glsl */ `attribute vec3 aC; varying vec3 vC, vN, vW, vO; varying float vL;
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vO = position; vC = aC; vN = normalize(mat3(modelMatrix)*normal);
        vL = smoothstep(.02,.13,textureLod(tSun,vW.xz/NEAR+.5,0.).r)*cloudShadow(vW.xz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vC, vN, vW, vO; varying float vL; uniform float uGlow;
      void main(){ vec3 v = normalize(vW-uCam), n = ${o.flat ? 'normalize(mix(normalize(cross(dFdx(vO),dFdy(vO))),normalize(vN),.25))' : 'normalize(vN)'}; if (dot(n,v) > 0.) n = -n;
        vec3 a = vC;
        ${o.flat ? `float r1 = texture2D(tNoise,vec2(vO.x+vO.z,vO.y*2.3)*.045).b, r2 = texture2D(tNoise,vO.xz*.21+vO.y*.17).r, r3 = texture2D(tNoise,vO.zy*.63+vO.x*.4).b;
          a *= .55+.55*r1+.5*r2*r3*1.6; float li = smoothstep(.60,.72,texture2D(tNoise,vO.xz*.12+vO.y*.05).g)*smoothstep(.2,.8,n.y);
          a = mix(a, vec3(.30,.27,.13), li*.6); n = normalize(n+vec3(r2-.5,(r3-.5),r1-.5)*.55);` : ''}
        ${o.fur ? `float f = texture2D(tNoise,vO.xz*vec2(${o.fur.toFixed(1)},${(o.fur * .35).toFixed(1)})+vO.y*3.1).b; a *= .55+.9*f; n = normalize(n+(f-.5)*.5);` : ''}
        ${o.fjader ? `float ljus = smoothstep(.30,.50,a.g), sv = smoothstep(.030,.055,a.g), nz = texture2D(tNoise,vO.zy*3.1+vO.x).b, rad = (vO.z-vO.y*.75)*66.+nz*.9, kol = atan(vO.x,abs(vO.y-.07)+.02)*6.5+.5*mod(floor(rad),2.), fk = fract(kol)-.5, e = fract(rad+fk*fk*2.2);
          float band = smoothstep(.10,.28,e)*smoothstep(.62,.46,e), kant = smoothstep(.74,.90,e); a = mix(a, mix(a*mix(1.,.30,band*(.5+.6*nz)), a*1.5+vec3(.10,.075,.045), kant*.62), (1.-ljus)*sv); a *= 1.-ljus*(.10*band+.05*nz); n = normalize(n+vec3(0.,(e-.5)*.28,(.5-e)*.20));` : ''}
        float nl = dot(n,uSun), d = max(nl*.8+.2,0.); d *= d*.4+.6; float sd = max(dot(v,uSun),0.), rim = pow(1.-max(dot(-v,n),0.),3.);
        vec3 c = a*(SUNC*1.05*d*vL+skyAmb(.5+.5*n.y)*1.15)+a*vec3(.26,.15,.08)*max(-n.y,0.)*vL;
        ${o.flat ? '' : 'c += SUNC*vL*rim*(.05+.35*sd)*(.2+a);'}
        c = mix(c, c*1.12+vec3(.10,.055,.02)*a*4., uGlow);
        gl_FragColor = vec4(finish(haze(c,vW)),1.); }`,
  });
}

/** Lämmelns storlek: modellen är byggd ungefär tre gånger för stor. */
const LEM = .315;
let lem: THREE.BufferGeometry | null = null;
/** Fjällämmeln på håll: samma djur som man spelar, med färre punkter. */
export function* lemming(): Steg<THREE.BufferGeometry> {
  if (lem) return lem; const f = yield* form(2.1), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aC']) g.setAttribute(k, f.skin.attributes[k].clone()); g.setIndex(f.skin.index); g.scale(LEM, LEM, LEM);
  // en liten glimt i varje öga
  const o = new Shape(); for (const s of [-1, 1]) o.ball([s * .0163, .0382, -.0502], [.0010, .0011, .0011], () => [1.6, 1.5, 1.4], 6, 5); const h = o.geo(), n = g.attributes.position.count, A = (k: string) => g.setAttribute(k, new THREE.Float32BufferAttribute([...g.attributes[k].array, ...h.attributes[k].array], 3)); for (const k of ['position', 'normal', 'aC']) A(k); g.setIndex([...g.index!.array, ...[...h.index!.array].map(i => i + n)]); return lem = g;
}
/** Pälsen som läggs utanpå på nära håll. */
export const ludd = (shared: Shared) => furMat({ ...shared, uB: { value: Array.from({ length: BONES }, () => new THREE.Matrix4()) }, uLit: { value: 1 }, uN: { value: 9 }, uBlink: { value: 0 }, uCoat: { value: new THREE.Vector4() }, uSnow: { value: 0 }, uFq: { value: .5 }, uFar: { value: .4 }, uInne: { value: 0 }, uLong: { value: 1 }, uDw: { value: LEM } });
export function pals(m: THREE.Material) {
  const f = direkt(form(2.1)).fur, g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(f.attributes)) g.setAttribute(k, a as THREE.BufferAttribute); g.setIndex(f.index); g.instanceCount = 9;
  const p = new THREE.Mesh(g, m); p.scale.setScalar(LEM); p.frustumCulled = false; p.renderOrder = 2; return p;
}

/** Mjuk skugga som ligger på marken och pekar bort från solen. */
export function shadow(shared: Shared, land: Land, dark = .62) {
  const N = 8, g = new THREE.BufferGeometry(), p = new Float32Array((N + 1) * 3 * 3), uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= N; i++) for (const s of [-1, 0, 1]) uv.push(s, i / N);
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  const at = new THREE.BufferAttribute(p, 3); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...shared, uA: { value: dark } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: COMMON + 'varying vec2 vU; varying float vL; void main(){ vU = uv; vL = smoothstep(.02,.13,textureLod(tSun,position.xz/NEAR+.5,0.).r)*cloudShadow(position.xz); gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: 'precision highp float; varying vec2 vU; varying float vL; uniform float uA; void main(){ float w = mix(.95,.6,vU.y); float a = smoothstep(w,w*.25,abs(vU.x))*smoothstep(0.,.08,vU.y)*smoothstep(1.,.2,vU.y); gl_FragColor = vec4(.07,.055,.10,a*uA*(.25+.75*vL)); }',
  })); m.frustumCulled = false; m.renderOrder = 3; m.matrixAutoUpdate = false;
  const sun = shared.uSun.value as THREE.Vector3, l = Math.hypot(sun.x, sun.z), dx = -sun.x / l, dz = -sun.z / l;
  const set = (x: number, z: number, w: number, len: number, base?: (x: number, z: number) => number, lift = .015) => {
    const h = base ?? ((a: number, b: number) => land.ground(a, b));
    for (let i = 0; i <= N; i++) for (let j = 0; j < 3; j++) { const t = i / N * len - w * .7, s = (j - 1) * w, X = x + dx * t - dz * s, Z = z + dz * t + dx * s; at.setXYZ(i * 3 + j, X, h(X, Z) + lift, Z); }
    at.needsUpdate = true;
  };
  return { mesh: m, set };
}

export const NEST = { x: NEST_AT[0], z: NEST_AT[1], tall: 11, y: 0 };
/** Åt vilket håll klippan växer ihop med sluttningen. */
const UP = -2.5;
/** Klippans form: platå, branter och hyllor. Samma funktion ritar klippan och bär fötterna. */
function cragY(dx: number, dz: number) {
  const a = Math.atan2(dz, dx), rr = Math.hypot(dx, dz), up = Math.pow(Math.max(0, Math.cos(a - UP)), 1.5), far = Math.max(0, rr - 2.7), r = (Math.min(rr, 2.7) + far / (1 + 2.6 * up + .5 * Math.max(0, Math.sin(a * 2 + .6)))) / (1 + .14 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 7 + 2) + .05 * Math.sin(a * 13));
  const st = (r0: number, r1: number, d: number) => ss(r0, r1, r) * d, w = .5 * Math.sin(a * 5 + 3);
  return .05 * Math.sin(dx * 2.1) * Math.cos(dz * 1.7) - st(2.75, 3.25, 3.6 + w) - st(3.7 + w * .3, 4.3 + w * .3, 4.2 - w) - st(5.0, 5.7 + w * .5, 4.6) - st(6.4, 9.5, 9);
}
const LEAN: [number, number] = [.95, .55]; // boets plats på platån

export type Beast = { mesh: THREE.Mesh; sh: ReturnType<typeof shadow>; x: number; z: number; yaw: number; to: [number, number]; run: number; wait: number; hide: number; ph: number; v: number };

export class Home {
  group = new THREE.Group(); nest = new THREE.Vector3(); perch = new THREE.Vector3(); food = new THREE.Vector3();
  /** Jakten styr riporna själv när de är i luften. */ air = false; /** hur långt bort djuren syns */ reach = 160;
  /** 0 höst, 1 äggen i mars, 2 ungarna i maj */ memory = 0;
  /** riporna och deras vingar */ gm!: THREE.Material;
  lemmings: Beast[] = []; grouse: Beast[] = [];
  private eggs!: THREE.Mesh; private chicks: THREE.Mesh[] = []; private e = 0; private c = 0; private r = rnd(4711); private at = new THREE.Vector2(); private sunDir = new THREE.Vector3();

  constructor(private shared: Shared, private land: Land) {}
  /** Klippan, boet och djuren, bit för bit. */
  *bygg(): Steg {
    const { shared, land } = this;
    const top = NEST.y = land.ground(NEST.x, NEST.z) + NEST.tall;
    const before = land.extra; land.extra = (x, z, h) => { const dx = x - NEST.x, dz = z - NEST.z; return dx * dx + dz * dz < 900 ? Math.max(h, top + cragY(dx, dz)) : before ? before(x, z, h) : h; };
    this.nest.set(NEST.x + LEAN[0], top, NEST.z + LEAN[1]); this.perch.set(NEST.x - .75, top, NEST.z - .45);
    const R = this.r, rock = lit(shared, { flat: true });
    // klippan
    // plattan överst, sedan lager på lager av spruckna block
    const cr = new Shape(), STEP = .36, wob = (a: number) => 1 + .14 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 7 + 2) + .05 * Math.sin(a * 13);
    const cell = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) - .5; };
    const stone = (a: number, y: number, k: number) => mix3(mix3([.225, .20, .19], [.15, .14, .155], .5 + .5 * Math.sin(y * 4.3 + a * 1.3)), [.30, .25, .205], k);
    yield* cr.grids(6, 120, (u, v) => { const a = (v % 1) * Math.PI * 2, q = u * 2.7 * wob(a), x = Math.cos(a) * q, z = Math.sin(a) * q; return cr.vert(x, cragY(x, z), z, stone(a, 0, .3)); });
    yield* cr.grids(54, 120, (u, v) => {
      const k = Math.round(u * 54), a = (v % 1) * Math.PI * 2, y = -k * STEP, w = wob(a); let q = 2.7; while (q < 27 && cragY(Math.cos(a) * q * w, Math.sin(a) * q * w) > y - .06) q += .03;
      const ly = Math.floor((k - 1) / 4), n = 8 + ((ly * 5) % 4), p = a / 6.2832 * n + cell(ly, 3) * 2, i = ((Math.floor(p) % n) + n) % n, f = p - Math.floor(p), crack = 1 - ss(0, .06, f) * ss(1, .94, f), joint = (k - 1) % 4 === 0 ? 1 : 0;
      const o = k < 1 ? 0 : cell(i, ly * 7 + 1) * .85 - crack * .13 - joint * .20 + Math.sin(a * 17 + k * .9) * .045 + Math.sin(a * 41 - k * 1.7) * .025; return cr.vert(Math.cos(a) * (q * w + o), k < 1 ? cragY(Math.cos(a) * 2.7 * w, Math.sin(a) * 2.7 * w) : y, Math.sin(a) * (q * w + o), stone(a, y, (cell(i, ly) + .5) * (1 - crack * .8))); });
    // nedrasade block runt foten
    for (let b = 0; b < 26; b++) { yield;
      const a = R() * 6.283, d = mix(7, 17, Math.pow(R(), 1.4)) * (1 + .5 * Math.max(0, Math.cos(a - UP))), sz = mix(.35, 1.7, Math.pow(R(), 2.2)), x = Math.cos(a) * d, z = Math.sin(a) * d, y = land.ground(NEST.x + x, NEST.z + z) - top, k = R() * 6, g = new THREE.Vector3(), c = stone(a, y, R());
      cr.grid(9, 7, (u, v) => { const e = (u % 1) * 6.283, f = v * Math.PI; g.set(Math.sin(f) * Math.cos(e), Math.cos(f), Math.sin(f) * Math.sin(e)); let m = 9; for (let q = 0; q < 9; q++) { const n = new THREE.Vector3(cell(q, b), cell(q, b + 50) * .9 + (q === 0 ? 1 : 0), cell(q, b + 90)).normalize(), t = g.dot(n); if (t > .05) m = Math.min(m, mix(.62, .9, cell(b, q) + .5) / t); } m = Math.min(m, 1.25) * sz; return cr.vert(x + g.x * m * Math.cos(k) - g.z * m * Math.sin(k), y + g.y * m * .75 + sz * .15, z + g.x * m * Math.sin(k) + g.z * m * Math.cos(k), c); });
    }
    yield; this.add(new THREE.Mesh(yield* cr.geos(), rock), NEST.x, top, NEST.z); yield;
    const cs = shadow(shared, land, .55); cs.set(NEST.x - .3, NEST.z, 5.2, 68, (x, z) => land.height(x, z), .35); this.group.add(cs.mesh);
    // boet: grenar lagda runt, runt, med mjukt gräs i mitten
    const ns = new Shape(), A = new THREE.Vector3(), B = new THREE.Vector3();
    for (let i = 0; i < 620; i++) { if (i % 60 === 0) yield;
      const lay = R(), a = R() * 6.283, rr = mix(.40, .84, Math.pow(R(), .8)) * mix(1.08, .92, lay), y = mix(.02, .36, lay) + R() * .04 - Math.abs(rr - .68) * .35, l = mix(.12, .40, R()), k = a + Math.PI / 2 + (R() - .5) * 1.25;
      A.set(Math.cos(a) * rr - Math.cos(k) * l, Math.max(.01, y + (R() - .5) * .10), Math.sin(a) * rr - Math.sin(k) * l); B.set(Math.cos(a) * rr + Math.cos(k) * l, Math.max(.01, y + (R() - .4) * .14), Math.sin(a) * rr + Math.sin(k) * l);
      const t = R(); ns.stick(A, B, mix(.004, .0125, R() * R()), t < .55 ? mix3([.13, .092, .066], [.24, .185, .14], R()) : t < .9 ? mix3([.20, .175, .155], [.30, .27, .24], R()) : [.10, .075, .06]);
    }
    ns.grid(8, 26, (u, v) => { const a = v * 6.283, r = u * .56; return ns.vert(Math.cos(a) * r, .13 + .16 * Math.pow(u, 2.2) + .012 * Math.sin(a * 9 + u * 20), Math.sin(a) * r, mix3([.15, .105, .05], [.07, .05, .03], R())); });
    for (let i = 0; i < 950; i++) { if (i % 90 === 0) yield; const a = R() * 6.283, r = Math.sqrt(R()) * .50, k = R() * 6.283, l = mix(.05, .13, R()), y = .145 + .16 * Math.pow(r / .62, 2.2); A.set(Math.cos(a) * r - Math.cos(k) * l, y, Math.sin(a) * r - Math.sin(k) * l); B.set(Math.cos(a) * r + Math.cos(k) * l, y + R() * .03, Math.sin(a) * r + Math.sin(k) * l); ns.stick(A, B, .0022, mix3([.42, .31, .14], [.25, .19, .08], R())); }
    this.add(new THREE.Mesh(yield* ns.geos(), lit(shared)), this.nest.x, top - .02, this.nest.z);
    const n2 = shadow(shared, land, .5); n2.set(this.nest.x, this.nest.z, .85, 2.3, undefined, .05); this.group.add(n2.mesh);
    yield;
    // två ägg, vitaktiga med bruna fläckar
    const eg = new Shape(); for (const [x, z, t] of [[-.045, .02, .3], [.05, -.03, -.5]] as V3[]) { const ct = Math.cos(t), st = Math.sin(t); eg.grid(30, 22, (u, v) => { const a = u * 6.283, b = v * Math.PI, w = Math.sin(b) * (1 + .10 * Math.cos(b)), X = w * Math.cos(a) * .0295, Y = w * Math.sin(a) * .0295, Z = Math.cos(b) * .0385; const sp = Math.sin(a * 7 + b * 13 + x * 90) * Math.sin(a * 3 - b * 9 + 2) + .5 * Math.sin(a * 17 + b * 23); return eg.vert(x + X * ct - Z * st, .172 + Y, z + X * st + Z * ct, mix3([.80, .74, .63], [.33, .17, .09], ss(.72, .95, sp) * .85)); }); }
    this.eggs = this.add(new THREE.Mesh(eg.geo(), lit(shared)), this.nest.x, top - .02, this.nest.z); this.eggs.visible = false;
    // två duniga ungar
    for (let i = 0; i < 2; i++) { yield;
      /* örnunge på några veckor: framåtlutad, stort huvud med krokig näbb, vitt ojämnt dun, stora fötter och de första mörka pennorna på vingen */
      const c = new Shape(), W: V3 = [.50, .475, .45], G: V3 = [.30, .275, .26], fl2 = new THREE.Vector3(), fm = new THREE.Vector3(), k = i ? 1 : 1.12, hy = .176, hz = -.092;
      const ner = (m: THREE.Vector3) => { m.y -= .75; m.z += .55; return m; };
      const fluff = (o: V3, rr: V3, n: number, l: number, fri = 0) => { for (let q = 0; q < n; q++) { const y = 1 - 2 * (q + .5) / n, w = Math.sqrt(1 - y * y), a = q * 2.39996; fm.set(Math.cos(a) * w, y, Math.sin(a) * w); if (fri && fm.z < -.72) continue; const tuss = .35 + 1.5 * Math.pow(.5 + .5 * Math.sin(a * 3 + y * 11 + i * 2) * Math.sin(y * 17 - a * 2), 2); fl2.set(o[0] + fm.x * rr[0] * .92, o[1] + fm.y * rr[1] * .92, o[2] + fm.z * rr[2] * .92); ner(fm); fm.x += (R() - .5) * .5; fm.y += (R() - .5) * .5; c.stick(fl2, fl2.clone().addScaledVector(fm, l * tuss * (.5 + R() * .9)), .0021, mix3(mix3(W, G, .5 * R() * R()), [.56, .54, .51], R() * .7)); } };
      c.ball([0, .082, .030], [.066, .064, .098], n => mix3(W, G, ss(.35, -.7, n.y)), 16, 12, .30); c.ball([0, .118, -.046], [.046, .058, .046], n => mix3(W, G, ss(.2, -.9, n.y) * .7), 12, 10, .5);
      c.ball([0, hy, hz], [.041, .038, .049], () => W, 14, 12); fluff([0, .082, .030], [.066, .064, .098], 900, .016); fluff([0, .118, -.046], [.046, .058, .046], 420, .013); fluff([0, hy, hz], [.041, .038, .049], 700, .0075, 1);
      for (const s of [-1, 1]) {
        c.ball([s * .031, hy + .004, hz - .028], [.0125, .0120, .0135], () => [.26, .235, .22], 10, 8); c.ball([s * .0362, hy + .0055, hz - .033], [.0066, .0072, .0072], () => [.015, .012, .012], 10, 8); c.ball([s * .0408, hy + .0088, hz - .0358], [.0017, .0017, .0017], () => [1.6, 1.55, 1.45], 6, 5);
        c.ball([s * .062, .088, .038], [.017, .034, .064], n => mix3(W, G, ss(.2, -.8, n.y)), 10, 8, .25); fluff([s * .062, .088, .038], [.017, .034, .064], 260, .018); for (let q = 0; q < 7; q++) { const z0 = .052 + q * .008; fl2.set(s * .078, .094 - q * .005, z0); c.stick(fl2, fl2.clone().add(new THREE.Vector3(s * .004, -.018, .030 + q * .003)), .0032, [.060, .042, .032]); }
        for (const [dx, dz] of [[-.5, -.9], [0, -1], [.5, -.9]]) { fl2.set(s * .034, .010, -.010); fm.set(s * .034 + dx * .030, .006, -.010 + dz * .046); c.stick(fl2, fm.clone(), .0072, [.60, .41, .07]); c.stick(fm, fm.clone().add(new THREE.Vector3(dx * .010, -.004, dz * .014)), .0030, [.03, .026, .03]); }
      }
      /* näbben: gul rot, mörk krok, gul mungipa */ c.ball([0, hy - .006, hz - .047], [.0165, .0155, .0170], () => [.60, .41, .07], 12, 9, .2); c.ball([0, hy - .008, hz - .066], [.0125, .0135, .0215], n => mix3([.20, .16, .10], [.030, .028, .034], ss(.4, -.5, n.z)), 12, 10, .30); c.ball([0, hy - .020, hz - .081], [.0058, .0125, .0066], () => [.028, .026, .032], 9, 8, -.35);
      c.ball([0, hy - .020, hz - .050], [.0145, .0055, .0225], n => mix3([.60, .41, .07], [.05, .045, .05], ss(-.2, -.8, n.z)), 10, 7, .22); for (const s of [-1, 1]) c.ball([s * .0135, hy - .014, hz - .036], [.0050, .0045, .0140], () => [.66, .46, .10], 8, 6);
      const m = this.add(new THREE.Mesh(c.geo(), lit(shared, { fur: 9 })), this.nest.x + (i ? .13 : -.12), top + .13, this.nest.z + (i ? -.06 : .09)); m.scale.setScalar(k); m.visible = false; this.chicks.push(m);
    }
    yield;
    // ripor i höstdräkt: brunspräckliga med vita vingar och vit mage
    const lg = yield* lemming(), gg = yield* ripform(), lm = lit(shared, { fur: 14 }), gm = this.gm = lit(shared, { fjader: true }), pm = ludd(shared);
    const beast = (g: THREE.BufferGeometry, m: THREE.Material): Beast => { const sh = shadow(shared, land, .5), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.scale.setScalar(1.15); this.group.add(mesh, sh.mesh); return { mesh, sh, x: 0, z: 0, yaw: R() * 6, to: [0, 0], run: 0, wait: R() * 2, hide: 0, ph: 0, v: 0 }; };
    for (let i = 0; i < 6; i++) { const b = beast(lg, lm); b.mesh.add(pals(pm)); this.lemmings.push(b); } for (let i = 0; i < 4; i++) this.grouse.push(beast(gg, gm));
    const s = shared.uSun.value as THREE.Vector3, sl = Math.hypot(s.x, s.z); this.sunDir.set(s.x / sl, 0, s.z / sl); this.food.set(NEST.x + s.x / sl * 25, 0, NEST.z + s.z / sl * 25); this.settle(this.food.x, this.food.z);
  }
  private add<T extends THREE.Mesh>(m: T, x: number, y: number, z: number) { m.position.set(x, y, z); m.frustumCulled = false; this.group.add(m); return m; }
  private spot(b: Beast, r0: number, r1: number) { for (let i = 0; i < 8; i++) { const a = this.r() * 6.283, d = mix(r0, r1, this.r()); b.to = [this.at.x + Math.cos(a) * d, this.at.y + Math.sin(a) * d]; if (!this.land.isWater(b.to[0], b.to[1]) && Math.hypot(b.to[0] - NEST.x, b.to[1] - NEST.z) > 11) return; } }
  /** Djuren håller till här. */
  settle(x: number, z: number) {
    this.at.set(x, z); for (const b of this.lemmings) { this.spot(b, .4, 5); [b.x, b.z] = b.to; b.hide = 0; }
    for (const b of this.grouse) { this.spot(b, 7, 10); [b.x, b.z] = b.to; b.hide = 0; }
  }
  /** Lämmeln man tittar på pilar fram och tillbaka framför kameran. */ show = false; private side = 1;
  far(x: number, z: number) { return Math.hypot(x - this.at.x, z - this.at.y); }

  private live(b: Beast, dt: number, time: number, P: THREE.Vector3, down: boolean, grouse: boolean) {
    const d = Math.hypot(b.x - P.x, b.z - P.z), scare = down && d < (grouse ? 5 : 3.2);
    if (scare && b.hide <= 0 && b.run < 1.5) { const a = Math.atan2(b.z - P.z, b.x - P.x) + (this.r() - .5); b.to = [b.x + Math.cos(a) * 4, b.z + Math.sin(a) * 4]; b.run = 2; if (!grouse) b.hide = 9; }
    const dx = b.to[0] - b.x, dz = b.to[1] - b.z, l = Math.hypot(dx, dz); let v = 0;
    if (b.run > 0 && l > .08) { v = grouse ? (b.run > 1 ? 2.2 : .35) : (b.run > 1 ? 2.6 : 1.3); const w = Math.atan2(-dx, -dz); b.yaw += Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)) * (1 - Math.exp(-(grouse ? 5 : 11) * dt)); }
    else if (b.run > 0) { b.run = 0; b.wait = grouse ? 1.5 + this.r() * 4 : .5 + this.r() * 2.2; }
    else if ((b.wait -= dt) <= 0) { if (this.show && (b === this.lemmings[0] || b === this.grouse[0])) { const s = this.sunDir, k = this.side = -this.side; b.to = [b.x - (s.z + s.x) * .5 * k * (grouse ? .5 : .55), b.z + (s.x - s.z) * .5 * k * (grouse ? .5 : .55)]; } else if (grouse) this.spot(b, 6, 10); else this.spot(b, .3, 5); b.run = 1; if (this.show) b.wait = 0; }
    b.v += (v - b.v) * (1 - Math.exp(-9 * dt)); b.x -= Math.sin(b.yaw) * b.v * dt; b.z -= Math.cos(b.yaw) * b.v * dt; b.ph += b.v * dt * (grouse ? 26 : 62);
    if (b.hide > 0) b.hide -= dt;
    const k = grouse || b.hide <= 0 ? 1 : ss(8, 8.5, b.hide) + ss(.8, 0, b.hide); // kilar ner i sitt hål och kommer upp igen
    const y = this.land.ground(b.x, b.z), e = .25, L = this.land, sx = Math.sin(b.yaw), cz = Math.cos(b.yaw), slope = (L.ground(b.x - sx * e, b.z - cz * e) - L.ground(b.x + sx * e, b.z + cz * e)) / (2 * e);
    const peck = grouse && b.v < .1 ? Math.pow(Math.max(0, Math.sin(time * 1.3 + b.ph * 7)), 3) * .55 : 0, mv = Math.min(1, b.v), sniff = !grouse && b.v < .1 ? Math.max(0, Math.sin(time * 2.1 + b.wait)) * .16 : 0;
    b.mesh.position.set(b.x, y + Math.abs(Math.sin(b.ph)) * (grouse ? .012 : .014) * mv - (1 - k) * .1, b.z); b.mesh.rotation.set(Math.atan(slope) - peck + sniff + Math.sin(b.ph) * (grouse ? .03 : .10) * mv, b.yaw, Math.sin(b.ph * .5) * .05 * mv, 'YXZ'); b.mesh.visible = b.sh.mesh.visible = k > .02;
    b.sh.set(b.x, b.z, grouse ? .10 : .045, grouse ? .95 : .26, undefined, .01);
  }
  update(dt: number, time: number, cam: THREE.Vector3, eagle: THREE.Vector3, down: boolean) {
    const near = Math.hypot(cam.x - NEST.x, cam.z - NEST.z) < 3500, b = this.far(cam.x, cam.z) < this.reach && cam.y - this.land.height(cam.x, cam.z) < this.reach;
    for (const m of this.group.children) m.visible = near && !(this.air && this.grouse.some(b => b.mesh === m || b.sh.mesh === m));
    for (const l of this.lemmings) l.mesh.children[0].visible = cam.distanceToSquared(l.mesh.position) < 30;
    for (const l of this.lemmings) if (b) this.live(l, dt, time, eagle, down, false); else l.mesh.visible = l.sh.mesh.visible = false;
    if (!this.air) for (const l of this.grouse) if (b) this.live(l, dt, time, eagle, down, true); else l.mesh.visible = l.sh.mesh.visible = false;
    this.e += ((this.memory === 1 ? 1 : 0) - this.e) * (1 - Math.exp(-2.6 * dt)); this.c += ((this.memory === 2 ? 1 : 0) - this.c) * (1 - Math.exp(-2.6 * dt));
    this.eggs.visible = this.e > .02; this.eggs.scale.setScalar(1); this.eggs.position.y = NEST.y - .02 - (1 - this.e) * .09; ((this.eggs.material as THREE.ShaderMaterial).uniforms.uGlow).value = 1;
    this.chicks.forEach((m, i) => { m.visible = this.c > .02; const h = Math.max(0, Math.sin(time * 5.2 + i * 2.4)) * .5 + .5 * Math.sin(time * 1.7 + i); m.position.y = NEST.y + .115 - (1 - this.c) * .26 + h * .012; m.rotation.set(.16 + h * .13, (i ? .5 : -.2) + 2.4 + Math.sin(time * 1.1 + i * 2) * .4, Math.sin(time * 2.3 + i) * .06, 'YXZ'); });
  }
}
