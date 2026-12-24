import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import type { Shared } from './data';

/* Kungsörn, byggd fjäder för fjäder. Framåt är -z, höger +x. Mått i meter.
   Leder: 0 kropp, 1 huvud, 2 stjärt, 3-5 höger arm/underarm/hand, 6-8 vänster, 9 underkäke,
   10-12 höger lår/skank/fot, 13-15 vänster, 16-17 hopfälld vinge höger/vänster, 18 hals. */
export const STAND = .40; const Q = new THREE.Quaternion(), QT = new THREE.Quaternion(), EU = new THREE.Euler();
const BONES = 19, NECK = -.165, SKULL = -.375, HIP: [number, number, number] = [.058, -.05, .03], ANK: [number, number, number] = [.064, -.235, .065], FOOT: [number, number, number] = [.064, -.383, -.005];
const ELBOW = .30, WRIST = .55;
type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

class Builder {
  p: number[] = []; c: number[] = []; b: number[] = []; w: number[] = []; f: number[] = []; ix: number[] = [];
  /** f: (längs fjädern, tvärs, fjäder-id, böjlighet) */
  vert(p: V3, c: V3, b: number[], w: number[], f: number[]) {
    this.p.push(...p); this.c.push(...c); this.b.push(b[0], b[1], b[2] ?? 0); this.w.push(w[0], w[1], w[2] ?? 0); this.f.push(...f);
    return this.p.length / 3 - 1;
  }
  grid(nu: number, nv: number, fn: (u: number, v: number) => number, flip = false) {
    const id: number[][] = [];
    for (let i = 0; i <= nu; i++) { id.push([]); for (let j = 0; j <= nv; j++) id[i].push(fn(i / nu, j / nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]];
      if (flip) this.ix.push(a, c, b, a, d, c); else this.ix.push(a, b, c, a, c, d);
    }
  }
}

const DARK: V3 = [.034, .021, .015], BROWN: V3 = [.062, .040, .027], TAWNY: V3 = [.175, .116, .068], GOLD: V3 = [.36, .205, .080], GREY: V3 = [.085, .070, .060];
const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function geometry() {
  const B = new Builder();
  // --- kropp och huvud: mjuka tvärsnitt [z, y, bredd, höjd]
  const S = [[-.505, -.030, .004, .006], [-.490, -.012, .011, .017], [-.462, .003, .018, .024], [-.445, .010, .027, .030], [-.415, .017, .042, .041], [-.375, .018, .051, .048],
    [-.325, .010, .055, .054], [-.27, .000, .066, .064], [-.20, -.006, .087, .080], [-.11, -.012, .102, .094], [0, -.014, .100, .090], [.11, -.008, .080, .070], [.21, 0, .055, .046], [.30, .004, .036, .022], [.37, .004, .016, .008]];
  const sec = (t: number) => {
    const x = t * (S.length - 1), i = Math.min(S.length - 2, x | 0), f = x - i;
    const g = (k: number) => { const a = S[Math.max(0, i - 1)][k], b = S[i][k], c = S[i + 1][k], d = S[Math.min(S.length - 1, i + 2)][k]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
    return [g(0), g(1), g(2), g(3)];
  };
  B.grid(42, 16, (u, v) => {
    const [z, y, rx, ry] = sec(u), a = v * Math.PI * 2, sx = Math.sin(a), cy = Math.cos(a);
    const neck = ss(-.09, -.235, z), skull = ss(-.315, -.415, z);
    let c: V3 = lerp3(BROWN, DARK, ss(.3, -.6, cy) * .5);
    c = lerp3(c, GOLD, ss(-.15, -.31, z) * ss(-.55, .5, cy) * (1 - ss(-.385, -.425, z) * .75)); // guldnacke, mörkare ansikte
    if (z < -.43) c = lerp3(c, [.50, .32, .05], ss(-.449, -.454, z)); // vaxhuden: gul näbbrot
    if (z < -.455) c = lerp3(c, [.022, .022, .028], ss(-.462, -.467, z)); // näbb
    const gap = cy < 0 ? ss(-.440, -.452, z) : 0; if (gap > .5 && z > -.480 && cy < -.35) c = [.16, .035, .03];
    return B.vert([sx * rx, y + cy * ry * (1 - gap * .92), z], c, [0, 18, 1], [1 - neck, neck * (1 - skull), neck * skull], [u * 15, v * 12, -1, 0]);
  });
  // ögon: en kula som tittar snett framåt, med iris, pupill och ögonlock i skuggningen, under ett bestämt ögonbryn
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(s * .0315, .0285, -.4185), d = new THREE.Vector3(s * .88, .06, -.47).normalize(), U = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(), R = new THREE.Vector3().crossVectors(d, U), r = .0132, p = new THREE.Vector3();
    B.grid(20, 8, (u, v) => { const a = u * Math.PI * 2, e = v * 1.5, x = Math.sin(e) * Math.cos(a), y = Math.sin(e) * Math.sin(a); p.copy(o).addScaledVector(d, Math.cos(e) * r).addScaledVector(R, x * r).addScaledVector(U, y * r); return B.vert([p.x, p.y, p.z], [.50, .235, .035], [1, 0, 0], [1, 0, 0], [x, y, -2, 0]); });
    B.grid(16, 8, (u, v) => { // ögonbrynet: en ås från näbbroten bakåt, som skuggar ögat
      const z = mix(-.447, -.362, u), k = Math.pow(Math.sin(Math.PI * mix(.03, .985, Math.pow(u, .85))), .8), out = mix(.012, .0492, k), top = mix(.031, .0495, Math.pow(u, .7)) - ss(.6, 1, u) * .014, a = v * Math.PI;
      return B.vert([s * (mix(.014, out, Math.sin(a) * .85 + v * .15) + ss(.5, 1, v) * .006), top + Math.cos(a) * .0075 * (.1 + k * .9) - Math.sin(a) * .004, z], lerp3(lerp3(BROWN, GOLD, .42), DARK, ss(.45, .95, v) * .8), [1, 0, 0], [1, 0, 0], [u * 5, v * 2, -1, 0]);
    }, s > 0);
  }
  // fjäder: böjd skiva med skaft i mitten
  const feather = (root: V3, dir: number, len: number, wid: number, lift: number, id: number, flex: number, col: (t: number, c: number) => V3, bw: (x: number) => [number[], number[]], side: number, slot = 0, curve = 0) => {
    B.grid(8, 2, (u, v) => {
      const c = v * 2 - 1, t = u;
      let hw = wid * Math.pow(Math.sin(Math.PI * mix(.16, 1, Math.pow(t, 1.25))), .5) * (t > .97 ? .55 : 1);
      if (slot) hw *= mix(1, .60, ss(.40, .62, t)); // handpennornas "fingrar"
      const a = dir + curve * t * t, lx = Math.cos(a), lz = Math.sin(a);
      const x = root[0] + lx * len * t - lz * hw * c, z = root[2] + lz * len * t + lx * hw * c;
      const y = root[1] + lift * t - Math.abs(c) * hw * .16 + c * hw * .10;
      const [bi, we] = bw(side === 2 ? x : root[0] + lx * len * t * .15);
      return B.vert([side === 2 ? x : side * x, y, z], col(t, c), bi, we, [t, c, id, flex * t * t]);
    }, side === -1);
  };
  // underkäke och tunga
  B.grid(7, 10, (u, v) => {
    const z = mix(-.432, -.490, u), a = v * Math.PI * 2, sx = Math.sin(a), cy = Math.cos(a), w = mix(.0235, .0065, Math.pow(u, 1.2)) * (u > .98 ? .4 : 1), y = mix(-.003, -.013, u);
    const c: V3 = cy > .25 ? [.20, .045, .038] : lerp3([.50, .32, .05], [.024, .023, .028], ss(.44, .56, u));
    return B.vert([sx * w, y + (cy > 0 ? cy * .0015 : cy * mix(.015, .006, u)), z], c, [9, 0, 0], [1, 0, 0], [u, v, -1, 0]);
  });
  B.grid(5, 6, (u, v) => { const a = v * Math.PI * 2; return B.vert([Math.sin(a) * .006 * (1 - u * .7), .001 + Math.cos(a) * .003 - u * .008, mix(-.436, -.478, u)], [.45, .11, .10], [9, 0, 0], [1, 0, 0], [u, v, -1, 0]); });
  // ben: fjäderklädda ända ner till de gula tårna
  const tube = (a: V3, b: V3, ra: number, rb: number, bone: number, s: number, c: (u: number) => V3, bulge = 0, n = 8) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new THREE.Vector3(1, 0, 0).cross(d).normalize(), f = d.clone().cross(e);
    B.grid(7, n, (u, v) => { const an = v * Math.PI * 2, r = (mix(ra, rb, u) + bulge * Math.sin(u * Math.PI)) * Math.sqrt(Math.min(1, Math.min(u, 1 - u) * 9 + .02)), q = e.clone().multiplyScalar(Math.cos(an) * r).addScaledVector(f, Math.sin(an) * r);
      return B.vert([s * (mix(a[0], b[0], u) + q.x), mix(a[1], b[1], u) + q.y, mix(a[2], b[2], u) + q.z], c(u), [bone, 0, 0], [1, 0, 0], [u * 7, v * 7, -1, 0]); }, s < 0);
  };
  for (const s of [1, -1]) {
    const o = s === 1 ? 10 : 13;
    tube([HIP[0] - .014, HIP[1] + .012, HIP[2]], ANK, .058, .038, o, s, u => lerp3(BROWN, TAWNY, ss(.2, 1, u) * .6), .018, 14);
    tube([ANK[0], ANK[1] + .035, ANK[2]], [FOOT[0], FOOT[1] + .004, FOOT[2]], .040, .021, o + 1, s, u => lerp3(TAWNY, [.27, .20, .13], u));
    for (const [an, len] of [[-.42, .072], [0, .085], [.42, .070], [Math.PI, .050]]) {
      const dx = Math.sin(an), dz = -Math.cos(an), k = (t: number, y: number): V3 => [FOOT[0] + dx * t, FOOT[1] + y, FOOT[2] + dz * t];
      tube(k(-.006, .004), k(len, -.004), .0125, .0095, o + 2, s, () => [.52, .34, .055], .001, 6);
      tube(k(len - .006, -.001), k(len + .032, -.013), .0085, .0012, o + 2, s, () => [.02, .018, .02], .001, 5);
    }
  }
  // hopfällda vingar: ett skal av täckfjädrar längs kroppen och långa pennor över stjärten
  const at = (z: number, k: number) => { let i = 0; while (i < S.length - 2 && S[i + 1][0] < z) i++; const f = Math.min(1, Math.max(0, (z - S[i][0]) / (S[i + 1][0] - S[i][0]))); return mix(S[i][k], S[i + 1][k], f); };
  for (const s of [1, -1]) {
    const o = s === 1 ? 16 : 17;
    B.grid(26, 12, (u, v) => {
      const z = mix(-.150, .42, u), a = mix(mix(.10, .50, u), mix(1.95, 1.80, u) * (1 - ss(.55, 1, u) * .10) + .22 * Math.sin(Math.PI * Math.min(1, u * 2.2)), v), end = Math.sqrt(Math.min(1, u * 7 + .01));
      const th = Math.pow(Math.sin(Math.PI * Math.min(1, v * .94 + .03)), .32) * end * (mix(.046, .026, u) + .026 * Math.exp(-Math.pow((u - .12) / .12, 2))), rx = Math.max(at(z, 2), .040) * mix(.9, 1, end) + th, ry = Math.max(at(z, 3), .036) * mix(.9, 1, end) + th;
      let c = lerp3(BROWN, TAWNY, ss(.10, .30, u) * ss(.80, .50, u) * ss(.10, .30, v) * ss(.86, .62, v) * 1.5); c = lerp3(c, DARK, Math.max(ss(.62, .90, u) * .9, ss(.72, .90, v))); c = lerp3(c, GOLD, ss(.18, .02, u) * .22);
      return B.vert([s * Math.sin(a) * rx, at(z, 1) + Math.cos(a) * ry, z], c, [o, 0, 0], [1, 0, 0], [u, v, -4, 0]);
    }, s < 0);
    for (let i = 0; i < 7; i++) feather([.052 - i * .005, .028 + i * .0035, .06 + i * .022], Math.PI / 2 + .07 + i * .012, .37 + i * .012, .026, -.012, 35, 0,
      (t) => lerp3(lerp3(BROWN, GREY, ss(.1, .5, t)), DARK, ss(.45, .8, t)), () => [[o, 0, 0], [1, 0, 0]], s);
  }
  // --- stjärt: tolv pennor, svagt kilformad
  for (let i = 0; i < 12; i++) {
    const k = (i - 5.5) / 5.5, a = Math.PI / 2 - k * .30;
    feather([k * .030, .006 - Math.abs(k) * .006 + (i % 2) * .0012, .26], a, .335 - Math.abs(k) * .03, .034, 0, 40 + i, .25, (t) => lerp3(lerp3([.17, .14, .11], GREY, ss(0, .4, t)), DARK, ss(.55, .78, t)), () => [[2, 0, 0], [1, 0, 0]], 2);
  }
  // --- vingar
  for (const s of [1, -1]) {
    const o = s === 1 ? 3 : 6;
    const bw = (x: number): [number[], number[]] => { const e = ss(ELBOW - .11, ELBOW + .11, x), w = ss(WRIST - .09, WRIST + .09, x), r = ss(.10, .02, x) * .7; return [[o, o + 1, o + 2], [(1 - e) + r * 0, e * (1 - w), e * w]]; };
    const lead = (x: number) => mix(-.135, -.175, ss(0, .16, x)) - .055 * ss(.22, WRIST, x) + .16 * Math.pow(Math.max(0, x - WRIST - .02) / .3, 1.5);
    // armens ovan- och undersida med täckfjädrar
    for (const up of [1, -1]) B.grid(22, 8, (u, v) => {
      const x = mix(.015, .80, u), ch = mix(.235, .175, ss(.05, .5, x)) * (1 - .86 * ss(.60, .80, x));
      const tip = 1 - ss(.60, .80, x), thick = (.10 + .90 * tip) * mix(.034, .012, Math.pow(u, .7)) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, .72) * .98 + .001)), .9);
      const z = lead(x) + ch * v, y = .018 + thick * (up > 0 ? 1 : -.40) + .020 * tip * Math.sin(v * 2.2) + (up > 0 ? .002 : -.002);
      let c: V3 = up > 0 ? lerp3(BROWN, TAWNY, ss(.25, .55, v) * ss(.95, .72, v) * ss(.62, .3, x) * .95) : lerp3(BROWN, DARK, v * .5);
      if (up > 0) c = lerp3(c, DARK, ss(.45, .75, x) * .55);
      const [bi, we] = bw(x);
      return B.vert([s * x, y, z], c, bi, we, [v * 6, u * 20, up > 0 ? -1 : -3, 0]);
    }, (up > 0) !== (s > 0));
    // armpennor
    for (let i = 0; i < 15; i++) {
      const x = mix(.03, .60, i / 14), z = lead(x) + .12;
      const len = mix(.255, .27, Math.sin(i / 14 * 3.1)) - .03 * ss(3, 0, i);
      feather([x, .020 - i * .0007, z], Math.PI / 2 - mix(-.10, .16, i / 14), len, .031, -.022, i, .10,
        (t, c) => lerp3(lerp3(TAWNY, GREY, ss(.1, .5, t)), DARK, Math.max(ss(.62, .85, t), ss(.4, 1, c) * .3)), bw, s);
    }
    // handpennor: korta bakåt, långa utåt som fingrar
    for (let i = 0; i < 10; i++) {
      const k = i / 9, x = mix(.60, .735, Math.pow(k, .8)), z = lead(x) + mix(.115, .012, k);
      const a = mix(1.36, .12, Math.pow(k, .82)), len = [.275, .31, .35, .395, .435, .465, .475, .455, .405, .32][i];
      feather([x, .014 - i * .0004, z], a, len, mix(.040, .036, k), 0, 20 + i, mix(.35, 1, k), (t) => lerp3(lerp3([.16, .135, .11], GREY, ss(.12, .42, t)), [.022, .015, .013], ss(.42, .66, t)), bw, s, i > 3 ? 1 : 0, mix(.0, .16, k));
    }
    // vinglov
    feather([.60, .030, lead(.60) + .012], .22, .15, .018, .006, 33, .2, () => DARK, bw, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(B.b, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(B.w, 3));
  g.setAttribute('aF', new THREE.Float32BufferAttribute(B.f, 4)); g.setIndex(B.ix); g.computeVertexNormals();
  { // sy ihop skarvarna: punkter på samma ställe i samma kroppsdel delar normal
    const p = g.attributes.position, n = g.attributes.normal, m = new Map<string, number[]>(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join() + '|' + B.f[i * 4 + 2]; const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); }
    const a = new THREE.Vector3(), b = new THREE.Vector3(); for (const l of m.values()) if (l.length > 1) { const all = l.map(i => new THREE.Vector3().fromBufferAttribute(n, i)); l.forEach((i, q) => { a.set(0, 0, 0); for (const v of all) if (b.copy(v).dot(all[q]) > .1) a.add(v); a.normalize(); n.setXYZ(i, a.x, a.y, a.z); }); }
  }
  return g;
}

export type Pose = { flap: number; amp: number; fold: number; turn: number; lookYaw: number; lookPitch: number; tail: number; load: number; time: number;
  /** 0 flyger, 1 står */ stand: number; /** 0 utfälld, 1 hopfälld */ wing: number; /** benen: 0 indragna, 1 nere */ legs: number; step: number; walk: number; crouch: number; mouth: number };

export class Eagle {
  mesh: THREE.Mesh;
  private rig = Array.from({ length: BONES }, () => new THREE.Object3D());
  private mats = Array.from({ length: BONES }, () => new THREE.Matrix4());
  private rest: THREE.Matrix4[] = [];
  private uni: Shared;

  constructor(shared: Shared) {
    const r = this.rig;
    r[18].position.set(0, .004, NECK); r[1].position.set(0, .010, SKULL - NECK); r[2].position.set(0, .004, .26);
    for (const [o, s] of [[3, 1], [6, -1]]) {
      r[o].position.set(s * .045, .018, -.06); r[o + 1].position.set(s * (ELBOW - .045), 0, 0); r[o + 2].position.set(s * (WRIST - ELBOW), 0, -.03);
      r[0].add(r[o]); r[o].add(r[o + 1]); r[o + 1].add(r[o + 2]); r[o].rotation.order = r[o + 1].rotation.order = r[o + 2].rotation.order = 'YZX';
    }
    r[0].add(r[18], r[2]); r[18].add(r[1]); r[18].rotation.order = 'YXZ'; r[1].rotation.order = 'YXZ'; r[0].updateMatrixWorld(true);
    r[9].position.set(0, -.016, -.436 - SKULL); r[1].add(r[9]); // käkleden, räknat från huvudet
    for (const [o, s] of [[10, 1], [13, -1]]) {
      r[o].position.set(s * HIP[0], HIP[1], HIP[2]); r[o + 1].position.set(s * (ANK[0] - HIP[0]), ANK[1] - HIP[1], ANK[2] - HIP[2]); r[o + 2].position.set(s * (FOOT[0] - ANK[0]), FOOT[1] - ANK[1], FOOT[2] - ANK[2]);
      r[o].add(r[o + 1]); r[o + 1].add(r[o + 2]); r[o].updateMatrixWorld(true);
    }
    for (const [o, s] of [[16, 1], [17, -1]]) { r[o].position.set(s * .05, .02, -.16); r[0].add(r[o]); }
    r[0].updateMatrixWorld(true);
    this.rest = r.map(o => o.matrixWorld.clone().invert());
    this.uni = { ...shared, uB: { value: this.mats }, uFlex: { value: new THREE.Vector4() }, uSpread: { value: 0 }, uLit: { value: 1 }, uBlink: { value: 0 } };
    this.mesh = new THREE.Mesh(geometry(), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: this.uni,
      vertexShader: COMMON + /* glsl */ `
        attribute vec3 aC, aB, aW; attribute vec4 aF; uniform mat4 uB[${BONES}]; uniform vec4 uFlex; uniform float uSpread;
        varying vec3 vC, vN, vW; varying vec4 vF; varying float vUp;
        void main(){
          vec3 p = position, n = normal; float id = aF.z;
          if (id >= 20. && id < 33.) {                                   /* fingrarna fjädrar och darrar */
            float k = (id-20.)/9.; float side = sign(p.x);
            p.y += aF.w*(uFlex.x*(.35+.65*k)+sin(uTime*(17.+k*9.)+id*2.1+side)*.008*uFlex.y);
            p.z += aF.x*aF.x*uSpread*(.5-k)*.05;
          } else if (id >= 0. && id < 20.) p.y += aF.w*(uFlex.x*.4+sin(uTime*13.+id*.9+p.x*3.)*.03*uFlex.y);
          else if (id >= 40.) { float k = (id-45.5)/5.5; float an = k*uFlex.z*aF.x; p.x += an*.20; p.z -= abs(an)*.05; p.y += k*k*.012*aF.x; }
          mat4 M = uB[int(aB.x)]*aW.x+uB[int(aB.y)]*aW.y+uB[int(aB.z)]*aW.z;
          vec4 w = modelMatrix*(M*vec4(p,1.)); vW = w.xyz; vN = normalize(mat3(modelMatrix)*(mat3(M)*n)); vUp = n.y; vC = aC; vF = aF;
          gl_Position = projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `
        varying vec3 vC, vN, vW; varying vec4 vF; varying float vUp; uniform float uLit, uBlink;
        void main(){
          vec3 v = normalize(vW-uCam), n = normalize(vN); bool flight = vF.z >= 0.; bool eye = vF.z < -1.5 && vF.z > -2.5;
          if (dot(n,v) > 0. ) n = -n;
          vec3 a = vC; float lid = 0., wet = 0.;
          if (eye) {                                                      /* pupill, strålig iris, mörk kant, ögonlock */
            float q = length(vF.xy), w = fwidth(q)*.8+.004, an = atan(vF.y,vF.x);
            a *= mix(1.5,.55,smoothstep(.30,.66,q))*(.86+.28*sin(an*23.+sin(an*7.)*2.)*smoothstep(.30,.5,q));
            a = mix(a, vec3(.006,.005,.006), max(1.-smoothstep(.33-w,.33+w,q), smoothstep(.64-w,.70+w,q)));
            float y = vF.y-vF.x*vF.x*-.10, up = mix(.40,-.12,uBlink), lo = mix(-.62,-.12,uBlink);
            lid = max(smoothstep(up-w,up+w,y), smoothstep(lo+w,lo-w,y)); lid = max(lid, smoothstep(.80-w,.80+w,q)); wet = 1.-lid;
            a = mix(a, vec3(.10,.062,.030), lid);
          }
          if (flight) {                                                   /* skaft, strålar och vattrade band */
            float c = abs(vF.y); a *= 1.+.22*sin((vF.x*1.6+c*.55)*46.)*(1.-c*.5);
            a = mix(a, a*1.6, smoothstep(.09,.02,c)); a *= mix(1.,.55,smoothstep(.70,1.,c));
          } else if (!eye) {                                              /* täckfjädrar i lager: den främre ligger alltid överst */
            float fj = step(vC.b,vC.r*.8)*step(vC.r,.40)*step(vC.r*.3,vC.g); bool ving = vF.z < -3.5; vec2 q = ving ? vec2(vF.x*19.,vF.y*11.) : vF.xy*vec2(2.1,2.); vec2 fw = fwidth(q); float nog = fj*smoothstep(.75,.22,max(fw.x,fw.y)), t = .45, c = .5, k = .4, rad = floor(q.x);
            for (int i = 2; i >= 0; i--) { float r = rad-float(i), y = q.y+.5*mod(r,2.)+.12*sin(r*2.4), l = (q.x-r)/2.7, d = (fract(y)-.5)*2., b = (l < .35 ? 1. : pow(max(0.,1.-(l-.35)/.65),.62))*(1.+.10*sin(l*61.+r*5.)); if (abs(d) < b*1.02) { t = l; c = d; k = fract(sin(dot(vec2(r,floor(y)),vec2(12.99,78.2)))*437.5); break; } }
            float kant = smoothstep(.62,.98,length(vec2(max(t-.5,0.)*2.,c))), skaft = smoothstep(.10,.02,abs(c))*smoothstep(1.,.6,t), str = sin((t*1.7-abs(c)*.8)*52.+k*9.);
            float ton = (.66+.55*k)*mix(.72,1.08,smoothstep(.20,.70,t))*(1.+.17*str)*(1.+.30*skaft); vec3 af = a*ton; af = mix(af, a*1.42+vec3(.006,.004,.002), kant*.30*(.5+.5*k)); a = mix(a*.95, af, nog);
            if (ving) {                                                   /* den hopfällda vingens långa pennor, omlott */
              float y = vF.y*7.5-vF.x*1.1, r = floor(y), s = fract(y), l = smoothstep(.40+.05*sin(r*2.7),.43+.05*sin(r*2.7),vF.x), w = fwidth(y); vec3 p = vC*(.80+.35*fract(r*.37))*mix(1.25,.62,s)*(1.+.12*sin((vF.x*9.-s)*30.)); p = mix(p, vC*1.9+vec3(.012,.008,.005), smoothstep(.14+w,.05,s)*.75); p *= mix(1.,.40,smoothstep(.90-w,.99,s)); a = mix(a, p, l*smoothstep(1.2,.4,w));
            }
          }
          float nl = dot(n,uSun), dif = max(nl*.86+.14,0.); dif *= dif*.35+.65;
          float ndv = max(dot(-v,n),0.), sd = max(dot(v,uSun),0.);
          vec3 c = a*(SUNC*1.12*dif*uLit+skyAmb(.5+.5*n.y)*1.25);
          c += a*vec3(.30,.17,.08)*max(-n.y,0.)*uLit;                      /* studs från marken */
          c += SUNC*uLit*pow(1.-ndv,3.5)*(.05+.30*sd)*(.25+a*3.);          /* solkant */
          if (flight) c += SUNC*uLit*(a*1.5+vec3(.035,.016,.004))*pow(sd,2.)*max(-nl,0.)*1.3; /* ljus genom fjädrarna */
          if (eye) {                                                      /* blank yta: ljuset samlas nedtill i iris, himlen speglas upptill */
            vec3 m = normalize(vN), h = normalize(uSun-v), k = normalize(normalize(vec3(uSun.x,0.,uSun.z)*.35+vec3(0.,1.,0.))-v);
            vec3 e = a*(skyAmb(.8)*1.5+SUNC*uLit*(.45+.35*max(nl,0.)))*(1.+.7*smoothstep(.2,-.6,vF.y))*mix(1.,.55,smoothstep(.15,.5,vF.y));
            e += (pow(max(dot(m,h),0.),220.)*3.*uLit+smoothstep(.965,.985,dot(m,k))*.85)*vec3(1.,.96,.88);
            c = mix(c, e, wet);
          }
          gl_FragColor = vec4(finish(haze(c,vW)),1.);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -1;
  }

  pose(p: Pose, lit: number) {
    const r = this.rig, s = Math.sin, f = p.flap, A = p.amp, F = p.fold;
    const down = s(f), up01 = .5 - .5 * Math.cos(f); void up01;
    const rise = Math.max(0, Math.cos(f)); // vingen på väg upp: knyt handen
    // vila: svagt V, vingarna bågnar mer när de bär mer
    const breathe = s(p.time * .9) * .012;
    for (const [o, sg] of [[3, 1], [6, -1]]) {
      const t = p.turn * sg; // + = ytterving vid högersväng är vänster
      const sh = .13 + breathe + .10 * p.load + down * A * .62 + F * .10 - t * .05;
      const el = -.05 + .03 * p.load + s(f - .55) * A * .30 - rise * A * .16 - F * .22;
      const ha = .015 + .08 * p.load + s(f - 1.05) * A * .46 - rise * A * .30 - F * .10 - t * .04;
      r[o].rotation.set(-.03 - Math.cos(f) * A * .20 + t * .10, sg * (F * .42 + rise * A * .06), sg * sh);
      r[o + 1].rotation.set(-Math.cos(f) * A * .10 + t * .05, sg * (-F * .95 - rise * A * .20), sg * el);
      r[o + 2].rotation.set(-Math.cos(f) * A * .16, sg * (-F * 1.05 - rise * A * .34), sg * ha);
      r[o].position.y = .018;
    }
    // vingen fälls ihop mot kroppen och byts mot det hopfällda skalet
    const W = p.wing, open = Math.max(.001, 1 - ss(.35, .95, W)), shell = Math.max(.001, ss(.25, .8, W));
    for (const [o, sg] of [[3, 1], [6, -1]]) { r[o].scale.setScalar(open); r[o].rotation.y -= sg * W * 1.15; r[o + 1].rotation.y -= sg * W * .5; r[o].rotation.z -= sg * W * .35; }
    r[16].scale.setScalar(shell); r[17].scale.setScalar(shell);
    const up = .36 * p.stand, sway = s(p.step) * p.walk;
    // ben
    for (const [o, ph] of [[10, 0], [13, Math.PI]]) {
      const a = s(p.step + ph) * .36 * p.walk, lift = Math.max(0, Math.cos(p.step + ph)) * .75 * p.walk, air = p.legs * (1 - p.stand), cr = p.crouch * .55 + .46 * p.stand * (1 - p.crouch * .6);
      r[o].scale.setScalar(Math.max(.001, p.legs)); r[o].rotation.x = a + lift * .45 + air * .75 + cr; r[o + 1].rotation.x = -lift + air * .25 - cr * 1.75; r[o + 2].rotation.x = -(r[o].rotation.x + r[o + 1].rotation.x) - lift * .5 + air * .5;
      r[o].updateMatrixWorld(true);
    }
    r[9].rotation.x = -p.mouth * .62;
    // halsen reser sig ur kroppen och huvudet vilar vågrätt ovanpå, som hos en sittande örn
    const S = p.stand, rise2 = (.66 - p.crouch * .45) * S; r[18].rotation.set(rise2 + p.lookPitch * mix(.5, .25, S), p.lookYaw * mix(.45, .4, S), 0); r[18].position.z = NECK + .045 * S; r[1].position.z = SKULL - NECK + .072 * S; r[1].scale.setScalar(1 + .13 * S);
    r[1].rotation.set(p.lookPitch * mix(.5, .75, S) - (up + rise2 - p.crouch * .25) * .97 + p.mouth * .07, p.lookYaw * mix(.55, .6, S), p.lookYaw * -.12);
    // på marken riktas huvudet i förhållande till marken, inte till den lutande kroppen, så blicken når dit den ska
    if (S > .001) { r[0].updateMatrix(); Q.copy(r[0].quaternion).multiply(r[18].quaternion).invert(); QT.setFromEuler(EU.set(p.lookPitch + p.mouth * .10, p.lookYaw, p.lookYaw * -.10, 'YXZ')); r[1].quaternion.slerp(Q.multiply(QT), S); }
    r[2].rotation.set(-.03 + p.load * -.05 + .10 * p.stand, 0, p.tail);
    r[0].position.set(sway * .012, -down * A * .055 + Math.abs(Math.cos(p.step)) * .012 * p.walk - p.crouch * .10 - .080 * p.stand * (1 - p.crouch * .6) + breathe * .25 * p.stand, 0); r[0].rotation.set(Math.cos(f) * A * .035 + up - p.crouch * .25, sway * .06, sway * .085);
    r[0].updateMatrixWorld(true);
    for (let i = 0; i < BONES; i++) this.mats[i].multiplyMatrices(r[i].matrixWorld, this.rest[i]);
    (this.uni.uFlex.value as THREE.Vector4).set(.13 + .12 * p.load - Math.cos(f) * A * .10 + Math.max(0, -Math.cos(f)) * A * .16, 1, (mix(.9, .1, F) + Math.abs(p.turn) * .5) * (1 - .85 * W), 0);
    const bl = p.time % 4.3; this.uni.uBlink.value = bl < .2 ? Math.sin(Math.PI * bl / .2) : 0;
    this.uni.uSpread.value = 1 - F; this.uni.uLit.value = lit;
  }
}
