import * as THREE from 'three';
import type { Shared } from '../data';
import { COMMON } from '../glsl';
import { direkt, type Steg } from '../jamn';
import { BONES, Build, type Cone, furMat, skinMat, type V3 } from '../rav';
import { damp, LJUS, mix, ss, turn } from './ljus';

/* Uttern: lång, smidig kropp, korta ben med simhud, tjock svans och ett platt, brett huvud med morrhår.
   Ryggraden har fem leder och svansen fem, så att den kan skjuta rygg, kana och simma i vågor. Framåt är -z. */
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const at = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];
export const HEAD: V3 = [0, .204, -.322], STORLEK = 1.12; const RY = .163, TAIL: V3 = [0, .154, .228], TS = .093;
const F: V3[] = [[.046, .148, -.172], [.066, .086, -.142], [.060, .024, -.168]], H: V3[] = [[.050, .150, .185], [.076, .092, .146], [.066, .026, .206]];
/* ben: 0 kors, 20, 19, 21, 1 bringa, 2 hals, 3 huvud, 4 käke, 5-6 öron, 7-9/10-12 fram, 13-15/16-18 bak, 22-26 svans */
const BODY: Cone[] = [
  [[0, .158, .212], [0, RY, .150], .049, .061, 0, .005], [[0, RY, .150], [0, RY + .003, .050], .061, .066, 20, .005], [[0, RY + .003, .050], [0, RY + .002, -.050], .066, .064, 19, .005], [[0, RY + .002, -.050], [0, RY, -.150], .064, .062, 21, .005], [[0, RY, -.150], [0, .166, -.215], .062, .054, 1, .005],
  [[0, .168, -.215], [0, .194, -.296], .054, .047, 2, .005],
];
for (let i = 0; i < 5; i++) { const r = [.044, .039, .032, .025, .017, .008]; BODY.push([[0, TAIL[1], TAIL[2] + i * TS - .012], [0, TAIL[1], TAIL[2] + (i + 1) * TS], r[i], r[i + 1], 22 + i, i ? .004 : .02]); }
for (const [s, f, b] of [[-1, 7, 13], [1, 10, 16]]) {
  BODY.push([at(F[0], s), at(F[1], s), .034, .023, f, .022], [at(F[1], s), at(F[2], s), .022, .0165, f + 1, .010], [at(F[2], s), [F[2][0] * s, .014, F[2][2] - .026], .0155, .0135, f + 2, .008]);
  BODY.push([at(H[0], s), at(H[1], s), .043, .028, b, .024], [at(H[1], s), at(H[2], s), .026, .0170, b + 1, .012], [at(H[2], s), [H[2][0] * s, .014, H[2][2] - .046], .0165, .0140, b + 2, .008]);
}
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
const SKULL: Cone[] = [
  [h(-.013, .000, .022), h(-.010, .001, -.018), .037, .033, 3, .03], [h(.013, .000, .022), h(.010, .001, -.018), .037, .033, 3, .03], [h(0, -.008, .03), h(0, -.018, .055), .045, .046, 3, .02],
  [h(-.0135, -.0135, -.052), h(-.0150, -.0145, -.042), .0190, .0205, 3, .016], [h(.0135, -.0135, -.052), h(.0150, -.0145, -.042), .0190, .0205, 3, .016], [h(0, -.004, -.030), h(0, -.0060, -.060), .0215, .0145, 3, .016],
  [h(-.028, -.012, .006), h(-.026, -.012, -.012), .022, .020, 3, .014], [h(.028, -.012, .006), h(.026, -.012, -.012), .022, .020, 3, .014],
];
const RYGG: V3 = [.098, .055, .031], MORK: V3 = [.052, .030, .019], LJUS_: V3 = [.350, .262, .180], EYE: V3 = [.0236, .0165, -.0415], EAR: V3 = [.0435, .0190, .011];
const speck = (p: V3) => Math.sin(p[0] * 91 + p[2] * 57) * Math.sin(p[1] * 83 - p[2] * 41) * .5 + Math.sin(p[2] * 143 + p[1] * 71) * .3;
let klar: { skin: THREE.BufferGeometry; fur: THREE.BufferGeometry } | null = null;
export function* form(): Steg<NonNullable<typeof klar>> {
  if (klar) return klar; const B = new Build();
  yield* B.skin(BODY, .0095, (p, n) => {
    const s = speck(p), leg = ss(.105, .060, p[1]), sv = ss(.24, .34, p[2]), hals = ss(-.17, -.24, p[2]), bug = ss(-.25, -.80, n[1]) * (1 - leg);
    let c = mix3(RYGG, MORK, .25 + .25 * s + sv * .35); c = mix3(c, mix3(RYGG, LJUS_, .55), bug * .75 * (1 - sv)); c = mix3(c, LJUS_, hals * ss(.15, -.55, n[1]) * .95); c = mix3(c, MORK, leg * .7);
    let len = mix(.0125, .0060, Math.max(leg, sv * .5)); if (p[1] < .022) len = .0022; if (p[1] < .013 && n[1] < -.4) len = .0006; return { c, len, d: leg > .5 ? [0, -1, .2] : [n[0] * .2, -.25, 1] };
  });
  yield* B.skin(SKULL, .0050, p => {
    const y = p[1] - HEAD[1], z = p[2] - HEAD[2], ax = Math.abs(p[0]), muz = ss(-.030, -.050, z), s = speck([p[0] * 2, p[1] * 2, p[2] * 2]), low = ss(.002, -.014, y + s * .003 - (z + .03) * .10), eye = Math.hypot(ax - EYE[0], y - EYE[1], z - EYE[2]);
    let c = mix3(RYGG, MORK, .20 + .2 * s); c = mix3(c, LJUS_, low * .97); c = mix3(c, mix3(RYGG, LJUS_, .3), muz * (1 - low) * .5); c = mix3(c, MORK, ss(.0165, .0100, eye) * .85);
    let len = mix(.0078, .0026, ss(-.012, -.042, z)); len = mix(len, .0120, ss(.024, .052, z)); len *= ss(.0100, .0160, eye) * .96 + .04; return { c, len, d: [Math.sign(p[0]) * .3 * ss(.006, .02, ax), -.2, 1] };
  });
  for (const s of [-1, 1]) {
    B.ball(h(EAR[0] * s, EAR[1], EAR[2]), [.0075, .0125, .0100], n => n[2] < -.3 ? [.090, .050, .034] : mix3(RYGG, MORK, .3), s < 0 ? 5 : 6, .0030, 0, 12, 10);
    const e = h(EYE[0] * s, EYE[1], EYE[2]), f = new THREE.Vector3(s * .56, .38, -.74).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er), R = .0084;
    B.grid(18, 8, (u, v) => { const a = u * 6.2832, b = v * 1.5, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([e[0] + n.x * R, e[1] + n.y * R, e[2] + n.z * R], [n.x, n.y, n.z], [.050, .024, .010], [3], [1], 0, [Math.sin(b) * Math.cos(a) * .9, Math.sin(b) * Math.sin(a) * .9, 0], 1); }, false);
    /* simhud: tår som strålar ut, med hud emellan */
    for (const [R0, z0, b, l, w] of [[F[2], F[2][2] - .034, s < 0 ? 9 : 12, .010, .0066], [H[2], H[2][2] - .056, s < 0 ? 15 : 18, .013, .0085]] as [V3, number, number, number, number][]) { const x0 = R0[0] * s; for (let i = 0; i < 5; i++) { const q = i - 2; B.ball([x0 + q * w, .0085, z0 + Math.abs(q) * .0040 - l * .4], [.0038, .0058, .0085], () => MORK, b, .0016, 0, 8, 6); } B.ball([x0, .0062, z0], [w * 2.45, .0030, .0130], () => [.115, .072, .056], b, 0, 0, 12, 6); }
    /* morrhår */ for (let i = 0; i < 9; i++) { const o = h(s * (.0225 + (i % 3) * .0022), -.0110 - Math.floor(i / 3) * .0046, -.0580 + (i % 3) * .0062), a = .25 + (i % 3) * .28, l = .052 + (i * 7 % 5) * .005, dy = -.10 - Math.floor(i / 3) * .16, v: number[] = []; for (let k = 0; k < 4; k++) { const u = k / 3, g = u * u * .016; for (const w of k < 3 ? [-1, 1] : [0]) v.push(B.vert([o[0] + s * Math.cos(a) * l * u, o[1] + dy * l * u - g + w * .00055 * (1 - u * .6), o[2] - Math.sin(a) * l * .35 * u + u * u * .012], [s * .3, .9, -.2], [1.1, 1.0, .85], [3], [1], 0, [0, 0, 1], 0)); } for (let k = 0; k < 2; k++) { const e = k * 2; B.tri(v[e], v[e + 1], v[e + 2], false); B.tri(v[e + 1], v[e + 3], v[e + 2], false); } B.tri(v[4], v[5], v[6], false); }
  }
  B.ball(h(0, -.0040, -.0725), [.0115, .0072, .0058], n => Math.abs(Math.abs(n[0]) - .55) < .20 && n[1] < .2 && n[2] < -.4 ? [.003, .002, .002] : [.020, .014, .014], 3, 0, 2, 16, 12);
  B.ball(h(0, -.0290, -.044), [.0140, .0050, .0260], () => [.10, .024, .022], 3, 0, 2); B.ball(h(0, -.0335, -.036), [.0175, .0072, .0300], () => LJUS_, 4, .0030); B.ball(h(0, -.0300, -.042), [.0080, .0028, .0230], () => [.46, .16, .15], 4, 0, 2);
  yield; const skin = B.geo(B.ix); yield; return klar = { skin, fur: B.geo(B.fur) };
}

export class Utter {
  group = new THREE.Group(); pos = new THREE.Vector3(); yaw = 0; /** markens riktning uppåt */ upp = new THREE.Vector3(0, 1, 0);
  /** m/s */ v = 0; /** 1 = på mage */ kana = 0; /** 1 = i luften */ luft = 0; /** kullerbytta kring kroppens längd, i radianer */ rulla = 0; /** lutning i sidled */ luta = 0; /** 1 = simmar */ sim = 0; /** näsan upp eller ner i vattnet */ pitch = 0; /** 1 = äter fisk på isen */ ata = 0; /** 1 = reser sig och spanar */ res = 0; gap = 0; /** -1 till 1: ligger hoprullad */ krok = 0; look: THREE.Vector3 | null = null; blund = 0;
  onSteg: (x: number, z: number, fram: boolean) => void = () => {};
  mark: ((x: number, z: number) => number) | null = null;
  private m = Array.from({ length: BONES }, () => new THREE.Matrix4()); private uni: Shared; private fg = new THREE.InstancedBufferGeometry(); private t = Math.random() * 9; private ph = 0; private simf = 0; private ned = [true, true, true, true];
  private s = { v: 0, kana: 0, luft: 0, sim: 0, ata: 0, res: 0, gap: 0, luta: 0 }; private kr = 0; private pyaw = 0; private ppit = 0; private rate = 0; private prate = 0; private hy = 0; private hp = 0; private ty = [0, 0, 0, 0, 0]; private tp = [0, 0, 0, 0, 0];
  private M = new THREE.Matrix4(); private T = new THREE.Matrix4(); private B = new THREE.Matrix4(); private e = new THREE.Euler(); private qq = new THREE.Quaternion(); private qi = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private d = new THREE.Vector3(); private j = new THREE.Vector3(); private k = new THREE.Vector3(); private mal = new THREE.Vector3(); private X = new THREE.Vector3(); private Z = new THREE.Vector3(); private U = new THREE.Vector3(0, 1, 0);
  constructor(shared: Shared, layers = 14, public size = STORLEK) {
    const g = direkt(form()); this.uni = { ...shared, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: layers }, uBlink: { value: 0 }, uLock: { value: new THREE.Vector3(.07, .04, .022) }, uCoat: { value: new THREE.Vector4() }, uSnow: { value: 0 }, uFq: { value: 1 }, uFar: { value: 0 }, uInne: { value: 0 }, uLong: { value: 1 }, uDw: { value: .6 }, uUnder: { value: 0 } };
    for (const [k, a] of Object.entries(g.fur.attributes)) this.fg.setAttribute(k, a as THREE.BufferAttribute); this.fg.setIndex(g.fur.index); this.fg.instanceCount = layers;
    /* samma päls som de andra djuren, men med vinterljuset och vattnets ljus */ const byt = (m: THREE.ShaderMaterial) => { m.vertexShader = m.vertexShader.replace(COMMON, LJUS + 'uniform float uUnder;').replace('vS = shade(wn,v,h);', 'vS = uUnder > .5 ? undl(w.xyz,wn)*(1.7+.9*h)+vec3(.24,.40,.36)*(.8+.2*wn.y) : shade(wn,v,h)+vec3(.24,.23,.29)*(.75-.25*wn.y); vP = w.xyz;').replace('varying vec3 vS;', 'varying vec3 vS, vP;'); m.fragmentShader = m.fragmentShader.replace(COMMON, LJUS + 'uniform float uUnder;').replace('finish(haze(c,vW))', 'finish(uUnder > .5 ? vatten(c,vW) : dis(c,vW))').replace('varying vec3 vS, vC, vO;', 'varying vec3 vS, vC, vO, vP;').replace('(.76+.38*cl)', '(.93+.12*cl)').replace('mix(.40,.72,uFar)', 'mix(.62,.84,uFar)').replace('(.86+.28*cl)', '(.95+.10*cl)').replace('finish(c*vS)', 'finish(uUnder > .5 ? vatten(c*vS,vP) : c*vS)').replace('vec3 L = SUNC*uLit*d+', 'vec3 L = uUnder > .5 ? undl(vW,n)*1.8 : SUNC*uLit*d+'); return m; };
    const skin = new THREE.Mesh(g.skin, byt(skinMat(this.uni))), fur = new THREE.Mesh(this.fg, byt(furMat(this.uni))); for (const m of [skin, fur]) { m.frustumCulled = false; this.group.add(m); } fur.renderOrder = 3; skin.renderOrder = 3; this.group.matrixAutoUpdate = false;
  }
  set lit(v: number) { this.uni.uLit.value = v; } set snow(v: number) { this.uni.uSnow.value = v; } /** 0 torr, 1 blöt: pälsen ligger platt */ set blot(v: number) { this.uni.uLong.value = 1 - v * .52; this.uni.uDw.value = .6 * (1 - v); } set under(v: boolean) { this.uni.uUnder.value = v ? 1 : 0; }
  fit(d: number, px: number) { const f = Math.min(1, 1 / (Math.max(.05, d) * px * 1.9 * 430 / this.size)); this.uni.uFq.value = Math.max(.12, Math.pow(1.35, Math.floor(Math.log(f) / Math.log(1.35)))); this.uni.uFar.value = ss(1, .35, f); }
  detail(n: number) { this.uni.uN.value = this.fg.instanceCount = n; }
  private hinge(o: THREE.Matrix4, base: THREE.Matrix4, p: V3, rx: number, ry: number, rz: number) { this.M.makeRotationFromEuler(this.e.set(rx, ry, rz, 'YXZ')); this.M.setPosition(...p); return o.copy(base).multiply(this.M).multiply(this.T.makeTranslation(-p[0], -p[1], -p[2])); }
  private seg(o: THREE.Matrix4, a: V3, b: V3, A: THREE.Vector3, B: THREE.Vector3) { this.c.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); this.d.copy(B).sub(A).normalize(); o.makeRotationFromQuaternion(this.qq.setFromUnitVectors(this.c, this.d)); o.setPosition(A); o.multiply(this.T.makeTranslation(-a[0], -a[1], -a[2])); }
  private ben(i: number, R: V3[], s: number, bas: THREE.Matrix4, mal: THREE.Vector3, boj: V3, fot: number) {
    const r = R.map(v => at(v, s)), A = this.a.set(...r[0]).applyMatrix4(bas), l1 = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1], r[1][2] - r[0][2]), l2 = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1], r[2][2] - r[1][2]);
    const v = this.k.copy(mal).sub(A), d = Math.min((l1 + l2) * .998, Math.max(Math.abs(l1 - l2) + .004, v.length())); v.normalize(); mal.copy(A).addScaledVector(v, d); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const n = this.b.set(boj[0] * s, boj[1], boj[2]).transformDirection(bas); n.addScaledVector(v, -n.dot(v)).normalize(); this.j.copy(A).addScaledVector(v, x).addScaledVector(n, y); this.seg(this.m[i], r[0], r[1], A, this.j); this.seg(this.m[i + 1], r[1], r[2], this.j, mal);
    /* foten följer kroppen och viks bakåt när uttern ligger */ const f = this.m[i + 2]; f.extractRotation(bas).multiply(this.M.makeRotationX(fot)).setPosition(mal); f.multiply(this.T.makeTranslation(-r[2][0], -r[2][1], -r[2][2]));
  }
  update(dt: number) {
    const S = this.size, k = this.s, m = this.m, P = this.pos; this.t += dt; const t = this.t; k.v = damp(k.v, this.v, 8, dt); k.kana = damp(k.kana, this.kana, this.kana > k.kana ? 9 : 6, dt); k.luft = damp(k.luft, this.luft, 10, dt); k.sim = damp(k.sim, this.sim, 7, dt); k.ata = damp(k.ata, this.ata, 3, dt); k.res = damp(k.res, this.res, 3.4, dt); k.gap = damp(k.gap, this.gap, 14, dt); k.luta = damp(k.luta, this.luta, 6, dt);
    const lg = ss(0, 1, Math.max(k.kana, k.sim, k.ata)), sim = k.sim, res = ss(0, 1, k.res) * (1 - lg), v = k.v, go = ss(.06, .5, v) * (1 - lg) * (1 - res), run = ss(1.1, 2.6, v) * (1 - lg);
    const dy = turn(this.yaw - this.pyaw); this.pyaw = this.yaw; this.rate = damp(this.rate, dt > 0 ? Math.max(-4, Math.min(4, dy / dt)) : 0, 7, dt); const dp = this.pitch - this.ppit; this.ppit = this.pitch; this.prate = damp(this.prate, dt > 0 ? Math.max(-3, Math.min(3, dp / dt)) : 0, 7, dt);
    const st = mix(.62, .40, run), steg = mix(.10, .30 + .05 * ss(3, 6, v), run), fq = Math.max(.4, v * st / (S * steg)); if (v > .05 && lg < .9) this.ph = (this.ph + fq * dt) % 1; const ph = this.ph, w = ph * 6.2832; this.simf = (this.simf + dt * (3.2 + v * 2.3)) % 6.2832; const sw = this.simf;
    // hela kroppens läge: på marken efter snön, i vattnet efter näsan
    const g = this.group; this.U.lerp(this.upp, 1 - Math.exp(-12 * dt)).normalize(); this.a.copy(this.U).lerp(this.b.set(0, 1, 0), sim).normalize(); this.Z.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.X.crossVectors(this.a, this.Z).normalize(); this.Z.crossVectors(this.X, this.a); this.M.makeBasis(this.X, this.a, this.Z); g.quaternion.setFromRotationMatrix(this.M); if (Math.abs(this.pitch) > 1e-3) g.quaternion.multiply(this.qq.setFromAxisAngle(this.b.set(1, 0, 0), this.pitch)); g.position.copy(P); g.scale.setScalar(S); g.updateMatrix(); g.updateMatrixWorld(true);
    // ryggraden
    const bob = Math.sin(w - .6) * .016 * run + Math.abs(Math.sin(w)) * .004 * go * (1 - run) + Math.sin(t * 2.1) * .0010, ligg = lg * (RY - .0665) * (1 - sim), bend = Math.max(-1, Math.min(1, this.rate * .30)) * (1 - .5 * k.ata) + (this.kr = damp(this.kr, this.krok, 1.6, dt)) * 1.25, rull = this.rulla + k.luta, cy = mix(RY, RY, lg);
    this.B.makeRotationFromEuler(this.e.set(res * 1.12 + run * Math.cos(w) * .12, 0, Math.sin(w) * .05 * go * (1 - run) + rull, 'YXZ')); this.B.setPosition(0, cy - ligg + bob - res * .005, res * .10); this.B.multiply(this.T.makeTranslation(0, -cy, 0));
    const bug = Math.max(.0, Math.sin(w + 1.1)) * .34 * run - run * .06 + (1 - lg) * (1 - res) * .05, V = (i: number) => sim * Math.sin(sw - i * .85) * (.10 + .035 * i) + sim * this.prate * (i < 2.5 ? .10 : -.12), sprall = k.luft * k.kana * -.13, upp = k.ata * .16 + k.kana * (1 - k.luft) * .035 - res * .12;
    m[19].copy(this.B); const a1 = -bug + V(2) + upp - sprall, a2 = -bug * .8 + V(1) + upp - sprall, b1 = bug - V(3) + sprall * -1 + res * .22, b2 = bug * .9 - V(4) - sprall + res * .30;
    this.hinge(m[21], m[19], [0, RY, -.05], a1, bend * .26, 0); this.hinge(m[1], m[21], [0, RY, -.15], a2, bend * .26, 0); this.hinge(m[20], m[19], [0, RY, .05], b1, -bend * .24, 0); this.hinge(m[0], m[20], [0, RY, .15], b2, -bend * .24, 0);
    // huvudet ser åt sitt håll medan kroppen arbetar
    let hy = bend * .9, hp = k.kana * .10 + run * .02 - sim * .02 + k.luft * .1; if (this.look) { this.a.copy(this.look).sub(P).applyQuaternion(this.qi.copy(g.quaternion).invert()); this.a.y -= .2 * S; hy = Math.max(-1.25, Math.min(1.25, Math.atan2(-this.a.x, -this.a.z))); hp = Math.max(-.7, Math.min(.65, Math.atan2(this.a.y, Math.hypot(this.a.x, this.a.z)))); }
    if (k.ata > .01) { hp = mix(hp, -.34 + Math.sin(t * 7) * .06, k.ata * (1 - this.lyft)); } this.hy = damp(this.hy, hy, 6, dt); this.hp = damp(this.hp, hp, 7, dt); const ack = a1 + a2 + res * 1.12 + run * Math.cos(w) * .12, nr = -rull * .75 * (1 - ss(.7, 1.4, Math.abs(this.rulla)));
    this.hinge(m[2], m[1], [0, .168, -.215], (this.hp - ack) * .5, this.hy * .5, nr * .5); this.hinge(m[3], m[2], [0, .196, -.292], (this.hp - ack) * .5, this.hy * .5, nr * .5 + Math.sin(t * .6) * .03);
    const tugg = k.ata * (1 - this.lyft) * (.5 + .5 * Math.sin(t * 13)) * .20; this.hinge(m[4], m[3], h(0, -.022, -.008), -k.gap * .42 - tugg, 0, 0); for (const i of [0, 1]) this.hinge(m[5 + i], m[3], h(EAR[0] * (i ? 1 : -1), EAR[1], EAR[2]), 0, 0, (i ? -1 : 1) * (sim * .7 + Math.max(0, Math.sin(t * .8 + i * 2) - .96) * 9 * Math.sin(t * 36)));
    // svansen släpar efter, styr i kanan och slår i vattnet
    let ob: THREE.Matrix4 = m[0]; const dragX = k.kana * (1 - k.luft); for (let i = 0; i < 5; i++) { const y = -bend * (.20 + .05 * i) - k.luta * .16 + Math.sin(t * 1.3 - i * .6) * .05 * (1 - sim) + Math.sin(w - i * .7) * .05 * go, p = sim * -Math.sin(sw - (5 + i) * .85) * (.24 + .03 * i) + (1 - sim) * ((1 - lg) * (i === 0 ? .26 + bug * .5 : -.07) + Math.sin(w - i * .8) * .10 * run + dragX * (i === 0 ? .04 : .012) + k.luft * -.12 + res * (i < 2 ? -.62 : -.10)); this.ty[i] = damp(this.ty[i], y, 9 - i, dt); this.tp[i] = damp(this.tp[i], p, sim > .5 ? 18 : 9 - i, dt); this.hinge(m[22 + i], ob, [0, TAIL[1], TAIL[2] + i * TS - (i ? 0 : .012)], this.tp[i], this.ty[i], 0); ob = m[22 + i]; }
    // benen: går, skuttar, eller ligger bakåt längs sidorna
    const reach = v * st / fq / S, OF = [mix(.25, .50, run), mix(.75, .60, run), 0, mix(.5, .10, run)], G = (x: number, z: number) => { if (!this.mark || lg > .95) return 0; this.b.set(x, 0, z).applyMatrix4(g.matrixWorld); return (this.mark(this.b.x, this.b.z) - this.b.y) / S * this.U.y; };
    for (let i = 0; i < 4; i++) {
      const fr = i < 2, s = i % 2 ? 1 : -1, R = fr ? F : H, p = (ph + OF[i]) % 1, sv = p >= st, u = sv ? (p - st) / (1 - st) : p / st, uu = u * u * (3 - 2 * u), lyft = sv ? Math.sin(u * Math.PI) * mix(.026, .055, run) * go : 0, z = R[2][2] + (sv ? mix(.5, -.5, uu) : u - .5) * reach * go - run * (fr ? .02 : .03) + (fr ? 0 : res * .03), x = R[2][0] * s, gy = G(x, z), M = this.mal.set(x, gy + R[2][1] + lyft, z);
      const satt = !sv && v > .1 && lg < .4; if (satt && !this.ned[i]) { this.b.set(x, 0, z).applyMatrix4(g.matrixWorld); this.onSteg(this.b.x, this.b.z, fr); } this.ned[i] = satt; let fot = sv ? -Math.sin(u * Math.PI) * .7 * go : -ss(.75, 1, u) * .35 * go; const bas = fr ? m[1] : m[0];
      if (lg > .01) { /* i vattnet trampar fötterna, höger och vänster om vartannat, och simhuden spänns i varje tag */ const pt = Math.sin(sw * .8 + (fr ? 1.2 : 0) + (s > 0 ? Math.PI : 0)), pd = sim * pt; if (fr) this.d.set(s * (.084 + .010 * sim), .116 - .046 * sim + pd * .020, -.050 - .085 * sim + pd * .045); else this.d.set(s * (.078 + .034 * sim), .128 - .050 * sim + pd * .030, .325 - .045 * sim + pd * .050); this.d.applyMatrix4(bas); if (k.ata > .01 && fr) { this.b.set(s * .036, .034 + this.lyft * .02, -.292); this.d.lerp(this.b, k.ata); } M.lerp(this.d, lg); fot = mix(fot, fr ? mix(mix(-2.5, -1.75 + pt * .45, sim), -.1, k.ata) : mix(-2.75, -2.05 + pt * .55, sim), lg); if (k.luft > .02 && k.kana > .3 && fr) { this.b.set(s * .12, .13, -.215).applyMatrix4(bas); M.lerp(this.b, k.luft * k.kana * .9); fot = mix(fot, -.9, k.luft * k.kana); } }
      if (res > .01 && fr) { this.d.set(s * .050, .060, -.235).applyMatrix4(m[1]); M.lerp(this.d, res); fot = mix(fot, -1.2, res); } if (!fr && res > .01) fot = mix(fot, -1.12, res); this.ben(fr ? 7 + (i % 2) * 3 : 13 + (i % 2) * 3, R, s, bas, M, fr ? [.35, .1, 1] : [.45, .15, -1], fot); if (sim > .01) { const f = m[(fr ? 7 : 13) + (i % 2) * 3 + 2], q = 1 + sim * (fr ? .25 : .55), c = R[2]; f.multiply(this.T.makeTranslation(c[0] * s, c[1], c[2])).multiply(this.M.makeScale(q, 1, mix(1, q, .6))).multiply(this.T.makeTranslation(-c[0] * s, -c[1], -c[2])); }
    }
    const bl = t % 3.9; this.uni.uBlink.value = Math.max(this.blund, bl < .16 ? Math.sin(Math.PI * bl / .16) : 0);
  }
  /** när den äter: huvudet uppe och ser sig om */ lyft = 0;
  /** munnen, där fisken sitter */ mun(o: THREE.Matrix4) { return o.copy(this.group.matrixWorld).multiply(this.m[3]).multiply(this.T.makeTranslation(0, HEAD[1] - .026, HEAD[2] - .058)); }
  huvud(o: THREE.Vector3) { return o.set(...HEAD).applyMatrix4(this.m[3]).applyMatrix4(this.group.matrixWorld); }
}
