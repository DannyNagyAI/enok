import * as THREE from 'three';
import type { Land, Shared } from '../data';
import { direkt, type Steg } from '../jamn';
import { BONES, Build, furMat, skinMat, type Cone, type V3 } from '../rav';

/* Brunbjörn i höstpäls: tung kropp med puckel över bogen, brett huvud, små runda öron, kort svans och hela foten i marken.
   Framåt är -z. Formen är byggd i rävens mått och skalas upp, så att pälsen kan delas. Mankhöjd ungefär en meter. */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const at = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];

/* ben: 0 kors, 1 bringa, 2 hals, 3 huvud, 4 käke, 5-6 öron, 7-9 och 10-12 fram (över, under, tass), 13-15 och 16-18 bak, 19 mage */
export const SIZE = 3.7;
const HEAD: V3 = [0, .284, -.262], NECK: V3 = [0, .254, -.155], HOFT: V3 = [0, .212, .108];
const F: V3[] = [[.054, .236, -.106], [.066, .140, -.078], [.056, .036, -.114]], H: V3[] = [[.050, .220, .110], [.066, .128, .074], [.058, .036, .144]];
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
const BODY: Cone[] = [
  [[0, .230, .104], [0, .228, .036], .080, .078, 0, .05], [[0, .226, .036], [0, .230, -.076], .078, .077, 1, .05], [[0, .306, -.062], [0, .299, -.104], .050, .044, 1, .045],
  [[0, .196, .050], [0, .200, -.036], .066, .062, 19, .05], [[0, .230, -.122], [0, .264, -.214], .060, .050, 2, .045], [[0, .218, -.140], [0, .252, -.212], .045, .042, 2, .04], [[0, .248, .168], [0, .228, .194], .019, .015, 0, .02],
];
for (const [s, f, b] of [[-1, 7, 13], [1, 10, 16]]) {
  BODY.push([at(F[0], s), at(F[1], s), .050, .037, f, .035], [at(F[1], s), at(F[2], s), .035, .0265, f + 1, .016], [at(F[2], s), [F[2][0] * s, .023, F[2][2] - .034], .0255, .0225, f + 2, .012]);
  BODY.push([at(H[0], s), at(H[1], s), .062, .042, b, .035], [at(H[1], s), at(H[2], s), .039, .0255, b + 1, .018], [at(H[2], s), [H[2][0] * s, .022, H[2][2] - .058], .0255, .0225, b + 2, .012]);
}
const SKULL: Cone[] = [
  [h(0, .006, .016), h(0, .006, -.014), .050, .046, 3, .02], [h(0, -.010, -.030), h(0, -.0215, -.111), .0290, .0182, 3, .020], [h(0, -.012, .03), h(0, -.022, .055), .046, .046, 3, .02],
  [h(-.026, -.012, -.004), h(-.030, -.014, .016), .029, .031, 3, .02], [h(.026, -.012, -.004), h(.030, -.014, .016), .029, .031, 3, .02], [h(-.015, .020, -.026), h(-.019, .022, -.012), .014, .017, 3, .014], [h(.015, .020, -.026), h(.019, .022, -.012), .014, .017, 3, .014],
];
const RYGG: V3 = [.092, .050, .026], MORK: V3 = [.034, .020, .013], LJUS: V3 = [.205, .126, .066], NOS: V3 = [.235, .155, .092], EYE: V3 = [.0262, .0078, -.0462], EAR: V3 = [.0420, .044, .010];
const speck = (p: V3) => Math.sin(p[0] * 91 + p[2] * 57) * Math.sin(p[1] * 83 - p[2] * 41) * .5 + Math.sin(p[2] * 143 + p[1] * 71) * .3;

export function* form(): Steg<{ skin: THREE.BufferGeometry; fur: THREE.BufferGeometry }> {
  const B = new Build();
  yield* B.skin(BODY, .0112, (p, n) => {
    const s = speck(p), leg = ss(.175, .105, p[1]), bog = ss(-.01, -.06, p[2]) * ss(-.19, -.13, p[2]) * ss(.24, .32, p[1]);
    let c = mix3(RYGG, LJUS, Math.min(1, bog * .55 + ss(-.16, -.22, p[2]) * .45 + s * .16 * (1 - leg))); c = mix3(c, MORK, Math.max(leg * .92, ss(-.1, -.8, n[1]) * .5));
    let len = mix(.0250, .0085, ss(.175, .070, p[1])) * (1 + bog * .55 + .25 * ss(0, -.8, n[1]) * (1 - leg)); if (p[1] < .03) len = .0055; if (p[1] < .022 && n[1] < -.4) len = .0008; if (p[2] < -.232 && p[1] > .23) len *= .65;
    return { c, len, d: leg > .5 ? [0, -1, .15] : [n[0] * .3, -.45 - .5 * ss(.2, .9, Math.abs(n[0])), .85] };
  });
  yield* B.skin(SKULL, .0058, (p, n) => {
    const x = p[0], y = p[1] - HEAD[1], z = p[2] - HEAD[2], ax = Math.abs(x), muz = ss(-.032, -.056, z), s = speck([p[0] * 2, p[1] * 2, p[2] * 2]), eye = Math.hypot(ax - EYE[0], y - EYE[1], z - EYE[2]);
    let c = mix3(RYGG, LJUS, .42 + .2 * s); c = mix3(c, NOS, muz * .85); c = mix3(c, RYGG, muz * ss(.55, .95, n[1]) * .45); c = mix3(c, MORK, ss(.0165, .0080, eye) * .92); c = mix3(c, MORK, ss(-.119, -.128, z) * .6);
    let len = mix(.0135, .0024, ss(-.018, -.050, z)); len = mix(len, .0230, ss(.022, .044, ax) * ss(-.02, .016, z)); len = mix(len, .024, ss(.022, .05, z)); len *= ss(.0090, .0165, eye) * .97 + .03;
    return { c, len, d: [Math.sign(x) * .4 * ss(.006, .02, ax), -.25, 1] };
  });
  for (const s of [-1, 1]) {
    // små, runda, ludna öron
    const o = B.l.length, E = h(EAR[0] * s, EAR[1], EAR[2]); B.ball(E, [.0212, .0218, .0095], n => n[2] < -.45 && Math.hypot(n[0], n[1]) < .8 ? [.075, .045, .030] : mix3(RYGG, MORK, .35), s < 0 ? 5 : 6, .0090, 0, 14, 12);
    for (let i = o; i < B.l.length; i++) { if (B.n[i * 3 + 2] < -.75) B.l[i] = .0055; B.d[i * 3] = s * .35; B.d[i * 3 + 1] = 1; B.d[i * 3 + 2] = .1; }
    const e = h(EYE[0] * s, EYE[1], EYE[2]), f = new THREE.Vector3(s * .62, .12, -.78).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er), R = .0068;
    B.grid(18, 8, (u, v) => { const a = u * 6.2832, b = v * 1.5, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([e[0] + n.x * R, e[1] + n.y * R, e[2] + n.z * R], [n.x, n.y, n.z], [.060, .026, .010], [3], [1], 0, [Math.sin(b) * Math.cos(a) * .9, Math.sin(b) * Math.sin(a) * .9, 0], 1); }, false);
    // tår och långa klor, fem på varje fot
    for (const [R0, z0, b, l] of [[F[2], F[2][2] - .046, s < 0 ? 9 : 12, .0230], [H[2], H[2][2] - .068, s < 0 ? 15 : 18, .0120]] as [V3, number, number, number][]) for (let i = 0; i < 5; i++) {
      const a = (i - 2) * .0094, z = z0 + Math.abs(i - 2) * .0032; B.ball([R0[0] * s + a, .0125, z], [.0064, .0100, .0110], () => MORK, b, .0030, 0, 8, 7);
      for (let k = 0; k < 7; k++) { const t = k / 6; B.ball([R0[0] * s + a * 1.10, .0152 - t * t * .0108, z - .0080 - t * l * .80], [.0028 * (1 - t * .72), .0036 * (1 - t * .72), l * .19], () => mix3([.10, .072, .046], [.34, .265, .17], t), b, 0, 2, 6, 5); }
    }
  }
  B.ball(h(0, -.0140, -.1245), [.0126, .0096, .0098], n => Math.abs(Math.abs(n[0]) - .5) < .22 && n[1] < .1 && n[2] < -.4 ? [.003, .002, .002] : [.016, .013, .013], 3, 0, 2, 18, 14);
  B.ball(h(0, -.0345, -.075), [.0150, .0072, .0420], () => [.10, .024, .022], 3, 0, 2); B.ball(h(0, -.0410, -.066), [.0168, .0084, .0470], n => mix3(NOS, MORK, ss(-.2, .8, n[1]) * .6), 4, .0040); B.ball(h(0, -.0362, -.072), [.0095, .0038, .0370], () => [.44, .15, .14], 4, 0, 2);
  yield; const skin = B.geo(B.ix); yield; return { skin, fur: B.geo(B.fur) };
}

const res0 = (r: number) => ss(.5, .9, r);
export class Bjorn {
  group = new THREE.Group(); pos = new THREE.Vector3(); yaw = 0; size = SIZE;
  /** meter per sekund */ v = 0; /** 1 = står på bakbenen */ res = 0; /** 1 = nosen i riset */ ata = 0; /** munnen när den pratar */ prat = 0; /** 0 mager, 1 rund inför vintern */ fett = 0; /** vädrar i luften */ nosa = 0; look: THREE.Vector3 | null = null; blund = 0; /** 1 = ligger med hakan på tassarna */ ligg = 0; /** 1 = hoprullad i bädden */ rulla = 0; /** 1 = nere i idet */ set inne(v: number) { this.uni.uInne.value = v; } /** 1 = gnider ryggen mot en stam */ klia = 0;
  onSteg: (x: number, z: number, fram: boolean) => void = () => {};
  private m = Array.from({ length: BONES }, () => new THREE.Matrix4()); private uni: Shared; private fg = new THREE.InstancedBufferGeometry(); private t = 2; private ph = 0; private ned = [true, true, true, true]; private s = { v: 0, res: 0, ata: 0, fett: 0, nosa: 0, ligg: 0, tal: 0, klia: 0, rulla: 0 };
  private pyaw = 0; private rate = 0; private lut = 0; private til = 0; private hy = 0; private hp = 0;
  private M = new THREE.Matrix4(); private T = new THREE.Matrix4(); private B = new THREE.Matrix4(); private e = new THREE.Euler(); private qq = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private d = new THREE.Vector3(); private j = new THREE.Vector3(); private k = new THREE.Vector3(); private mal = new THREE.Vector3();
  constructor(shared: Shared, private land: Land, layers = 16) {
    const g = direkt(form()); this.uni = { ...shared, uPrick: { value: .8 }, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: layers }, uBlink: { value: 0 }, uLock: { value: new THREE.Vector3(.085, .046, .024) }, uCoat: { value: new THREE.Vector4() }, uSnow: { value: 0 }, uFq: { value: 1 }, uFar: { value: 0 }, uInne: { value: 0 }, uLong: { value: 1 }, uDw: { value: 1 } };
    for (const [k, a] of Object.entries(g.fur.attributes)) this.fg.setAttribute(k, a as THREE.BufferAttribute); this.fg.setIndex(g.fur.index); this.fg.instanceCount = layers;
    const skin = new THREE.Mesh(g.skin, skinMat(this.uni)), fur = new THREE.Mesh(this.fg, furMat(this.uni)); for (const m of [skin, fur]) { m.frustumCulled = false; this.group.add(m); } fur.renderOrder = 2;
  }
  set lit(v: number) { this.uni.uLit.value = v; } set snow(v: number) { this.uni.uSnow.value = v; }
  fit(d: number, px: number) { const f = Math.min(1, 1 / (Math.max(.05, d) * px * 1.9 * 430 / this.size)); this.uni.uFq.value = Math.max(.12, Math.pow(1.35, Math.floor(Math.log(f) / Math.log(1.35)))); this.uni.uFar.value = ss(1, .35, f); }
  detail(n: number) { this.uni.uN.value = this.fg.instanceCount = n; }
  private hinge(o: THREE.Matrix4, base: THREE.Matrix4, p: V3, rx: number, ry: number, rz: number) { this.M.makeRotationFromEuler(this.e.set(rx, ry, rz, 'YXZ')); this.M.setPosition(...p); return o.copy(base).multiply(this.M).multiply(this.T.makeTranslation(-p[0], -p[1], -p[2])); }
  private seg(o: THREE.Matrix4, a: V3, b: V3, A: THREE.Vector3, B: THREE.Vector3) { this.c.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); this.d.copy(B).sub(A).normalize(); o.makeRotationFromQuaternion(this.qq.setFromUnitVectors(this.c, this.d)); o.setPosition(A); o.multiply(this.T.makeTranslation(-a[0], -a[1], -a[2])); }
  /** Två leder som når ett mål, och en fot som ligger plant. */
  private ben(i: number, R: V3[], s: number, bas: THREE.Matrix4, mal: THREE.Vector3, boj: V3, fot: number) {
    const r = R.map(v => at(v, s)), A = this.a.set(...r[0]).applyMatrix4(bas), l1 = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1], r[1][2] - r[0][2]), l2 = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1], r[2][2] - r[1][2]);
    const v = this.k.copy(mal).sub(A), d = Math.min((l1 + l2) * .998, Math.max(Math.abs(l1 - l2) + .004, v.length())); v.normalize(); mal.copy(A).addScaledVector(v, d); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const n = this.b.set(boj[0] * s, boj[1], boj[2]); n.addScaledVector(v, -n.dot(v)).normalize(); this.j.copy(A).addScaledVector(v, x).addScaledVector(n, y); this.seg(this.m[i], r[0], r[1], A, this.j); this.seg(this.m[i + 1], r[1], r[2], this.j, mal);
    const f = this.m[i + 2]; f.makeRotationX(fot).setPosition(mal); f.multiply(this.T.makeTranslation(-r[2][0], -r[2][1], -r[2][2]));
  }
  update(dt: number) {
    const S = this.size, L = this.land, P = this.pos, k = this.s, m = this.m, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.t += dt; const t = this.t;
    k.v = damp(k.v, this.v, 7, dt); k.res = damp(k.res, this.res, this.res > k.res ? 3.2 : 4.2, dt); k.ata = damp(k.ata, this.ata, 3.6, dt); k.fett = damp(k.fett, this.fett, 1.2, dt); k.nosa = damp(k.nosa, this.nosa, 4, dt); k.ligg = damp(k.ligg, this.ligg, 2, dt); const lg = ss(0, 1, k.ligg); k.tal = damp(k.tal, this.prat > .04 ? 1 : 0, this.prat > .04 ? 5 : 1.6, dt); k.rulla = damp(k.rulla, this.rulla, 1.3, dt); const ru = ss(0, 1, k.rulla); k.klia = damp(k.klia, this.klia, 4, dt); const kl = k.klia * res0(k.res);
    const v = k.v, res = ss(0, 1, k.res), go = ss(.08, .7, v) * (1 - res), run = ss(2.4, 4.4, v) * (1 - res), st = mix(.66, .42, run), steg = mix(mix(.09, .165, ss(.2, 1.5, v)), .25 + .11 * ss(5, 10, v), run), fq = Math.max(.35, v * st / (S * steg)); if (v > .06) this.ph = (this.ph + fq * dt) % 1; const ph = this.ph, w = ph * 6.2832;
    const wx = (x: number, z: number) => P.x + (x * cs + z * sn) * S, wz = (x: number, z: number) => P.z + (-x * sn + z * cs) * S, g0 = L.ground(P.x, P.z), G = (x: number, z: number) => (L.ground(wx(x, z), wz(x, z)) - g0) / S; P.y = g0;
    const gf = G(0, -.13), gb = G(0, .13); this.lut = damp(this.lut, Math.atan2(gf - gb, .26), 8, dt); this.til = damp(this.til, Math.atan2(G(.06, 0) - G(-.06, 0), .12) * .5, 7, dt);
    const dy = turn(this.yaw - this.pyaw); this.pyaw = this.yaw; this.rate = damp(this.rate, dt > 0 ? Math.max(-4, Math.min(4, dy / dt)) : 0, 6, dt);
    // tyngden: kroppen gungar från sida till sida i varje steg, bogarna rullar
    const vagg = Math.sin(w) * .055 * go * (1 - run), gal = Math.sin(w) * run, bob = Math.abs(Math.sin(w * 2)) * -.004 * go * (1 - run) + gal * .020 + Math.sin(t * 1.9) * .0012, bend = Math.max(-.4, Math.min(.4, this.rate * .16)) + ru * .95;
    const pit = this.lut * (1 - res) + Math.cos(w) * .13 * run + res * 1.20 - k.ata * .17;
    this.B.makeRotationFromEuler(this.e.set(pit, 0, vagg + this.til * (1 - res) - this.rate * Math.min(1, v / 4) * .05 + kl * .07 * Math.sin(t * 2.6), 'YXZ')); this.B.setPosition(vagg * -.16 + kl * .014 * Math.sin(t * 2.6), HOFT[1] + (gf + gb) / 2 * (1 - res) + bob + res * .018 - lg * .118 + kl * (-.020 + .017 * Math.sin(t * 5.2)), HOFT[2] - res * .012); this.B.multiply(this.T.makeTranslation(-HOFT[0], -HOFT[1], -HOFT[2]));
    this.hinge(m[0], this.B, [0, .22, .045], gal * -.20, -bend * .6 - vagg * .8, 0); this.hinge(m[1], this.B, [0, .22, .015], gal * .24 - k.ata * .06, bend * .6 + vagg * .8, vagg * -.6);
    const F0 = 1 + k.fett * .30, an = 1 + Math.sin(t * 1.9) * .010 + (this.ata ? 0 : k.nosa * Math.sin(t * 9) * .008); m[19].copy(m[1]).multiply(this.T.makeTranslation(0, .215, .02)).multiply(this.M.makeScale(F0 * an, 1 + k.fett * .26, 1 + k.fett * .08)).multiply(this.T.makeTranslation(0, -.215, -.02));
    for (const i of [0, 1]) m[i].multiply(this.T.makeTranslation(0, .22, 0)).multiply(this.M.makeScale(1 + k.fett * (i ? .13 : .17), 1 + k.fett * .06, 1)).multiply(this.T.makeTranslation(0, -.22, 0));
    // huvudet hålls stadigt i världen medan kroppen rör sig
    let ty = bend * 1.3, tp = -.16 + run * .06 - go * .06; if (this.look) { this.a.copy(this.look).sub(P); this.a.y -= 1.05; const lx = this.a.x * cs - this.a.z * sn, lz = this.a.x * sn + this.a.z * cs; ty = Math.max(-1.05, Math.min(1.05, Math.atan2(-lx, -lz))); tp = Math.max(-.8, Math.min(.5, Math.atan2(this.a.y, Math.hypot(lx, lz)))); }
    if (k.nosa > .01) { ty += Math.sin(t * .9) * .55 * k.nosa; tp += (.30 + Math.sin(t * 7.5) * .035) * k.nosa; } tp = mix(tp, .02 + Math.sin(t * 1.1) * .012, lg); tp = mix(tp, -1.02 + Math.sin(t * 2.6) * .07, k.ata); ty += Math.sin(t * 1.1) * .30 * k.ata; /* när den pratar nickar och vickar huvudet i takt med orden */ tp += k.tal * (Math.sin(t * 2.7) * .055 + this.prat * .05) + kl * (.34 + Math.sin(t * 2.6) * .08); ty += k.tal * Math.sin(t * 1.35) * .10 + kl * Math.sin(t * 1.3) * .22;
    this.hy = damp(this.hy, ty, 4.5, dt); this.hp = damp(this.hp, tp, 5, dt);
    this.hinge(m[2], m[1], NECK, (this.hp - pit) * .5 * (1 - k.ata) - k.ata * 1.02 + res * .10 - lg * .62 - go * .05 + Math.sin(w * 2) * .03 * go, this.hy * .5, 0);
    this.b.set(...HEAD).applyMatrix4(m[2]); m[3].makeRotationFromEuler(this.e.set(this.hp + this.prat * .06, this.hy, this.hy * -.14 + vagg * .5 + k.tal * Math.sin(t * 1.9) * .085, 'YXZ')); m[3].setPosition(this.b); m[3].multiply(this.M.makeScale(1.04, 1.04, 1.04)).multiply(this.T.makeTranslation(-HEAD[0], -HEAD[1], -HEAD[2]));
    this.hinge(m[4], m[3], h(0, -.022, -.018), -this.prat * .30 - k.ata * (.10 + .10 * Math.sin(t * 9)), 0, k.ata * Math.sin(t * 4.5) * .05);
    for (const i of [0, 1]) { const s = i ? 1 : -1; this.hinge(m[5 + i], m[3], h(EAR[0] * s, EAR[1] - .012, EAR[2]), run * .5 + Math.max(0, Math.sin(t * .7 + i * 2.1) - .95) * 7 * Math.sin(t * 34) - k.tal * .16 * Math.max(0, Math.sin(t * 2.7 + i)), -s * .15, -s * (.10 + run * .2)); }
    // fyra tunga steg: bak, fram på samma sida, sedan den andra sidan
    const reach = v * st / fq / S, OF = [mix(.25, .42, run), mix(.75, .56, run), 0, mix(.5, .13, run)];
    for (let i = 0; i < 4; i++) {
      const fr = i < 2, s = i % 2 ? 1 : -1, R = fr ? F : H, p = (ph + OF[i]) % 1, sw = p >= st, u = sw ? (p - st) / (1 - st) : p / st, uu = u * u * (3 - 2 * u), upp = sw ? Math.sin(u * Math.PI) * mix(.030, .052, run) * go : 0;
      const z = R[2][2] + (fr ? 0 : -.012) + (sw ? mix(.5, -.5, uu) : u - .5) * reach * go - (fr ? 0 : res * .012), x = R[2][0] * s * (fr ? 1 - .22 * go : 1 - .12 * go), M = this.mal.set(x, G(x, z) + R[2][1] + upp, z);
      if (lg > .01) { this.d.set(s * (fr ? .040 : .092), G(x, z) + .030, fr ? -.235 : .035); if (ru > .01) { const a = (fr ? 1 : -1) * bend * .6, z0 = this.d.z - .03, x0 = this.d.x * (1 - .25 * ru); this.d.x = x0 * Math.cos(a) + z0 * Math.sin(a); this.d.z = .03 - x0 * Math.sin(a) + z0 * Math.cos(a); } M.lerp(this.d, lg); } const satt = !sw && v > .1; if (satt && !this.ned[i]) this.onSteg(wx(x, z - .03), wz(x, z - .03), fr); this.ned[i] = satt; let fot = sw ? -Math.sin(u * Math.PI) * (fr ? .75 : .55) * go : -ss(.72, 1, u) * .40 * go; fot += this.lut * .8;
      if (fr && res > .01) { this.d.set(s * (.064 + kl * .008), .150 + Math.sin(t * 1.7 + i) * .004 + k.tal * s * .012 * Math.sin(t * 2.2), .004 + kl * .012 * Math.sin(t * 5.2 + i * 2)).applyMatrix4(m[1]); M.lerp(this.d, ss(.05, .6, res)); fot = mix(fot, -.40, res); }
      if (lg > .01) fot = mix(fot, 0, lg); this.ben(fr ? 7 + (i % 2) * 3 : 13 + (i % 2) * 3, R, s, fr ? m[1] : m[0], M, fr ? [.25, .1, 1] : [.35, .1, -1], fot);
    }
    const g = this.group; g.position.copy(P); g.rotation.set(0, this.yaw, 0); g.scale.setScalar(S); g.updateMatrixWorld(true);
    const bl = t % 4.3; this.uni.uBlink.value = Math.max(this.blund, bl < .18 ? Math.sin(Math.PI * bl / .18) : 0);
  }
  huvud(o: THREE.Vector3) { return o.set(...HEAD).applyMatrix4(this.m[3]).applyMatrix4(this.group.matrixWorld); }
  nosen(o: THREE.Vector3) { return o.set(0, HEAD[1] - .02, HEAD[2] - .130).applyMatrix4(this.m[3]).applyMatrix4(this.group.matrixWorld); }
}
