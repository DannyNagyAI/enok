import * as THREE from 'three';
import type { Shared } from './data';
import { direkt, type Steg } from './jamn';
import { BONES, Build, furMat, skinMat, type Cone, type V3 } from './rav';

/* Fjällämmel på nära håll. Modellen byggs tre gånger för stor, så att pälsen får samma finhet som rävens. Framåt är -z.
   Mått och teckning efter Artfakta: 13 till 15 cm, svart hjässa och nacke, smal svart ryggstrimma, gulbrun, ljus undersida. */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ben: 0 bak, 1 fram, 2 huvud, 3 käke, 4-5 framtassar, 6-7 baktassar, 8-9 öron */
const CHEST: V3 = [0, .100, -.02], NECK: V3 = [0, .104, -.100], FF: V3 = [.050, .012, -.098], HF: V3 = [.062, .012, .080];
const BODY: Cone[] = [[[0, .098, .105], [0, .108, .02], .083, .090, 0, .05], [[0, .108, .02], [0, .104, -.075], .090, .076, 1, .05], [[0, .090, .17], [0, .088, .215], .018, .010, 0, .02]];
const LIMB: Cone[] = []; for (const s of [-1, 1]) {
  const a = s < 0 ? 4 : 5, b = s < 0 ? 6 : 7;
  LIMB.push([[s * .046, .062, -.080], [s * FF[0], .022, -.094], .024, .013, a, .014], [[s * FF[0], .012, -.094], [s * (FF[0] + .004), .009, -.124], .0125, .0095, a, .010]);
  LIMB.push([[s * .056, .070, .080], [s * HF[0], .024, .086], .036, .016, b, .014], [[s * HF[0], .012, .088], [s * (HF[0] + .005), .009, .040], .0135, .0105, b, .010]);
}
const SKULL: Cone[] = [[[0, .106, -.098], [0, .101, -.140], .066, .051, 2, .03], [[0, .096, -.146], [0, .0895, -.1800], .039, .0175, 2, .026], [[-.034, .083, -.126], [-.023, .079, -.152], .034, .0215, 2, .022], [[.034, .083, -.126], [.023, .079, -.152], .034, .0215, 2, .022]];
const EYE: V3 = [.0420, .1125, -.1515], EAR: V3 = [.0540, .1500, -.0980];
const GUL: V3 = [.42, .215, .050], ROST: V3 = [.285, .118, .028], SVART: V3 = [.020, .015, .013], LJUS: V3 = [.50, .405, .255], ROSA: V3 = [.33, .17, .125];
const speck = (p: V3) => Math.sin(p[0] * 71 + p[2] * 47) * Math.sin(p[1] * 63 - p[2] * 31) * .5 + Math.sin(p[2] * 113 + p[0] * 61) * .3;

const made = new Map<number, { skin: THREE.BufferGeometry; fur: THREE.BufferGeometry }>();
/** grov: 1 för den man spelar, större för ungarna */
export function* form(grov: number): Steg<{ skin: THREE.BufferGeometry; fur: THREE.BufferGeometry }> {
  const old = made.get(grov); if (old) return old; const B = new Build();
  yield* B.skin(BODY, .0112 * grov, (p, n) => {
    const s = speck(p), ax = Math.abs(p[0]); let c = mix3(ROST, GUL, ss(.16, .085, p[1] + s * .018)); c = mix3(c, ROST, ss(.10, .19, p[2]) * .55); // mörkare rygg och bak, gula sidor
    c = mix3(c, LJUS, ss(.075, .030, p[1] + s * .01));
    const nape = ss(-.005, -.050, p[2] + s * .012) * ss(.082, .058, ax + s * .008) * ss(.118, .150, p[1]), stripe = ss(.021, .008, ax + s * .006) * ss(.150, .172, p[1]) * ss(.19, .13, p[2]); c = mix3(c, SVART, Math.max(nape, stripe * .85) * .96);
    let len = mix(.032, .024, ss(.05, .02, p[1])); if (p[2] > .165) len = .024; len *= mix(.35, 1, ss(-.130, -.075, p[2]));
    if (p[2] > .175) return { c: mix3(ROST, SVART, .35), len, d: [0, -1, .35] };
    return { c, len, d: [p[0] * 1.2, -.30 - .35 * ss(.3, .9, Math.abs(n[0])), .9] };
  }, .016);
  yield* B.skin(SKULL, .0076 * grov, p => {
    const s = speck([p[0] * 1.7, p[1] * 1.7, p[2] * 1.7]), ax = Math.abs(p[0]), y = p[1] + s * .005; let c = mix3(GUL, ROST, .12);
    const crown = ss(.104, .121, y + ax * -.16) * ss(-.196, -.178, p[2]); c = mix3(c, SVART, crown * .97); c = mix3(c, [.56, .33, .085], ss(.030, .044, ax) * ss(-.150, -.128, p[2]) * ss(.120, .108, y) * ss(.074, .086, y) * .85); // svart hjässa, gul kind
    c = mix3(c, LJUS, ss(.080, .064, y)); c = mix3(c, mix3(ROST, SVART, .45), ss(-.160, -.190, p[2]) * ss(.088, .100, y) * .32);
    const e = Math.hypot(ax - EYE[0], (p[1] - EYE[1]) * 1.1, p[2] - EYE[2]); c = mix3(c, SVART, ss(.0215, .0145, e) * .85);
    let len = mix(.021, .0045, ss(-.128, -.172, p[2])); len = mix(len, .026, ss(.028, .050, ax) * ss(-.150, -.115, p[2])); len *= ss(.0165, .030, e) * .93 + .07;
    len *= mix(1, .35, ss(.034, .018, Math.hypot(ax - EAR[0], p[1] - EAR[1], p[2] - EAR[2] + .008))); len *= mix(.3, 1, ss(.012, .030, Math.hypot(ax, p[1] - .0945, p[2] + .1985))); return { c, len, d: [Math.sign(p[0]) * .45 * ss(.01, .04, ax), -.18, 1] };
  }, .010);
  yield* B.skin(LIMB, .0062 * grov, (p, n) => { const f = ss(.034, .020, p[1]); return { c: mix3(mix3(GUL, ROST, .4), mix3(ROSA, ROST, .35), f), len: f > .6 ? (n[1] < -.3 ? .0008 : .0030) : mix(.004, .014, ss(.03, .06, p[1])), d: [0, -.6, -.5] }; });
  for (const s of [-1, 1]) {
    B.ball([EAR[0] * s, EAR[1], EAR[2]], [.0185, .0205, .0070], n => n[2] < -.35 && Math.hypot(n[0], n[1]) < .82 ? [.36, .20, .14] : mix3(ROST, SVART, .35), s < 0 ? 8 : 9, .0032, 0, 16, 12);
    const f = new THREE.Vector3(s * .78, .16, -.60).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er), R = .0148;
    B.grid(20, 9, (u, v) => { const a = u * 6.2832, b = v * 1.5, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([EYE[0] * s + n.x * R, EYE[1] + n.y * R, EYE[2] + n.z * R], [n.x, n.y, n.z], [.050, .024, .012], [2], [1], 0, [Math.sin(b) * Math.cos(a) * .92, Math.sin(b) * Math.sin(a) * .92, 0], 1); }, false);
    // morrhår
    for (let i = 0; i < 6; i++) { const o: V3 = [s * (.017 + i % 2 * .004), .083 + (i % 3) * .004, -.178 + (i >> 1) * .005], d = new THREE.Vector3(s * 1, .25 - (i % 3) * .28, -.15 + (i >> 1) * .38).normalize(), l = .058 + (i % 3) * .012, k: V3 = [.20, .16, .12], w = .0006; const q = (t: number, y: number) => B.vert([o[0] + d.x * l * t, o[1] + d.y * l * t - t * t * .010 + y, o[2] + d.z * l * t], [0, 1, 0], k, [2], [1], 0, [0, 0, 0], 0); const a = q(0, w), b = q(0, -w), c = q(.55, w * .7), e = q(.55, -w * .7), g = q(1, 0); B.tri(a, b, c, false); B.tri(b, e, c, false); B.tri(c, e, g, false); }
  }
  B.ball([0, .0945, -.2015], [.0076, .0060, .0062], () => [.045, .022, .020], 2, 0, 2);
  B.ball([0, .0755, -.1700], [.0070, .0050, .0120], () => [.13, .035, .032], 2, 0, 2);
  for (const s of [-1, 1]) B.ball([s * .0024, .0765, -.1862], [.0023, .0052, .0018], () => [.62, .52, .32], 2, 0, 0, 8, 6);
  B.ball([0, .0700, -.1600], [.0115, .0072, .0210], n => mix3(LJUS, ROST, ss(0, 1, n[1]) * .3), 3, .004);
  yield; const skin = B.geo(B.ix); yield; const g = { skin, fur: B.geo(B.fur) }; made.set(grov, g); return g;
}

export class Lemming {
  group = new THREE.Group(); pos = new THREE.Vector3(); yaw = 0; /** meter per sekund */ v = 0;
  /** sitter upp på bakbenen */ sit = 0; /** trycker sig mot marken */ duck = 0; /** äter ur händerna */ eat = 0; mouth = 0; blund = 0; shake = 0; look: THREE.Vector3 | null = null; lift = 0;
  /** där tassarna håller något, i världen */ hands = new THREE.Matrix4(); /** munnen */ carry = new THREE.Matrix4();
  onStep: () => void = () => {};
  private m = Array.from({ length: BONES }, () => new THREE.Matrix4()); private uni: Shared; private fg: THREE.InstancedBufferGeometry;
  private ph = Math.random(); private t = Math.random() * 9; private s = { sit: 0, duck: 0, v: 0, eat: 0 }; private hy = 0; private hp = 0; private slope = 0; private rate = 0; private py = 0; private down = false;
  private M = new THREE.Matrix4(); private T = new THREE.Matrix4(); private B = new THREE.Matrix4(); private e = new THREE.Euler(); private a = new THREE.Vector3(); private w = new THREE.Vector3();

  constructor(shared: Shared, private land: (x: number, z: number) => number, public size = .335, layers = 15, unge = false) {
    const g = direkt(form(unge ? 1.6 : 1));
    this.uni = { ...shared, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: layers }, uBlink: { value: 0 }, uCoat: { value: new THREE.Vector4(unge ? .28 : 0, 0, 0, 0) }, uSnow: { value: 0 }, uFq: { value: 1 }, uFar: { value: 0 }, uInne: { value: 0 }, uLong: { value: unge ? 1.15 : 1 }, uDw: { value: size } };
    const skin = new THREE.Mesh(g.skin, skinMat(this.uni)); this.fg = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(g.fur.attributes)) this.fg.setAttribute(k, a as THREE.BufferAttribute); this.fg.setIndex(g.fur.index); this.fg.instanceCount = layers;
    const fur = new THREE.Mesh(this.fg, furMat(this.uni)); for (const m of [skin, fur]) { m.frustumCulled = false; this.group.add(m); } fur.renderOrder = 2;
  }
  set lit(v: number) { this.uni.uLit.value = v; } set inne(v: number) { this.uni.uInne.value = v; }
  fit(d: number, px: number) { const f = Math.min(1, 1 / (Math.max(.03, d) * px * 1.9 * 430 / this.size)); this.uni.uFq.value = Math.max(.12, Math.pow(1.35, Math.floor(Math.log(f) / Math.log(1.35)))); this.uni.uFar.value = ss(1, .35, f); }
  detail(n: number) { this.uni.uN.value = this.fg.instanceCount = Math.max(3, Math.round(n)); }
  private hinge(o: THREE.Matrix4, base: THREE.Matrix4, at: V3, rx: number, ry: number, rz: number, dx = 0, dy = 0, dz = 0) { this.M.makeRotationFromEuler(this.e.set(rx, ry, rz, 'YXZ')); this.M.setPosition(at[0] + dx, at[1] + dy, at[2] + dz); return o.copy(base).multiply(this.M).multiply(this.T.makeTranslation(-at[0], -at[1], -at[2])); }

  update(dt: number) {
    const S = this.size, k = this.s, m = this.m, P = this.pos, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw); this.t += dt; const t = this.t;
    k.sit = damp(k.sit, this.sit, 7, dt); k.duck = damp(k.duck, this.duck, 11, dt); k.eat = damp(k.eat, this.eat, 8, dt); k.v = damp(k.v, this.v, 14, dt);
    const v = k.v, go = ss(.01, .10, v), run = ss(.35, 1.0, v), fq = mix(3.4, 7.2, ss(.1, 1.4, v)); if (v > .01) this.ph = (this.ph + fq * dt) % 1; const c = this.ph * 6.2832;
    P.y = this.land(P.x, P.z); const G = (z: number) => (this.land(P.x + z * S * sn, P.z + z * S * cs) - P.y) / S; this.slope = damp(this.slope, Math.atan2(G(-.12) - G(.12), .24), 9, dt);
    const dy = turn(this.yaw - this.py); this.py = this.yaw; this.rate = damp(this.rate, dt > 0 ? Math.max(-8, Math.min(8, dy / dt)) : 0, 10, dt); const bend = Math.max(-.42, Math.min(.42, this.rate * .075));
    const br = Math.sin(t * 9) * .0014, sit = k.sit, dk = k.duck, bob = Math.sin(c * 2) * .007 * go * (1 - run) + Math.sin(c) * .020 * run + br, sk = Math.sin(t * 60) * this.shake;
    // hela kroppen: gungar i farten, reser sig när den sitter
    const pit = this.slope + sit * .92 + Math.cos(c) * .13 * run - dk * .05; this.B.makeRotationFromEuler(this.e.set(pit, 0, Math.sin(c) * .06 * go * (1 - run) + bend * .3 + sk * .05, 'YXZ')); this.B.setPosition(0, .075 + bob - dk * .026 - sit * .004 + this.lift / S, .085); this.B.multiply(this.T.makeTranslation(0, -.075, -.085));
    m[0].copy(this.B); m[0].scale(this.w.set(1 + dk * .07 + sit * .05, 1 - dk * .12 + br * 3, 1)); // rumpan plattas ut
    const upp = go * (1 - sit) * (1 - dk) * .20; /* bär huvudet högt i farten */ this.hinge(m[1], this.B, CHEST, sit * .10 + upp + Math.sin(c) * -.10 * run, bend * .55, 0);
    let ty = bend * 1.4, tp = -sit * .1 + upp * .9; if (this.look) { this.a.copy(this.look).sub(P); this.a.y -= (.11 + sit * .12) * S; const lx = this.a.x * cs - this.a.z * sn, lz = this.a.x * sn + this.a.z * cs; ty = Math.max(-1.0, Math.min(1.0, Math.atan2(-lx, -lz))); if (Math.abs(Math.atan2(-lx, -lz)) > 2.3) ty *= .6; tp = Math.max(-.5, Math.min(.85, Math.atan2(this.a.y, Math.hypot(lx, lz)))); }
    this.hy = damp(this.hy, ty, 9, dt); this.hp = damp(this.hp, tp, 9, dt); const nib = k.eat * Math.sin(t * 26) * .035, sniff = Math.max(0, Math.sin(t * .8)) * Math.sin(t * 34) * .012 * (1 - go);
    this.hinge(m[2], m[1], NECK, this.hp - pit * .92 - sit * .10 + nib + sniff - k.eat * .16 + this.mouth * .10 - dk * .05, this.hy, this.hy * -.18 + sk * .10); this.hinge(m[3], m[2], [0, .082, -.140], -(this.mouth * .55 + k.eat * (.16 + .16 * Math.sin(t * 26))), 0, 0);
    for (const i of [0, 1]) { const s = i ? 1 : -1, fl = Math.max(0, Math.sin(t * .7 + i * 2) - .96) * 25 * Math.sin(t * 45); this.hinge(m[8 + i], m[2], [EAR[0] * s, EAR[1] - .01, EAR[2]], .15 + run * .2 + fl * .2, 0, -s * .1); }
    // tassar: korta snabba steg, eller mat i händerna
    const I = this.T.clone().identity(), reach = Math.min(.085, v / fq / S * .55 + .02) * go, down = Math.sin(c) > 0;
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, p = c + (i ? Math.PI : 0) * (1 - run * .75), up = Math.max(0, Math.sin(p)) * .024 * go, fz = Math.cos(p) * reach;
      const gy = G(-.1), ff = m[4 + i]; this.hinge(ff, I, FF.map((q, j) => j ? q : q * s) as V3, up * 9 * .6, 0, 0, 0, gy + up - dk * .004, fz);
      if (sit > .01) { this.hinge(this.M2, m[1], [s * .046, .075, -.075], -.55 + k.eat * .22 + Math.sin(t * 21 + i) * .06 * k.eat + this.shake * .5, -s * -(.18 + .34 * k.eat), s * -.12); lerpM(ff, this.M2, ss(.1, .8, sit)); }
      const q = c + Math.PI * (1 - run * .5) + (i ? Math.PI : 0) * (1 - run * .8), u2 = Math.max(0, Math.sin(q)) * .022 * go; this.hinge(m[6 + i], I, HF.map((w, j) => j ? w : w * s) as V3, u2 * 5, -s * .15, 0, s * dk * .008, G(.08) + u2, Math.cos(q) * reach + sit * -.012);
    }
    if (down !== this.down) { this.down = down; if (go > .6) this.onStep(); }
    const g = this.group; g.position.copy(P); g.rotation.set(0, this.yaw, 0); g.scale.setScalar(S); g.updateMatrixWorld(true);
    this.carry.copy(g.matrixWorld).multiply(m[2]).multiply(this.T.makeTranslation(0, .070, -.196)); this.hands.copy(g.matrixWorld).multiply(m[2]).multiply(this.T.makeTranslation(0, .052, -.192));
    const b = t % 4.3; this.uni.uBlink.value = b < .14 ? Math.sin(Math.PI * b / .14) : this.blund;
  }
  private M2 = new THREE.Matrix4();
  head(o: THREE.Vector3) { return o.set(0, .105, -.13).applyMatrix4(this.m[2]).applyMatrix4(this.group.matrixWorld); }
}
/** Blandar två lägen. Räcker för små vridningar. */
function lerpM(a: THREE.Matrix4, b: THREE.Matrix4, t: number) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p2 = new THREE.Vector3(), q2 = new THREE.Quaternion(), s2 = new THREE.Vector3(); a.decompose(p, q, s); b.decompose(p2, q2, s2); a.compose(p.lerp(p2, t), q.slerp(q2, t), s.lerp(s2, t)); }
