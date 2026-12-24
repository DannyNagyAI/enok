import * as THREE from 'three';
import type { Shared } from '../data';
import { direkt, type Steg } from '../jamn';
import { mat } from './ljus';
import { BONES, Build, furMat, skinMat, type Cone, type V3 } from '../rav';

/* Ekorre i höstpäls. Framåt är -z och marken, grenen eller stammen är y = 0, hur ekorren än är vänd i världen.
   Mått efter Artfakta: kropp 19-28 cm, svans 14-24 cm. */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/* ben: 0 kors, 1 bringa, 2 huvud, 3 käke, 4-7 framben (över, under), 8-13 bakben (lår, skenben, fot), 14-15 öron, 16-22 svans */
const SEG = .057, NT = 7, at = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];
const ROD: V3 = [.400, .118, .026], MORK: V3 = [.200, .052, .018], VIT: V3 = [.62, .54, .45], SVART: V3 = [.020, .014, .012];
/** Samma skelett för båda djuren. dz är hur mycket längre kroppen är. */
type Art = { mard: boolean; dz: number; size: number; rygg: V3; mork: V3; ljus: V3; ben: V3; svans: number[]; ludd: number };
export const EKORRE: Art = { mard: false, dz: 0, size: .56, rygg: ROD, mork: MORK, ljus: VIT, ben: ROD, svans: [.013, .025, .032, .035, .035, .033, .027, .014], ludd: .046 };
/* Mård efter Artfakta: kropp 36-56 cm, svans 17-28 cm, varmt brun, mörkare ben, stor gul halsfläck, ganska runda stora öron, mörk nos. */
export const MARD: Art = { mard: true, dz: .100, size: 1.02, rygg: [.098, .050, .026], mork: [.044, .022, .013], ljus: [.68, .45, .19], ben: [.030, .016, .010], svans: [.012, .017, .020, .021, .021, .020, .017, .010], ludd: .034 };
function matt(A: Art) {
const D = A.dz, F: V3[] = [[.034, .112, -.074 - D], [.042, .064, -.046 - D], [.036, .014, -.088 - D]];
const H: V3[] = [[.036, .112, .080], [.060, .066, .030], [.052, .030, .098], [.050, .008, .028]];
const TAIL: V3 = [0, .136, .146], /* mitt i halsens ände, så att huvudet alltid täcker halsen när det vrids */ NECK: V3 = [0, .172, -.134 - D], HEAD: V3 = [0, .184, -.150 - D];
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
const q = A.mard ? .84 : 1, BODY: Cone[] = [[[0, .116, .095], [0, .130, .020], .058 * q, .058 * q, 0, .04], [[0, .130, .020], [0, .126, -.066 - D], .057 * q, .047, 1, .04], [[0, .134, -.080 - D], [0, .170, -.128 - D], .041, A.mard ? .034 : .030, 1, .03]];
const LIMB: Cone[] = []; for (const s of [-1, 1]) {
  const f = s < 0 ? 4 : 6, b = s < 0 ? 8 : 11;
  BODY.push([at(F[0], s), at(F[1], s), .024, .015, f, .018]); LIMB.push([at(F[1], s), at(F[2], s), .0135, .0088, f + 1, .008], [at(F[2], s), [F[2][0] * s, .009, F[2][2] - .022], .0098, .0085, f + 1, .008]);
  BODY.push([at(H[0], s), at(H[1], s), .040, .023, b, .024]); LIMB.push([at(H[1], s), at(H[2], s), .0190, .0100, b + 1, .010], [at(H[2], s), at(H[3], s), .0105, .0092, b + 2, .008]);
}
const SKULL: Cone[] = A.mard ? [[h(0, .002, .012), h(0, .001, -.022), .039, .031, 2, .02], [h(0, -.006, -.026), h(0, -.015, -.070), .025, .0125, 2, .02], [h(-.016, -.012, -.010), h(-.012, -.016, -.036), .021, .015, 2, .014], [h(.016, -.012, -.010), h(.012, -.016, -.036), .021, .015, 2, .014]] : [[h(0, .002, .012), h(0, .000, -.020), .038, .034, 2, .02], [h(0, -.010, -.030), h(0, -.018, -.058), .023, .0135, 2, .016], [h(-.018, -.014, -.012), h(-.015, -.018, -.030), .021, .017, 2, .014], [h(.018, -.014, -.012), h(.015, -.018, -.030), .021, .017, 2, .014]];
const KARNA = A.svans, TAILS: Cone[] = Array.from({ length: NT }, (_, i): Cone => [[0, TAIL[1], TAIL[2] + i * SEG], [0, TAIL[1], TAIL[2] + (i + 1) * SEG], KARNA[i], KARNA[i + 1], 16 + i, .012]);
const EYE: V3 = h(A.mard ? .0285 : .0300, .0070, A.mard ? -.0290 : -.0240);
return { D, F, H, TAIL, NECK, HEAD, h, BODY, LIMB, SKULL, TAILS, EYE }; }
const speck = (p: V3) => Math.sin(p[0] * 91 + p[2] * 57) * Math.sin(p[1] * 83 - p[2] * 41) * .5 + Math.sin(p[2] * 143 + p[1] * 71) * .3;

function* form(A: Art): Steg<{ skin: THREE.BufferGeometry; fur: THREE.BufferGeometry }> {
  const B = new Build(), { D, F, H, TAIL, HEAD, h, BODY, LIMB, SKULL, TAILS, EYE } = matt(A), ROD = A.rygg, MORK = A.mork, VIT = A.ljus, M = A.mard;
  yield* B.skin(BODY, .0098, (p, n) => {
    const s = speck(p), ax = Math.abs(p[0]), z = p[2] > 0 ? p[2] : Math.min(0, p[2] + D); let c = mix3(ROD, MORK, ss(.150, .185, p[1] + s * .008) * .6);
    if (M) { const hals = ss(-.045, -.075, z + s * .006) * ss(.150, .132, p[1] - ss(-.08, -.13, z) * .016) * ss(.044, .032, ax + s * .004); c = mix3(mix3(ROD, A.ben, ss(.095, .070, p[1])), VIT, hals * .95); return { c, len: mix(.021, .015, ss(.09, .06, p[1])) * mix(.45, 1, ss(-.135, -.075, z)), d: [p[0] * 2, -.25, .9] }; }
    const mage = ss(.108, .086, p[1] - ss(-.02, -.09, p[2]) * .030 + s * .005) * ss(mix(.052, .036, ss(-.01, -.03, p[2])), mix(.036, .026, ss(-.01, -.03, p[2])), ax + s * .003) + ss(-.095, -.125, p[2]) * ss(.150, .130, p[1]) * ss(.030, .020, ax); c = mix3(c, VIT, Math.min(1, mage) * .95); // vit mage och bringa
    const len = mix(.020, .013, ss(.09, .06, p[1])) * mix(.40, 1, ss(-.135, -.075, p[2]));
    return { c, len, d: [p[0] * 2, -.25 - .4 * ss(.3, .9, Math.abs(n[0])), .9] };
  }, .012);
  yield* B.skin(LIMB, .0064, (p, n) => { const f = ss(.030, .012, p[1]); return { c: M ? A.ben : mix3(ROD, MORK, .25 + f * .35), len: n[1] < -.4 && p[1] < .012 ? .0008 : mix(.0095, .0042, f), d: [0, -.7, -.2] }; });
  yield* B.skin(SKULL, .0056, p => {
    const x = p[0], y = p[1] - HEAD[1], z = p[2] - HEAD[2], ax = Math.abs(x), s = speck([p[0] * 2, p[1] * 2, p[2] * 2]); let c = mix3(ROD, MORK, ss(.012, .036, y + s * .003) * .5);
    c = mix3(c, VIT, ss(-.016, -.026, y - ss(-.03, -.06, z) * .004 + s * .002) * (M ? .95 * ss(-.046, -.022, z) : .95)); const e = Math.hypot(ax - EYE[0], p[1] - EYE[1], p[2] - EYE[2]); if (!M) c = mix3(c, [.52, .30, .16], ss(.0215, .0165, e) * .75); c = mix3(c, SVART, ss(.0135, .0115, e));
    c = mix3(c, MORK, ss(-.046, -.062, z) * ss(-.022, -.010, y) * .5); let len = mix(.0110, .0030, ss(-.012, -.044, z)); len *= ss(.0125, .0190, e) * .95 + .05;
    return { c, len, d: [Math.sign(x) * .3 * ss(.006, .02, ax), -.12, 1] };
  });
  const t0 = B.p.length / 3; yield* B.skin(TAILS, .0092, p => { const t = (p[2] - TAIL[2]) / (SEG * NT), s = speck(p); return { c: mix3(ROD, MORK, .18 + .22 * s + .25 * ss(.7, 1, t)), len: mix(.014, A.ludd, ss(0, .26, t)), d: [p[0] * 34, 0, .95] }; }, .004);
  // mjuka övergångar mellan svansens leder, så att pälsen aldrig delar sig i ränder
  for (let i = t0; i < B.p.length / 3; i++) { const u = Math.max(0, Math.min(NT - 1.001, (B.p[i * 3 + 2] - TAIL[2]) / SEG - .5)), k = Math.floor(u), f = u - k, w = f * f * (3 - 2 * f), root = B.p[i * 3 + 2] < TAIL[2] ? 1 : 0; B.b.splice(i * 4, 4, root ? 0 : 16 + k, 16 + Math.min(NT - 1, k + 1), 0, 0); B.w.splice(i * 4, 4, root ? 1 : 1 - w, root ? 0 : w, 0, 0); }
  for (const s of [-1, 1]) {
    // öron med tofs: pälsen växer rakt upp och blir längst i toppen
    const o = B.l.length, E = h(.0215 * s, .046, .010); if (M) E.splice(0, 3, ...h(.0290 * s, .034, .006)); B.ball(E, M ? [.0190, .0190, .0070] : [.0110, .0230, .0060], n => n[2] < -.35 ? M ? [.30, .20, .11] : [.30, .16, .10] : MORK, s < 0 ? 14 : 15, .006, 0, 12, 12);
    for (let i = o; i < B.l.length; i++) { const t = ss(-.2, 1, (B.p[i * 3 + 1] - E[1]) / .023); B.l[i] = B.n[i * 3 + 2] < -.5 ? .002 : M ? .006 : mix(.005, .034, t * t); B.d[i * 3] = s * .20; B.d[i * 3 + 1] = 1; B.d[i * 3 + 2] = .22; }
    const f = new THREE.Vector3(s * .86, .20, -.47).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er), R = M ? .0098 : .0118;
    B.grid(20, 9, (u, v) => { const a = u * 6.2832, b = v * 1.6, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([EYE[0] * s + n.x * R, EYE[1] + n.y * R, EYE[2] + n.z * R], [n.x, n.y, n.z], [.030, .013, .007], [2], [1], 0, [Math.sin(b) * Math.cos(a) * .86, Math.sin(b) * Math.sin(a) * .86, 0], 1); }, false);
    // tår och klor
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .0056; B.ball([F[2][0] * s + a, .006, F[2][2] - .032 + Math.abs(a) * .5], [.0030, .0034, .0085], () => MORK, s < 0 ? 5 : 7, 0, 0, 7, 6); B.ball([F[2][0] * s + a * 1.15, .004, F[2][2] - .041 + Math.abs(a) * .5], [.0011, .0016, .0046], () => SVART, s < 0 ? 5 : 7, 0, 2, 6, 5); }
    for (let i = 0; i < 5; i++) { const a = (i - 2) * .0050; B.ball([H[3][0] * s + a, .006, H[3][2] - .010 + Math.abs(a) * .8], [.0030, .0034, .0100], () => MORK, s < 0 ? 10 : 13, 0, 0, 7, 6); B.ball([H[3][0] * s + a * 1.1, .004, H[3][2] - .021 + Math.abs(a) * .8], [.0011, .0016, .0046], () => SVART, s < 0 ? 10 : 13, 0, 2, 6, 5); }
    for (let i = 0; i < 5; i++) { const q0 = h(s * .011, -.016 + (i % 3) * .003, -.054 + (i >> 1) * .004), d = new THREE.Vector3(s, .22 - (i % 3) * .24, .05 + (i >> 1) * .3).normalize(), l = .046, w = .0005, q = (t: number, y: number) => B.vert([q0[0] + d.x * l * t, q0[1] + d.y * l * t - t * t * .008 + y, q0[2] + d.z * l * t], [0, 1, 0], [.05, .03, .02], [2], [1], 0, [0, 0, 0], 0), a = q(0, w), b = q(0, -w), c = q(.55, w * .7), e = q(.55, -w * .7), g = q(1, 0); B.tri(a, b, c, false); B.tri(b, e, c, false); B.tri(c, e, g, false); }
  }
  B.ball(h(0, M ? -.0120 : -.0150, M ? -.0835 : -.0725), [M ? .0080 : .0062, .0050, .0045], () => M ? [.030, .016, .014] : [.075, .030, .026], 2, 0, 2); B.ball(h(0, -.0270, -.0460), [.0100, .0050, .0200], () => [.10, .028, .024], 2, 0, 0); /* mörkt gap bakom hakan */ B.ball(h(0, -.0300, -.0460), [.0105, .0062, .0240], () => M ? MORK : VIT, 3, .003);
  yield; const skin = B.geo(B.ix); return { skin, fur: B.geo(B.fur) };
}

export type Lage = 'gren' | 'stam' | 'mark' | 'luft';
export class Ekorre {
  group = new THREE.Group(); pos = new THREE.Vector3(); /** vart kroppen vill vara vänd */ q = new THREE.Quaternion(); size: number; private A: ReturnType<typeof matt>; /** stampar i barken, 0 till 1 */ stamp = 0;
  /** meter per sekund längs underlaget */ v = 0; luft = 0; /** 0 i avstampet, 1 i landningen */ fas = 0; sit = 0; ata = 0; /** munnen när den pratar, 0 till 1 */ prat = 0; huk = 0; /** i boet, med svansen rullad runt kroppen */ kura = 0; /** hur kröklig marken är: 1/radie */ rund = 0; look: THREE.Vector3 | null = null; stadig = 0; svang = 0; /** håller upp ett fynd i tassarna, 0 till 1 */ hall = 0; private hk = 0;
  onSteg: () => void = () => {};
  private m = Array.from({ length: BONES }, () => new THREE.Matrix4()); private uni: Shared; private fg = new THREE.InstancedBufferGeometry(); private t = 3; private ph = 0; private ned = false;
  private s = { v: 0, luft: 0, sit: 0, ata: 0, huk: 0, sv: 0 }; private ty = new Array<number>(NT).fill(0); private tp = new Array<number>(NT).fill(-.2); private hy = 0; private hp = 0; private nasta = 0; private ry = 0; private rp = 0;
  private M = new THREE.Matrix4(); private T = new THREE.Matrix4(); private B = new THREE.Matrix4(); private e = new THREE.Euler(); private qq = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private d = new THREE.Vector3(); private j = new THREE.Vector3(); private k = new THREE.Vector3();
  constructor(shared: Shared, layers = 18, art = EKORRE) {
    this.size = art.size; this.A = matt(art); const g = direkt(form(art)); this.uni = { ...shared, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: layers }, uBlink: { value: 0 }, uCoat: { value: new THREE.Vector4(.20, 0, 0, 0) }, uSnow: { value: 0 }, uFq: { value: 1 }, uFar: { value: 0 }, uInne: { value: .34 }, uLong: { value: 1 }, uDw: { value: this.size } };
    for (const [k, a] of Object.entries(g.fur.attributes)) this.fg.setAttribute(k, a as THREE.BufferAttribute); this.fg.setIndex(g.fur.index); this.fg.instanceCount = layers;
    const skin = new THREE.Mesh(g.skin, skinMat(this.uni)), fur = new THREE.Mesh(this.fg, furMat(this.uni)); for (const m of [skin, fur]) { m.frustumCulled = false; this.group.add(m); } fur.renderOrder = 2; this.group.matrixAutoUpdate = false;
    const p: number[] = [], n: number[] = [], ix: number[] = [], q = new THREE.Vector3(); for (let i = 0; i < 46; i++) { const u = i / 45, a = i * 2.4, r = .0145 * Math.sin(Math.PI * Math.pow(u, .62) * .94 + .10), y = (u - .5) * .052, b = p.length / 3; for (const [da, up, ut] of [[-.55, -.004, .8], [.55, -.004, .8], [0, .0055, 1.45]]) { p.push(Math.cos(a + da) * r * ut, y + up, Math.sin(a + da) * r * ut); q.set(Math.cos(a + da), .5, Math.sin(a + da)).normalize(); n.push(q.x, q.y, q.z); } ix.push(b, b + 2, b + 1); }
    const kg = new THREE.BufferGeometry(); kg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); kg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); kg.setIndex(ix); this.kotte = new THREE.Mesh(kg, mat({ ...shared, uLit: this.uni.uLit }, 'varying vec3 vN, vW; varying float vR; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix)*normal; vR = length(position.xz)/.02; gl_Position = projectionMatrix*viewMatrix*w; }', 'uniform float uLit; varying vec3 vN, vW; varying float vR; void main(){ vec3 n = normalize(vN); gl_FragColor = vec4(finish(mix(vec3(.05,.028,.018),vec3(.36,.19,.085),vR)*(SUNC*uLit*(max(dot(n,uSun),0.)*.8+.2)+skyig(.5+.5*n.y,.7)*1.3)),1.); }', { side: THREE.DoubleSide })); this.kotte.frustumCulled = false; this.group.add(this.kotte); this.kotte.matrixAutoUpdate = false;
  }
  private kotte: THREE.Mesh;
  set lit(v: number) { this.uni.uLit.value = v; }
  fit(d: number, px: number) { const f = Math.min(1, 1 / (Math.max(.05, d) * px * 1.9 * 430 / this.size)); this.uni.uFq.value = Math.max(.12, Math.pow(1.35, Math.floor(Math.log(f) / Math.log(1.35)))); this.uni.uFar.value = ss(1, .35, f); }
  detail(n: number) { this.uni.uN.value = this.fg.instanceCount = n; }
  private hinge(o: THREE.Matrix4, base: THREE.Matrix4, p: V3, rx: number, ry: number, rz: number) { this.M.makeRotationFromEuler(this.e.set(rx, ry, rz, 'YXZ')); this.M.setPosition(...p); return o.copy(base).multiply(this.M).multiply(this.T.makeTranslation(-p[0], -p[1], -p[2])); }
  private seg(o: THREE.Matrix4, a: V3, b: V3, A: THREE.Vector3, B: THREE.Vector3) { this.c.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); this.d.copy(B).sub(A).normalize(); o.makeRotationFromQuaternion(this.qq.setFromUnitVectors(this.c, this.d)); o.setPosition(A); o.multiply(this.T.makeTranslation(-a[0], -a[1], -a[2])); }
  /** Två leder som når ett mål. böj: åt vilket håll leden pekar. */
  private ben(i: number, R: V3[], s: number, bas: THREE.Matrix4, mal: THREE.Vector3, boj: V3) {
    const r = R.map(v => at(v, s)), A = this.a.set(...r[0]).applyMatrix4(bas), l1 = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1], r[1][2] - r[0][2]), l2 = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1], r[2][2] - r[1][2]);
    const v = this.k.copy(mal).sub(A), d = Math.min(l1 + l2 - .001, Math.max(Math.abs(l1 - l2) + .004, v.length())); v.normalize(); mal.copy(A).addScaledVector(v, d); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const n = this.b.set(boj[0] * s, boj[1], boj[2]); n.addScaledVector(v, -n.dot(v)).normalize(); this.j.copy(A).addScaledVector(v, x).addScaledVector(n, y); this.seg(this.m[i], r[0], r[1], A, this.j); this.seg(this.m[i + 1], r[1], r[2], this.j, mal);
  }
  update(dt: number) {
    const { D, F, H, TAIL, NECK, h } = this.A, k = this.s, m = this.m, S = this.size; this.t += dt; const t = this.t; k.v = damp(k.v, this.v, 14, dt); k.luft = damp(k.luft, this.luft, 16, dt); k.sit = damp(k.sit, this.sit, 8, dt); k.ata = damp(k.ata, this.ata, 8, dt); k.huk = damp(k.huk, this.huk, 20, dt); k.sv = damp(k.sv, this.svang, 7, dt); this.hk = damp(this.hk, this.hall * k.sit, 9, dt);
    const v = k.v, L = k.luft, go = ss(.03, .35, v) * (1 - L), run = ss(.7, 1.8, v) * (1 - L), fq = mix(2.6, 4.3, ss(.4, 3.4, v)); if (v > .03 && L < .5) this.ph = (this.ph + fq * dt) % 1; const c = this.ph * 6.2832, sit = k.sit * (1 - go) * (1 - L), br = Math.sin(t * 7) * .0012;
    const ut = ss(0, .22, this.fas) * ss(1, .72, this.fas), land = ss(.62, .95, this.fas); // sträckt i luften, tar emot med framtassarna
    // skutt: ryggen kröker sig och sträcks
    const flex = Math.sin(c) * run, bob = (Math.sin(c + 1.2) * .022 + .008) * run + Math.abs(Math.sin(c * 2)) * .006 * go * (1 - run) + br, pit = Math.cos(c + 1.2) * .16 * run + sit * 1.02 - k.huk * .06 + L * mix(.10, -.12, this.fas);
    const mard = D > 0; this.B.makeRotationFromEuler(this.e.set(pit, 0, k.sv * .16 * (1 - sit), 'YXZ')); this.B.setPosition(0, .100 + bob - k.huk * .040 - sit * .036 + L * .012, .085 - sit * .010); this.B.multiply(this.T.makeTranslation(0, -.100, -.085));
    this.hinge(m[0], this.B, [0, .13, .03], flex * -.34 - k.huk * .22 + ut * L * .12, -k.sv * .25, 0); this.hinge(m[1], this.B, [0, .13, .01], flex * .26 + sit * .10 + ut * L * .10, k.sv * .30, 0);
    // huvudet: rycker till i små snabba kast när ekorren sitter still, som riktiga ekorrar
    if ((this.nasta -= dt) < 0) { this.nasta = .35 + Math.random() * 1.3; this.ry = (Math.random() - .5) * 1.5; this.rp = (Math.random() - .4) * .5; }
    let ty = this.ry * (1 - go) * (1 - L) * (1 - k.ata), tp = this.rp * (1 - go) * (1 - L) * (1 - k.ata) - .04; if (this.look) { this.a.copy(this.look).sub(this.pos).applyQuaternion(this.qq.copy(this.group.quaternion).invert()); this.a.y -= .16 * S; ty = Math.max(-1.1, Math.min(1.1, Math.atan2(-this.a.x, -this.a.z))); tp = Math.max(-.7, Math.min(.8, Math.atan2(this.a.y, Math.hypot(this.a.x, this.a.z)))); } ty += k.sv * .4;
    this.hy = damp(this.hy, ty, 17, dt); this.hp = damp(this.hp, tp, 17, dt); const nib = k.ata * Math.sin(t * 34) * .04;
    this.hinge(m[2], m[1], NECK, this.hp - pit * .85 - flex * .18 - sit * .10 + nib - k.ata * .46 + this.prat * .05, this.hy, this.hy * -.15); this.hinge(m[3], m[2], h(0, -.022, -.020), -k.ata * (.14 + .14 * Math.sin(t * 34)) - this.prat * .30, 0, 0);
    for (const i of [0, 1]) { const s = i ? 1 : -1; this.hinge(m[14 + i], m[2], h(.0215 * s, .026, .010), .10 + run * .35 + L * .45 + Math.max(0, Math.sin(t * .9 + i * 2) - .95) * 6 * Math.sin(t * 50), 0, -s * (.10 + run * .1)); }
    const y0 = (x: number) => -Math.min(.05, x * x * .5 * this.rund * S), rf = .085 * go * mix(.6, 1.15, run), rh = .090 * go * mix(.6, 1.2, run), M = this.j2;
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, p = c + 2.5 + i * mix(Math.PI, .45, run), fz = -Math.cos(p) * rf, up = Math.max(0, Math.sin(p)) * .040 * go; M.set(F[2][0] * s * (1 + k.huk * .3), .014 + up + y0(F[2][0]), F[2][2] + fz + k.huk * .01);
      if (sit > .01) { /* framför bröstet i vila, vid munnen när den äter */ this.d.set(s * .016, .057, -.090 - D + Math.sin(t * 34 + i) * .002).applyMatrix4(m[1]); /* nära bröstet, så att armbågen hänger och axeln ligger still: huvudet böjs ner till tassarna */ this.k.set(s * .018, .041 + br * 2 - this.hk * .010, -.078 - D + this.hk * .020).applyMatrix4(m[1]).lerp(this.d, k.ata).lerp(M, 1 - ss(.1, .8, sit)); M.copy(this.k); }
      if (L > .01) { this.d.set(s * mix(.060, .040, land), mix(.118, .060, land), mix(-.205, -.185, land) - D); M.lerp(this.d, L); } this.ben(4 + i * 2, F, s, m[1], M.clone(), [mix(.4, .22, sit), -.1, 1]);
      const p2 = c + i * mix(Math.PI, .35, run), hz = -Math.cos(p2) * rh, u2 = Math.max(0, Math.sin(p2)) * .036 * go; M.set(H[2][0] * s, .030 + u2 * 1.2 + y0(H[2][0]), H[2][2] + hz - sit * .012 - k.huk * .012);
      if (L > .01) { this.d.set(s * mix(.062, .050, land), mix(.088, .045, land), mix(.250, .085, land)); M.lerp(this.d, L); } const an = M.clone(); this.ben(8 + i * 3, H, s, m[0], an, [.45, .2, -1]);
      const f = m[10 + i * 3]; this.M.makeRotationFromEuler(this.e.set(-u2 * 14 - L * mix(2.3, .3, land), -s * .10, 0, 'YXZ')); f.copy(this.M).setPosition(an); f.multiply(this.T.makeTranslation(-H[2][0] * s, -H[2][1], -H[2][2]));
    }
    // svansen: varje led följer den förra, lite efter. Upprätt i vila, vågar i språng, rak och bred i luften
    const flick = this.stamp * 5.5 * Math.sin(t * 30) + Math.max(0, Math.sin(t * 1.1) - .82) * 5 * Math.sin(t * 26) * (1 - go) * (1 - L);
    const p0 = mix(mix(mard ? .30 : -1.30, mard ? -.05 : -.34, go), -.10 - .30 * land, L) - sit * (mard ? 1.05 : .95) + k.huk * .5 + flex * .18, T0 = -k.sv * .8; this.tp[0] = damp(this.tp[0], p0, 13, dt); this.ty[0] = damp(this.ty[0], T0, 11, dt);
    for (let i = 1; i < NT; i++) { const u = i / (NT - 1), vila = mard ? [.04, .02, -.04, -.08, -.10, -.10][i - 1] ?? 0 : [-.10, -.16, -.10, .10, .42, .62][i - 1] ?? 0, spr = Math.sin(c - i * .85) * .17 * run + .02; this.tp[i] = damp(this.tp[i], mix(mix(vila + flick * .10 * u, spr, go), (i > 4 ? .06 : -.03) + Math.sin(t * 9 - i) * .04 - land * .10, L), 13 - i, dt); this.ty[i] = damp(this.ty[i], this.ty[i - 1] * .72 + Math.sin(t * 1.9 - i * .7) * .03, 12, dt); }
    let bas = m[0]; for (let i = 0; i < NT; i++) { const K = this.kura; this.hinge(m[16 + i], bas, [0, TAIL[1], TAIL[2] + i * SEG], mix(this.tp[i], i ? 0 : -.1, K), mix(this.ty[i], i ? .62 : 1.0, K), 0); bas = m[16 + i]; }
    const ned = Math.sin(c) > 0; if (ned !== this.ned) { this.ned = ned; if (go > .6 && ned) this.onSteg(); }
    const vis = k.ata * sit; this.kotte.visible = vis > .3; if (this.kotte.visible) { this.M.makeRotationFromEuler(this.e.set(.35, t * 1.4, 1.35, 'ZYX')); this.M.scale(this.c.setScalar(ss(.3, .7, vis))); this.a.set(-F[2][0], .004, F[2][2] - .034).applyMatrix4(m[5]); this.b.set(F[2][0], .004, F[2][2] - .034).applyMatrix4(m[7]); this.M.setPosition(this.a.add(this.b).multiplyScalar(.5)); this.kotte.matrix.copy(this.M); /* mellan tassarna */ }
    const g = this.group; g.position.copy(this.pos); g.quaternion.slerp(this.q, 1 - Math.exp(-(L > .5 ? 9 : 15) * dt)); g.scale.setScalar(S); g.updateMatrix(); g.updateMatrixWorld(true);
    const b = t % 3.7; this.uni.uBlink.value = b < .12 ? Math.sin(Math.PI * b / .12) : 0;
  }
  private j2 = new THREE.Vector3();
  /** Där ekorren håller något i munnen. */
  munnen(o: THREE.Matrix4) { const { h } = this.A; o.copy(this.m[2]).multiply(this.T.makeTranslation(...h(0, -.029, -.070))); if (this.hk > .001) { /* mellan tassarna */ const F = this.A.F[2]; this.a.set(-F[0], .002, F[2] - .036).applyMatrix4(this.m[5]); this.b.set(F[0], .002, F[2] - .036).applyMatrix4(this.m[7]); this.a.add(this.b).multiplyScalar(.5); this.a.y -= .012; this.b.setFromMatrixPosition(o).lerp(this.a, this.hk); o.setPosition(this.b); } return o.premultiply(this.group.matrixWorld).scale(this.c.setScalar((.78 - .06 * this.hk) / this.size)); }
}

