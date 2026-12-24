import * as THREE from 'three';
import type { Shared } from '../data';
import { mat, SKUGGA } from './ljus';

/* En glänta i tallskog. Varje gren man kan springa på pekar mot ett annat träd, så att det alltid finns ett nästa hopp. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const slump = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const KANT = 19;
export const mark = (x: number, z: number) => .28 * Math.sin(x * .21 + .7) * Math.cos(z * .17) + .13 * Math.sin(x * .47 - z * .39) + .05 * Math.sin(x * 1.1 + z * .9) + .0016 * Math.max(0, Math.hypot(x, z) - 16) ** 2;

export type Gren = { id: number; tr: number; h: number; az: number; L: number; lyft: number; sida: number; r0: number; /** meter ner ytterst */ b: number; bv: number; last: number; fas: number };
export type Trad = { x: number; z: number; y: number; H: number; R: number; lx: number; lz: number; grenar: Gren[]; topp: number; gran: boolean };
/** En omkullfallen stam att springa på: mitt, riktning, halva längden, radie, höjd för mittlinjen. */
export type Stock = { x: number; z: number; dx: number; dz: number; l: number; r: number; y: number };

const FN = 256;
/** boets radie */ export const BO_R = .158;
export class Skog {
  trad: Trad[] = []; grenar: Gren[] = []; stockar: Stock[] = []; boGren!: Gren; group = new THREE.Group(); private boj = new Float32Array(FN * 4); private tBoj = new THREE.DataTexture(this.boj, FN, 1, THREE.RGBAFormat, THREE.FloatType); tid = 0; vind = 1; /** hur långt grantoppen svajar */ sv = new THREE.Vector2();
  private skuggor: [THREE.Mesh, THREE.Material][] = []; private djup: Uint8Array | null = null; private skv = new THREE.Matrix4(); uni: Shared;
  constructor(public shared: Shared) {
    this.uni = shared; shared.tBoj = { value: this.tBoj }; shared.tSk = { value: null }; shared.uSk = { value: this.skv }; shared.uDj = { value: new THREE.Vector3(0, -99, 0) }; shared.uDjF = { value: new THREE.Vector3(0, 0, 1) }; shared.uGr = { value: 1 }; shared.uHog = { value: 0 }; shared.uFjall = { value: 0 }; shared.tFjall = { value: null }; shared.uSvaj = { value: this.sv }; shared.uOrn = { value: new THREE.Vector4() }; shared.uGran = { value: new THREE.Vector4() };
    this.plantera(); this.falla(); this.bygg(); this.golv(); this.bakom(); this.stralar(); this.tick(0);
  }
  /* --- form --- */
  axel(t: Trad, h: number, o: THREE.Vector3) { const k = (h / t.H) ** 2; o.set(t.x + t.lx * k, t.y + h, t.z + t.lz * k); if (t.gran && h > t.H * .38) { const s = ((h / t.H - .38) / .62) ** 2; o.x += this.sv.x * s; o.z += this.sv.y * s; } return o; }
  radie(t: Trad, h: number): number { if (t.gran && h > t.topp) return mix(this.radie(t, t.topp - 1e-3), .015, Math.pow(Math.min(1, (h - t.topp) / (t.H - t.topp)), .85)); return mix(t.R, t.R * .32, Math.min(1, h / t.H)) + t.R * .55 * Math.exp(-Math.max(0, h) * 4.5); }
  grad(g: Gren, s: number) { return mix(g.r0, .016, Math.pow(Math.min(1, s / g.L), .85)); }
  /** Grenens mittlinje s meter ut från stammens mitt. */
  punkt(g: Gren, s: number, o: THREE.Vector3) {
    const t = this.trad[g.tr], u = s / g.L, dx = Math.cos(g.az), dz = Math.sin(g.az), side = g.sida * Math.sin(u * 2.6) * g.L * .10 + this.boj[g.id * 4 + 1] * u * u; this.axel(t, g.h, o);
    o.x += dx * s - dz * side; o.z += dz * s + dx * side; o.y += g.L * (g.lyft * u - .10 * u * u + .035 * Math.sin(u * 7 + g.fas)) - this.boj[g.id * 4] * u * u; return o;
  }
  private pa = new THREE.Vector3(); private pb = new THREE.Vector3();
  tangent(g: Gren, s: number, o: THREE.Vector3) { return o.copy(this.punkt(g, Math.min(g.L, s + .08), this.pa)).sub(this.punkt(g, Math.max(0, s - .08), this.pb)).normalize(); }
  private plantera() {
    const R = slump(41), T = this.trad, add = (x: number, z: number) => { T.push({ x, z, y: mark(x, z) - .05, H: 13 + R() * 4, R: .20 + R() * .08, lx: (R() - .5) * .9, lz: (R() - .5) * .9, grenar: [], topp: 0, gran: false }); };
    add(0, 0); for (let i = 0; i < 4000 && T.length < 30; i++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 17.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (T.every(t => Math.hypot(t.x - x, t.z - z) > 5.1)) add(x, z); }
    const par: [number, number, number][] = []; for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(T[i].x - T[j].x, T[i].z - T[j].z); if (d < 8.2) par.push([d, i, j]); } par.sort((a, b) => a[0] - b[0]);
    const tagna = T.map(() => new Set<number>()), slot = (i: number, k: number) => 1.9 + k * .92 + (i % 3) * .22;
    for (const [d, i, j] of par) {
      if (tagna[i].size > 7 || tagna[j].size > 7) continue; let val: [number, number] | null = null; const k0 = Math.floor(R() * 8);
      for (let q = 0; q < 8 && !val; q++) { const k = (k0 + q) % 8; if (tagna[i].has(k)) continue; for (const e of R() < .5 ? [0, 1, -1] : [0, -1, 1]) if (k + e >= 0 && k + e < 8 && !tagna[j].has(k + e)) { val = [k, k + e]; break; } }
      if (!val) continue; tagna[i].add(val[0]); tagna[j].add(val[1]); const sid = R() < .5 ? -1 : 1;
      for (const [a, b, k] of [[i, j, val[0]], [j, i, val[1]]]) { const t = T[a], g: Gren = { id: this.grenar.length, tr: a, h: slot(a, k), az: Math.atan2(T[b].z - t.z, T[b].x - t.x) + sid * (.10 + R() * .22), L: Math.min(2.5, Math.max(1.55, d * .315)) * (.92 + R() * .16), lyft: .10 + R() * .16, sida: (R() - .5) * 1.6, r0: .062 + R() * .014, b: 0, bv: 0, last: 0, fas: R() * 6 }; t.grenar.push(g); this.grenar.push(g); }
    }
    for (const t of T) { t.grenar.sort((a, b) => a.h - b.h); t.topp = (t.grenar.at(-1)?.h ?? 3) + .7; }
  }
  /** Boträdet blir en gran, och tre stammar ligger i mossan. */
  private falla() {
    const g = this.grenar.filter(g => { const t = this.trad[g.tr], r = Math.hypot(t.x, t.z); return g.h > 6 && g.h < 7.6 && r > 3 && r < 11; }).sort((a, b) => this.trad[b.tr].grenar.length - this.trad[a.tr].grenar.length)[0]; this.boGren = g; const bt = this.trad[g.tr]; bt.gran = true; bt.H = 27; bt.R = .30; bt.lx *= .4; bt.lz *= .4; /* högre än skogen runt om */ (this.uni.uGran.value as THREE.Vector4).set(bt.x, bt.y, bt.z, bt.H); const R = slump(12);
    for (let i = 0; i < 6000 && this.stockar.length < 3; i++) { const w = R() * 6.28, r = this.stockar.length ? 3 + R() * 9 : 2 + R() * 3, c = this.stockar.length === 2 ? { x: 0, z: 0 } : bt, x = c.x + Math.cos(w) * r, z = c.z + Math.sin(w) * r, a = R() * 6.28, dx = Math.cos(a), dz = Math.sin(a), l = 1.3 + R() * .8, rr = .13 + R() * .06; if (Math.hypot(x, z) > 14 || this.trad.some(t => { const px = t.x - x, pz = t.z - z, u = Math.max(-l, Math.min(l, px * dx + pz * dz)); return Math.hypot(px - dx * u, pz - dz * u) < .9; }) || this.stockar.some(s => Math.hypot(s.x - x, s.z - z) < 4.5)) continue; this.stockar.push({ x, z, dx, dz, l, r: rr, y: (mark(x + dx * l, z + dz * l) + mark(x - dx * l, z - dz * l)) / 2 + rr * .62 }); }
  }
  /** Marken som ekorren känner den, med stenar och stockar. */
  hojd(x: number, z: number) {
    let y = mark(x, z); for (const s of this.stenar) { const d = ((x - s[0]) ** 2 + (z - s[1]) ** 2) / (s[2] * s[2]); if (d < 1) y = Math.max(y, s[3] + s[4] * Math.sqrt(1 - d) - .01); }
    for (const s of this.stockar) { const px = x - s.x, pz = z - s.z, u = px * s.dx + pz * s.dz, d = Math.abs(px * s.dz - pz * s.dx); if (Math.abs(u) < s.l && d < s.r) y = Math.max(y, s.y + Math.sqrt(s.r * s.r - d * d)); } return y;
  }
  /** Gungningen: vind, ekorrens tyngd och studsen när den landar. */
  tick(dt: number) {
    this.tid += dt; const t = this.tid; for (const g of this.grenar) {
      const w = 6.6, n = Math.min(4, Math.max(1, Math.ceil(dt / .02))); for (let i = 0; i < n; i++) { g.bv += (-(g.b - g.last) * w * w - 2 * .17 * w * g.bv) * dt / n; g.b += g.bv * dt / n; }
      this.boj[g.id * 4] = Math.max(-.6, Math.min(.75, g.b)) + (Math.sin(t * 1.1 + g.fas) * .018 + Math.sin(t * 2.3 + g.fas * 3) * .007) * this.vind; this.boj[g.id * 4 + 1] = (Math.sin(t * .8 + g.fas * 2) * .03) * this.vind; g.last = 0;
    } this.tBoj.needsUpdate = true;
  }
  /** Var boet ligger: tätt intill stammen, bredvid grenen man springer på. ut är dit öppningen vetter. */
  boPlats(R: number, ut: THREE.Vector3, o: THREE.Vector3) { const g = this.boGren, t = this.trad[g.tr], r = this.radie(t, g.h); this.tangent(g, r + .2, ut); ut.y = 0; ut.normalize(); this.axel(t, g.h, o); o.x += ut.x * r * .55 - ut.z * (r + R * .62); o.z += ut.z * r * .55 + ut.x * (r + R * .62); o.y += R * .72; return o; }
  /** Den korta grenen som bär boet, med en klyka av kvistar runt om. */
  private klyka(t: Trad, ror: (pt: (u: number, o: THREE.Vector3) => void, rad: (u: number) => number, nu: number, nv: number, attr: (u: number) => [number, number, number, number], knol?: number) => void, barr: (p: THREE.Vector3, v: THREE.Vector3, s: number, id: number, u: number) => void) {
    const g = this.boGren, V = () => new THREE.Vector3(), R = BO_R, ut = V(), bo = this.boPlats(R, ut, V()), ax = this.axel(t, g.h, V()), d = V().copy(bo).sub(ax).setY(0), l = d.length(); d.normalize(); const s = V().set(-d.z, 0, d.x), y0 = bo.y - R - .012, a = (): [number, number, number, number] => [-1, 0, 1, t.y + g.h], ur = this.radie(t, g.h) * .6, L = l + R * 1.75 - ur;
    const mitt = (u: number, o: THREE.Vector3) => { o.copy(ax).addScaledVector(d, ur + u * L); o.y = y0 - .085 * (1 - u) * (1 - u) + .10 * u * u * u; return o; }; ror(mitt, u => mix(.036, .010, u) * (1 + .8 * Math.exp(-u * 12)), 10, 8, a, .8); const p = V(), v = V(), c = V();
    for (const [u, sd, le, upp] of [[.40, 1, .25, .13], [.50, -1, .27, .15], [.72, 1, .20, .10], [.80, -1, .18, .08]]) { mitt(u, p); const p0 = p.clone(); const fram = s.dot(ut) * sd > 0; if (fram) { p0.y -= .004; } v.copy(s).multiplyScalar(sd).addScaledVector(d, .45).normalize(); const v0 = v.clone(); const kv = (w: number, o: THREE.Vector3) => { o.copy(p0).addScaledVector(v0, w * le); o.y += upp * (fram ? .45 : 1) * w * w; return o; }; ror(kv, w => mix(.015, .005, w), 5, 6, a); if (fram) continue; /* fritt framför öppningen */ for (let k = 0; k < 5; k++) { kv(.72 + k * .07, c); v.copy(v0).add(V().set(Math.sin(k * 2.4) * .5, .05 + (k % 3) * .22, Math.cos(k * 2.4) * .5)); barr(c, v, .10 + (k % 3) * .02, g.id, 0); } }
    for (let k = 0; k < 6; k++) { mitt(.90 + k * .02, c); v.copy(d).add(V().set(Math.sin(k * 2.1) * .6, .1 + (k % 3) * .2, Math.cos(k * 2.1) * .6)); barr(c, v, .12, g.id, 0); }
  }
  /* --- trä och barr --- */
  private bygg() {
    const P: number[] = [], N: number[] = [], A: number[] = [], I: number[] = []; // A: gren, u, slag (0 stam, 1 gren), höjd
    const ror = (pt: (u: number, o: THREE.Vector3) => void, rad: (u: number) => number, nu: number, nv: number, attr: (u: number) => [number, number, number, number], knol = 0) => {
      const base = P.length / 3, p = new THREE.Vector3(), q = new THREE.Vector3(), t = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i <= nu; i++) { const u = i / nu; pt(u, p); pt(Math.min(1, u + .02), q); pt(Math.max(0, u - .02), t); t.subVectors(q, t).normalize(); x.set(0, 1, 0); if (Math.abs(t.y) > .8) x.set(1, 0, 0); x.addScaledVector(t, -x.dot(t)).normalize(); y.crossVectors(t, x); const at = attr(u);
        for (let j = 0; j <= nv; j++) { const a = j / nv * 6.2832, r = rad(u) * (1 + knol * (Math.sin(a * 3 + i * 1.7) * .06 + Math.sin(a * 2 - i * 2.9) * .05)); n.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); P.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); N.push(n.x, n.y, n.z); A.push(...at); } }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    };
    const R = slump(7), tuft: number[] = [], krona: number[] = [], c = new THREE.Vector3(), d = new THREE.Vector3(), e = new THREE.Vector3(); // tuft: p3, riktning3, storlek, gren, u, ton
    const barr = (p: THREE.Vector3, v: THREE.Vector3, s: number, id: number, u: number) => { v.normalize(); tuft.push(p.x, p.y, p.z, v.x, v.y, v.z, s, id, u, R()); };
    for (const t of this.trad) {
      ror((u, o) => this.axel(t, u * u * t.H * .3 + u * t.H * .7 - .25 * (1 - u), o), u => this.radie(t, u * u * t.H * .3 + u * t.H * .7), 22, 13, u => [-1, 0, t.gran ? .2 : 0, (u * u * .3 + u * .7) * t.H * (t.gran ? .13 : 1)], 1);
      for (const g of t.grenar) {
        const u0 = this.radie(t, g.h) * .6 / (g.L + .1); ror((u, o) => this.punkt(g, (u0 + (1 - u0) * u) * (g.L + .10), o), u => this.grad(g, u * g.L) * (1 + 1.7 * Math.exp(-u * 15)) * (u > .985 ? .4 : 1), 13, 8, u => [g.id, u * (g.L + .10) / g.L, 1, t.y + g.h], .8);
        const n = 5 + Math.floor(g.L * 1.6); for (let i = 0; i < n; i++) { // sidokvistar med barr, aldrig uppåt där man springer
          const s = g.L * mix(.34, .97, (i + R() * .5) / n), sd = i % 2 ? 1 : -1, l = mix(.52, .24, s / g.L) * (.8 + R() * .5), u = s / g.L; this.punkt(g, s, c); this.tangent(g, s, d); e.set(-d.z, 0, d.x).multiplyScalar(sd * (.75 + R() * .5)).addScaledVector(d, .75); e.y += -.10 - R() * .22; e.normalize(); const c0 = c.clone(), e0 = e.clone();
          ror((v, o) => o.copy(c0).addScaledVector(e0, v * l).add(d.set(0, v * v * l * .16, 0)), v => mix(.0085, .0035, v), 3, 5, () => [g.id, u, 1, t.y + g.h]);
          for (let k = 0; k < 8; k++) { const v = mix(.26, 1, k / 7); c.copy(c0).addScaledVector(e0, v * l); c.y += v * v * l * .16; d.copy(e0); d.x += (R() - .5) * 1.3; d.z += (R() - .5) * 1.3; d.y += -.1 + R() * .7; barr(c, d, .125 + R() * .065, g.id, u); }
        }
        this.punkt(g, g.L + .04, c); this.tangent(g, g.L, d); for (let k = 0; k < 5; k++) { e.copy(d); e.x += (R() - .5) * 1.2; e.z += (R() - .5) * 1.2; e.y -= .25 + R() * .25; barr(c, e, .14 + R() * .05, g.id, 1.02); }
      }
      if (t.grenar.includes(this.boGren)) this.klyka(t, ror, barr);
      for (let i = 0; i < 5; i++) { const h = .9 + R() * (t.topp - 1), a = R() * 6.28, l = .10 + R() * .28; if (t.grenar.some(g => Math.abs(g.h - h) < .3)) continue; this.axel(t, h, c); const c0 = c.clone(), v0 = new THREE.Vector3(Math.cos(a), -.1 + R() * .3, Math.sin(a)), r = this.radie(t, h); ror((v, o) => o.copy(c0).addScaledVector(v0, r * .7 + v * l), v => mix(.016, .006, v), 2, 5, () => [-1, 0, 1, t.y + h]); } // torra stumpar
      if (t.gran) { /* granens topp: kransar av hängande grenar som blir kortare och reser sig mot spetsen */
        const n = 250; for (let i = 0; i < n + 6; i++) { const f = Math.min(1, i / (n - 1)), h = i < n ? mix(t.topp + .15, t.H - .20, Math.pow(f, .92)) : t.H - .11, a = i * 2.4 + (R() - .5) * .3, l = i < n ? mix(1.85, .22, Math.pow(f, .8)) * (.8 + R() * .35) : .26 + R() * .05, res = i < n ? -.34 + f * f * .95 : .42; this.axel(t, h, c); const c0 = c.clone(), v0 = new THREE.Vector3(Math.cos(a), res, Math.sin(a)), hang = l * .13; ror((v, o) => { o.copy(c0).addScaledVector(v0, v * l); o.y += hang * v * v; }, v => mix(.017, .004, v) * (1 - f * .45), 3, 4, () => [-1, 0, 1, 1]);
          const m = Math.max(2, Math.round(l * 5.5)); for (let k = 0; k < m; k++) { const v = mix(l > .5 ? .22 : .35, .96, k / (m - 1)), s = (k % 2 ? 1 : -1) * (k === m - 1 ? 0 : 1) * (.55 + R() * .35); c.copy(c0).addScaledVector(v0, v * l); c.y += hang * v * v; d.set(v0.x - v0.z * s, res + hang * v - .10 - R() * .16, v0.z + v0.x * s).normalize(); tuft.push(c.x, c.y, c.z, d.x, d.y, d.z, mix(.40, .20, f) * (.85 + R() * .35), -1, 0, R() * .35); } }
        this.axel(t, t.H - .16, c); for (let k = 0; k < 4; k++) { d.set((R() - .5) * .5, 1, (R() - .5) * .5).normalize(); tuft.push(c.x, c.y - .12 + k * .06, c.z, d.x, d.y, d.z, .17, -1, 0, .3); } continue; }
      const n = 17; for (let i = 0; i < n; i++) { // kronan
        const f = i / (n - 1), h = mix(t.topp + .9, t.H * 1.0, f), a = i * 2.4 + R(), l = mix(2.1, .35, f * f) * (.7 + R() * .5); this.axel(t, h, c); const c0 = c.clone(), v0 = new THREE.Vector3(Math.cos(a), .28 + f * .7, Math.sin(a)); ror((v, o) => o.copy(c0).addScaledVector(v0, v * l), v => mix(.045, .012, v) * (1 - f * .5), 4, 5, () => [-1, 0, 1, t.y + h]);
        for (let k = 0; k < 8; k++) { const v = mix(.4, 1.06, k / 7); c.copy(c0).addScaledVector(v0, v * l); c.x += (R() - .5) * .55; c.y += (R() - .3) * .35; c.z += (R() - .5) * .55; d.set(v0.x + (R() - .5) * 1.8, .35 + R() * .6, v0.z + (R() - .5) * 1.8); d.normalize(); krona.push(c.x, c.y, c.z, d.x, d.y, d.z, .62 + R() * .3, -1, 0, R()); }
      }
    }
    for (const s of this.stockar) { const y = s.y, nu = 12; ror((u, o) => o.set(s.x + s.dx * (u * 2 - 1) * s.l, y, s.z + s.dz * (u * 2 - 1) * s.l), u => s.r * (u < .001 || u > .999 ? .82 : 1), nu, 12, () => [-1, 0, 0, .35], .35); for (const e of [-1, 1]) ror((u, o) => o.set(s.x + s.dx * e * s.l * (1 + u * .004), y, s.z + s.dz * e * s.l * (1 + u * .004)), u => s.r * .84 * (1 - u) + .001, 3, 12, () => [-1, 0, 1, 6]); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('aG', new THREE.Float32BufferAttribute(A, 4)); G.setIndex(I);
    const flytt = 'attribute vec4 aG; vec3 flytta(vec3 p){ vec2 b = boj(aG.x); vec3 r = p; r.y -= b.x*aG.y*aG.y; r.xz += svaj(p); return r; }';
    this.lagg(new THREE.Mesh(G, mat(this.uni, flytt + /* glsl */ `varying vec3 vW, vN; varying vec4 vA; void main(){ vec3 p = flytta(position); vW = p; vN = normal; vA = aG; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`, /* glsl */ `varying vec3 vW, vN; varying vec4 vA;
      void main(){ vec3 n = normalize(vN), v = normalize(vW-uCam); float h = vW.y; vec2 q = abs(n.y) < .75 && vA.z < .5 ? vec2(atan(n.z,n.x)*.32, h*.42) : vec2(dot(vW.xz,vec2(.9,.7)),h)*1.7;
        /* skorpbark: långa plattor med mörka springor, högre upp tunn och brandgul */
        vec4 a = texture2D(tNoise,q*vec2(1.9,.55)), b = texture2D(tNoise,q*vec2(5.1,1.9)+.3); float fin = texture2D(tNoise,q*vec2(13.,7.)).b, upp = max(smoothstep(2.6,8.5,vA.w),vA.z*.62);
        float sp = smoothstep(.40,.56,a.g*.62+b.g*.38), rnd = texture2D(tNoise,q*vec2(.9,.22)+.7).b; vec3 grov = mix(vec3(.030,.020,.018), mix(vec3(.175,.118,.096),vec3(.300,.190,.135),rnd), sp)*mix(.75,1.15,fin), tunn = mix(vec3(.21,.080,.030), vec3(.56,.255,.095), smoothstep(.3,.75,b.g*.6+fin*.4)); vec3 c = mix(grov,tunn,upp)*(.78+.42*fin);
        if (vA.z > .1 && vA.z < .5) c = mix(vec3(.060,.048,.044),vec3(.165,.128,.112),sp)*(.7+.5*fin)*mix(1.,1.9,smoothstep(1.2,3.2,vA.w)); /* granens gråbruna fjäll, ljusare mot toppen */ c = mix(c, vec3(.120,.135,.045)*(.6+fin*.8), smoothstep(1.1,.0,vA.w)*(1.-vA.z)*.72); c = mix(c, vec3(.21,.23,.15), vA.z*smoothstep(.52,.78,a.r+n.y*.16)*.45*(1.-smoothstep(.6,1.,vA.y))); /* mossa och lav */
        c *= mix(1.,smoothstep(.02,.20,vA.y)*.45+.55,vA.z*step(0.,vA.x)); vec3 nn = normalize(n+(vec3(b.r,b.g,b.b)-.5)*.55*(1.-upp*.6)); float s = sol(vW+n*.03,.0012)*djursk(vW), nl = max(dot(nn,uSun),0.), rim = pow(1.-abs(dot(v,n)),3.);
        vec3 L = SUNC*1.12*nl*s+skyig(.5+.5*nn.y,smoothstep(0.,9.,h))*mix(1.,djursk(vW),.6)*1.25+vec3(.20,.13,.05)*max(-dot(nn,uSun),0.)*.5; L += SUNC*rim*pow(max(dot(v,uSun),0.),3.)*.45*s;
        gl_FragColor = vec4(finish(dis(c*L,vW)),1.); }`)), mat(this.uni, flytt + 'void main(){ gl_Position = projectionMatrix*viewMatrix*vec4(flytta(position),1.); }', `void main(){ ${SKUGGA} }`));
    this.barr(tuft, false); this.barr(krona, true, true);
  }
  private tBarr: THREE.Texture | null = null;
  private barrbild() {
    if (this.tBarr) return this.tBarr; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, R = slump(3); g.lineCap = 'round';
    // en tät barrborste: fina barr runt om hela skottet, kortare mot spetsen
    for (let i = 0; i < 430; i++) { const u = R(), y = 246 - u * 176, s = i % 2 ? -1 : 1, a = (.42 + R() * .62 - u * .22) * s, l = mix(98, 62, u) * (.72 + .38 * R()), k = 70 + Math.floor(R() * R() * 185), x1 = 128 + Math.sin(a) * l, y1 = y - Math.cos(a) * l; g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 1.5 + R() * .9; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + Math.sin(a) * l * .55, y - Math.cos(a) * l * .42, x1, y1); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = (i / 25 - .5) * 1.5, l = 50 + R() * 16, k = 150 + Math.floor(R() * 100); g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(128, 78); g.lineTo(128 + Math.sin(a) * l, 78 - Math.cos(a) * l); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return this.tBarr = t;
  }
  /** Samma barr, men en hel klunga i varje bild, för träden långt bort. */
  private klunga() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, R = slump(9); g.lineCap = 'round';
    for (let i = 0; i < 74; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 94, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * .84, ljus = .5 + .5 * -Math.sin(a) * r / 78, v0 = (R() - .5) * 2 + Math.cos(a) * .8; for (let j = 0; j < 17; j++) { const w = v0 + (j / 16 - .5) * 3.2, l = 13 + R() * 13, k = 55 + Math.floor((.22 + .78 * ljus) * (80 + R() * 130)); g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(w) * l, y - Math.cos(w) * l); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  private barr(a: number[], bak: boolean, skugg = !bak) {
    const g = new THREE.InstancedBufferGeometry(), p: number[] = [], uv: number[] = [], ix: number[] = []; const n = bak ? 2 : 3; for (let i = 0; i < n; i++) { const w = i * Math.PI / n, x = Math.cos(w) * .5, z = Math.sin(w) * .5, b = i * 4; p.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(a), 10); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iD', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 4, 6)); g.instanceCount = a.length / 10;
    const uni = { ...this.uni, tBarr: { value: bak ? this.klunga() : this.barrbild() } };
    const V = /* glsl */ `attribute vec3 iP, iD; attribute vec4 iS; varying vec2 vU; varying vec3 vW, vN, vC; varying float vT; 
      vec3 barr(float gom){ vec2 b = boj(iS.y); vec3 o = iP; o.y -= b.x*iS.z*iS.z; o.xz += svaj(iP); vec3 y = iD; float k = iS.x;
        #ifdef DOLJ
        /* barr som skymmer ekorren viker undan */ vec3 r = uDj+vec3(0.,.06,0.)-uCam; float L = length(r); r /= L; vec3 m = o+y*k*.5-uCam; float t = dot(m,r), e = length(m-r*clamp(t,0.,L)); k *= mix(1., smoothstep(k*.42,k*.95+.12,e), smoothstep(L+.15,L-.10,t)*gom);
        #endif
        float sw = sin(uTime*1.9+o.x*1.3+o.z)*.05+sin(uTime*4.1+o.x*5.)*.02; y = normalize(y+vec3(sw,sw*.4,-sw)*uGr); vec3 x = normalize(cross(y,vec3(.31,.2,.93))), z = cross(x,y); vec3 q = x*position.x+z*position.z; vec3 w = o+(q*1.05+y*position.y)*k; vU = uv; vT = iS.w; vN = normalize(q*1.6+y*(position.y-.35)+vec3(0.,.35,0.)); vC = o+y*k*.5; return w; }`;
    const F = `const float iBak = ${bak ? '1.' : '0.'};` + 'uniform sampler2D tBarr; varying vec2 vU; varying vec3 vW, vN, vC; varying float vT;';
    const m = new THREE.Mesh(g, mat(uni, '#define DOLJ\n' + V + 'void main(){ vW = barr(1.); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }', F + /* glsl */ `
      void main(){ vec4 t = texture2D(tBarr,vU,-.6); float a = t.a*(iBak > .5 ? 1.12 : 1.5); if (a < .28) discard; vec3 n = normalize(vN), v = normalize(vW-uCam); float s = sol(mix(vC,vW,.6)+uSun*.12,.0015), nl = dot(n,uSun), sd = max(dot(v,uSun),0.); float k = t.r/max(t.a,.01);
        vec3 c = mix(vec3(.040,.076,.036), vec3(.108,.156,.050), vT)*(.42+.98*k)*mix(.55,1.2,vU.y);
        vec3 L = SUNC*s*(max(nl*.6+.4,0.)*.95+pow(sd,4.)*1.5)+skyig(.5+.5*n.y,smoothstep(0.,9.,vW.y))*(1.75+.5*iBak); c = c*L+vec3(.20,.17,.03)*pow(sd,3.)*s*k*.55*vU.y; gl_FragColor = vec4(finish(dis(c,vW)), clamp((a-.28)/.5,0.,1.)); }`, { side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.lagg(m, !skugg ? null : mat(uni, V + 'void main(){ gl_Position = projectionMatrix*viewMatrix*vec4(barr(0.),1.); }', F + `void main(){ if (texture2D(tBarr,vU).a < .5) discard; ${SKUGGA} }`, { side: THREE.DoubleSide }));
  }
  private lagg(m: THREE.Mesh, sk: THREE.Material | null) { m.frustumCulled = false; m.matrixAutoUpdate = false; this.group.add(m); if (sk) this.skuggor.push([m, sk]); }
  /* --- marken --- */
  private golv() {
    const n = 120, P: number[] = [], I: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const f = (v: number) => { const u = v / n * 2 - 1; return Math.sign(u) * (Math.abs(u) * 18 + Math.pow(Math.abs(u), 4) * 72); }, x = f(i), z = f(j); P.push(x, mark(x, z), z); if (i < n && j < n) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    this.lagg(new THREE.Mesh(g, mat(this.uni, 'varying vec3 vW, vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', /* glsl */ `varying vec3 vW, vN; void main(){ vec3 v = normalize(vW-uCam); vec4 a = texture2D(tNoise,vW.xz*.045), b = texture2D(tNoise,vW.xz*.21+.3), e = texture2D(tNoise,vW.xz*.93+.1); vec3 n = normalize(vN+vec3(b.r-.5+(e.r-.5)*.7,0.,b.g-.5+(e.g-.5)*.7)*.75);
        vec4 f = texture2D(tNoise,vW.xz*3.7+.6), g = texture2D(tNoise,mat2(.6,.8,-.8,.6)*vW.xz*vec2(9.,2.6)); float nar = exp(-length(vW-uCam)/14.); float m = smoothstep(.30,.56,a.g*.55+b.g*.4+(e.g-.5)*.35);
        vec3 barr = mix(vec3(.060,.037,.023),vec3(.200,.118,.062),smoothstep(.35,.7,g.b*.6+f.g*.4)), mossa = mix(vec3(.040,.066,.016),vec3(.135,.165,.036),f.g*.6+e.r*.4); vec3 c = mix(barr, mossa, m); c = mix(c, vec3(.225,.235,.080)*(.6+.8*f.r), smoothstep(.52,.78,b.r+(e.b-.5)*.3)*m*.6); c = mix(c, vec3(.30,.31,.235)*(.5+f.g), smoothstep(.60,.72,b.b+(e.b-.5)*.4)*(1.-m)*.55); c *= (.60+.75*e.g)*mix(1.,.62+.76*f.b,nar); n = normalize(n+vec3(f.r-.5,0.,f.g-.5)*.9*nar); float s = sol(vW+vec3(0.,.04,0.),.0012), sd = max(dot(v,uSun),0.);
        vec3 L = SUNC*1.25*s*djursk(vW)*(max(dot(n,uSun),0.)+.16)+skyig(.5+.5*n.y,.35)*1.25*mix(1.,djursk(vW),.7); c = c*L+c*SUNC*s*pow(sd,4.)*.9; gl_FragColor = vec4(finish(dis(c,vW)),1.); }`)), null);
    // blåbärsris, gräs och stenar
    const R = slump(19), a: number[] = [], h = document.createElement('canvas'); h.width = h.height = 256; const q = h.getContext('2d')!; const R2 = slump(5); /* kantiga stjälkar med många små blad, mörkare inåt */
    for (let i = 0; i < 13; i++) { const x0 = 128 + (R2() - .5) * 60, x1 = 128 + (i - 6) * 17 + (R2() - .5) * 14, y1 = 22 + R2() * 96 + Math.abs(i - 6) * 7, G = (u: number) => [mix(mix(x0, x0, u), mix(x0, x1, u), u), mix(mix(256, 160, u), mix(160, y1, u), u)]; q.strokeStyle = 'rgb(84,84,84)'; q.lineWidth = 2.4; q.beginPath(); q.moveTo(x0, 256); q.quadraticCurveTo(x0, 160, x1, y1); q.stroke();
      for (let k = 0; k < 15; k++) { const u = .22 + k / 15 * .8, [x, y] = G(Math.min(1, u)), d = k % 2 ? 1 : -1, l = 74 + Math.floor(R2() * 110 * u + 50 * u), w = d * (.5 + R2() * .7), X = x + d * 8, Y = y - 2 + (R2() - .5) * 5, a = 8.2 + R2() * 2.6; q.save(); q.translate(X, Y); q.rotate(-w); q.fillStyle = `rgb(${l},${l},${l})`; q.beginPath(); q.moveTo(-a, 0); q.quadraticCurveTo(0, -a * .82, a, 0); q.quadraticCurveTo(0, a * .82, -a, 0); q.fill(); q.fillStyle = `rgba(0,0,0,.20)`; q.beginPath(); q.moveTo(-a, 0); q.quadraticCurveTo(0, a * .82, a, 0); q.closePath(); q.fill(); q.strokeStyle = `rgba(255,255,255,.22)`; q.lineWidth = 1; q.beginPath(); q.moveTo(-a, 0); q.lineTo(a, 0); q.stroke(); q.restore(); } }
    this.uni.tRis = { value: new THREE.CanvasTexture(h) };
    for (let i = 0; i < 15500; i++) { const r = Math.pow(R(), .60) * 33, w = R() * 6.28, x = Math.cos(w) * r, z = Math.sin(w) * r, k = Math.sin(x * .7 + 1) * Math.cos(z * .6) + Math.sin(x * .23 - z * .31); if (k < -1.1 + R() * .55) continue; a.push(x, mark(x, z) - .02, z, R() * 3.14, .17 + R() * .24, R()); }
    const g2 = new THREE.InstancedBufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([-.6, 0, 0, .6, 0, 0, .6, 1, 0, -.6, 1, 0, 0, 0, -.6, 0, 0, .6, 0, 1, .6, 0, 1, -.6], 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); g2.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(a), 6); g2.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g2.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g2.instanceCount = a.length / 6;
    this.lagg(new THREE.Mesh(g2, mat(this.uni, /* glsl */ `attribute vec3 iP, iS; varying vec2 vU; varying vec3 vW; varying float vT; void main(){ float c = cos(iS.x), s = sin(iS.x); vec3 p = position*iS.y; p.xz = mat2(c,s,-s,c)*p.xz; vec3 w = iP+p; w.x += sin(uTime*1.7+iP.x*2.)*.012*position.y*uGr; w.y -= 0.; vec2 d = w.xz-uDj.xz; float nara = smoothstep(.30,.05,length(d))*smoothstep(.5,.0,abs(uDj.y-iP.y)); w.xz += normalize(d+1e-4)*nara*.10*position.y; w.y -= nara*.06*position.y; vU = uv; vW = w; vT = iS.z; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, /* glsl */ `uniform sampler2D tRis; varying vec2 vU; varying vec3 vW; varying float vT; void main(){ vec4 t = texture2D(tRis,vU,-.5); if (t.a < .3) discard; vec3 v = normalize(vW-uCam); float s = sol(vW+vec3(0.,.05,0.),.0015), sd = max(dot(v,uSun),0.), k = t.r/t.a; vec3 c = mix(vec3(.040,.080,.026), vec3(.098,.122,.034), vT); c = mix(c, vec3(.235,.080,.028), smoothstep(.80,.98,vT)*smoothstep(.25,.9,vU.y+k*.3)); c *= (.3+k)*mix(.45,1.15,vU.y); vec3 L = SUNC*s*djursk(vW)*(.62+pow(sd,4.)*1.4)+skyig(.8,.35)*1.3; gl_FragColor = vec4(finish(dis(c*L,vW)),clamp((t.a-.3)/.4,0.,1.)); }`, { side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })), null);
    const sten = new THREE.IcosahedronGeometry(1, 2), sp = sten.attributes.position, sv = new THREE.Vector3(); for (let i = 0; i < sp.count; i++) { sv.fromBufferAttribute(sp, i); const k = 1 + .16 * Math.sin(sv.x * 3.1 + 1) * Math.cos(sv.z * 2.7) + .07 * Math.sin(sv.y * 6 + sv.x * 4); sp.setXYZ(i, sv.x * k, sv.y * k * .62, sv.z * k); } for (let i = 0; i < sp.count; i++) { sv.fromBufferAttribute(sp, i); sv.y *= 2.2; sv.normalize(); sten.attributes.normal.setXYZ(i, sv.x, sv.y, sv.z); }
    const S = new Float32Array(16 * 26), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); let ns = 0; for (let i = 0; i < 90 && ns < 26; i++) { const w = R() * 6.28, r = 2.5 + R() * 22, x = Math.cos(w) * r, z = Math.sin(w) * r, k = .12 + R() * R() * .75; if (this.trad.some(t => Math.hypot(t.x - x, t.z - z) < k + .55) || this.stockar.some(t => Math.hypot(t.x - x, t.z - z) < k + t.l + .2)) continue; const hy = .7 + R() * .4; M.compose(sv.set(x, mark(x, z) + k * .08, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6), new THREE.Vector3(k, k * hy, k * .92)); M.toArray(S, ns++ * 16); this.stenar.push([x, z, k * .96, mark(x, z) + k * .08, k * hy * .62]); }
    const im = new THREE.InstancedMesh(sten, mat(this.uni, 'varying vec3 vW, vN; void main(){ vec4 w = instanceMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(instanceMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }', /* glsl */ `varying vec3 vW, vN; void main(){ vec3 n = normalize(vN); vec4 b = texture2D(tNoise,vW.xz*.6+vW.y*.4), e = texture2D(tNoise,vW.zy*1.9); vec3 c = mix(vec3(.15,.145,.155),vec3(.25,.235,.225),e.g); c = mix(c, vec3(.120,.160,.036)*(.5+e.g), smoothstep(.35,.62,n.y*.75+b.g*.45-.12)); n = normalize(n+(e.rgb-.5)*.5); vec3 L = SUNC*1.15*max(dot(n,uSun),0.)*sol(vW+n*.03,.0012)*djursk(vW)+skyig(.5+.5*n.y,.35)*1.25; gl_FragColor = vec4(finish(dis(c*L,vW)),1.); }`), ns); im.instanceMatrix.array.set(S.subarray(0, ns * 16)); this.lagg(im, mat(this.uni, 'void main(){ gl_Position = projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', `void main(){ ${SKUGGA} }`));
  }
  stenar: number[][] = [];
  /** Skogen runt omkring: enklare träd som försvinner i diset. */
  private bakom() {
    const R = slump(77), sun = this.uni.uSun.value as THREE.Vector3, sa = Math.atan2(sun.z, sun.x), st: number[] = [], bar: number[] = [];
    for (let i = 0; i < 260; i++) { const a = R() * 6.2832, r = 22.5 + Math.pow(R(), .8) * 50, mot = Math.cos(a - sa); if (mot > .9 && R() < .55) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r, H = 12 + R() * 7, y = mark(x, z); st.push(x, y - .3, z, H, .16 + R() * .12, R()); const gran = R() < .38, n = gran ? 26 : 15;
      for (let k = 0; k < n; k++) { const f = k / (n - 1), b = R() * 6.28; if (gran) { const l = mix(2.0, .25, f), h = mix(1.4, H * 1.05, f); bar.push(x + Math.cos(b) * l * .22, y + h, z + Math.sin(b) * l * .22, Math.cos(b), -.25 + f * .9, Math.sin(b), l * 1.7 + .35, -1, 0, R() * .3); } else { const l = mix(1.5, .3, f); bar.push(x + Math.cos(b) * l * .6, y + mix(H * .58, H, f), z + Math.sin(b) * l * .6, Math.cos(b) * .8, .5 + R() * .4, Math.sin(b) * .8, 1.5 + R() * .9, -1, 0, R()); } } }
    for (let i = 0; i < 150; i++) { const a = R() * 6.2832, r = 9 + Math.pow(R(), .7) * 46, x = Math.cos(a) * r, z = Math.sin(a) * r, H = mix(.7, 3.6, R() * Math.min(1, r / 26)); if (this.trad.some(t => Math.hypot(t.x - x, t.z - z) < 1.3)) continue; const y = mark(x, z), n = 7 + Math.round(H * 3); for (let k = 0; k < n; k++) { const f = k / (n - 1), b = k * 2.4 + R(), l = H * mix(.42, .16, f); bar.push(x + Math.cos(b) * l * .15, y + H * mix(.10, .86, f), z + Math.sin(b) * l * .15, Math.cos(b), -.10 + f * f * 2.6, Math.sin(b), l * 1.35, -1, 0, R() * .4); } }
    const c = new THREE.CylinderGeometry(.35, 1, 1, 7, 3, true); c.translate(0, .5, 0); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', c.attributes.position); g.setAttribute('normal', c.attributes.normal); g.setIndex(c.index); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(st), 6); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.instanceCount = st.length / 6;
    this.lagg(new THREE.Mesh(g, mat(this.uni, 'attribute vec3 iP, iS; varying vec3 vW, vN; varying float vH; void main(){ vec3 p = iP+position*vec3(iS.y,iS.x,iS.y); vW = p; vN = normal; vH = position.y; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }', /* glsl */ `varying vec3 vW, vN; varying float vH; void main(){ vec3 n = normalize(vN); float e = texture2D(tNoise,vec2(atan(n.z,n.x)*.6,vW.y*.3)).g; vec3 c = mix(vec3(.13,.085,.066),vec3(.46,.20,.075),smoothstep(.25,.6,vH))*(.5+e); float fl = smoothstep(.42,.62,texture2D(tNoise,vec2(vW.x+vW.z,vW.y*.6)*.09).g); vec3 L = SUNC*max(dot(n,uSun),0.)*mix(.15,1.,fl)+skyig(.5,.6)*1.2; gl_FragColor = vec4(finish(dis(c*L,vW)),1.); }`)), null);
    this.barr(bar, true);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat(this.uni, 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position = p.xyww; }', 'varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = skogsdis(d); float n = texture2D(tNoise,d.xz/(max(d.y,.05)+.4)*.22).g; c = mix(c, c*mix(1.35,1.18,uHog)+.08*(1.-uHog), smoothstep(.45,.75,n)*smoothstep(.1,.5,d.y)); if (uHog*uFjall > .001) c = mix(c, fjall(d,c), uHog); gl_FragColor = vec4(finish(c),1.); }', { side: THREE.BackSide, depthWrite: false })); dome.renderOrder = 5; this.lagg(dome, null);
  }
  /** Ljusstrålar mellan stammarna. */
  private stralar() {
    const R = slump(23), a: number[] = []; const sol = this.uni.uSun.value as THREE.Vector3; /* bara strålar som går fria från stammarna, annars syns ett snitt */
    for (let i = 0; i < 5000 && a.length < 34 * 5; i++) { const w = R() * 6.28, r = R() * 22, x = Math.cos(w) * r, z = Math.sin(w) * r, b = .18 + R() * .62, l = Math.hypot(sol.x, sol.z), sx = sol.x / l, sz = sol.z / l; if (this.trad.some(t => { const dx = t.x - x, dz = t.z - z, u = dx * sx + dz * sz; return u > -1.5 && u < 20 && Math.abs(dx * sz - dz * sx) < b + t.R + .5; })) continue; a.push(x, mark(x, z), z, b, R()); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(a), 5); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 2, 3)); g.instanceCount = a.length / 5;
    const m = new THREE.Mesh(g, mat(this.uni, /* glsl */ `attribute vec3 iP; attribute vec2 iS; varying vec2 vU; varying vec3 vW; varying float vT, vA; void main(){ vec3 c = iP+uSun*(position.y*20.-1.), v = normalize(c-uCam), x = normalize(cross(uSun,v)); vec3 w = c+x*position.x*iS.x; vU = position.xy; vW = w; vT = iS.y; float d = length(iP+uSun*dot(uCam-iP,uSun)-uCam); vA = smoothstep(1.2,4.5,d)*smoothstep(34.,16.,d); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, /* glsl */ `varying vec2 vU; varying vec3 vW; varying float vT, vA; void main(){ vec3 v = normalize(vW-uCam); float e = 1.-vU.x*vU.x; float n = texture2D(tNoise,vec2(vU.x*.10+vT*7.,vT+uTime*.004)).g; float a = e*e*smoothstep(.34,.70,n)*smoothstep(0.,.10,vU.y)*smoothstep(1.,.5,vU.y)*vA*(.10+.60*pow(max(dot(v,uSun),0.),2.5)); gl_FragColor = vec4(vec3(1.,.78,.42)*a*.42,1.); }`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.renderOrder = 8; this.lagg(m, null);
  }
  /** Solens skuggkarta ritas en gång. En liten kopia läses tillbaka, så att ekorren vet om den sitter i sol. */
  skugga(r: THREE.WebGLRenderer) {
    const sun = this.uni.uSun.value as THREE.Vector3, k = new THREE.OrthographicCamera(-25, 25, 21, -13, 1, 120); k.position.copy(sun).multiplyScalar(60).add(new THREE.Vector3(0, 3, 0)); k.lookAt(0, 3, 0); k.updateMatrixWorld(); k.updateProjectionMatrix(); this.skv.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse);
    const O = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true }, stor = new THREE.WebGLRenderTarget(2048, 2048, O), liten = new THREE.WebGLRenderTarget(512, 512, O), s = new THREE.Scene(), g = this.uni.uGr.value; this.uni.uGr.value = 0;
    for (const [m, sk] of this.skuggor) { const c = m.clone(); c.material = sk; c.frustumCulled = false; s.add(c); } const cc = new THREE.Color(); r.getClearColor(cc); r.setClearColor(0xffffff, 1); for (const t of [stor, liten]) { r.setRenderTarget(t); r.clear(); r.render(s, k); }
    this.djup = new Uint8Array(512 * 512 * 4); r.readRenderTargetPixels(liten, 0, 0, 512, 512, this.djup); r.setRenderTarget(null); r.setClearColor(cc, 1); liten.dispose(); this.uni.tSk.value = stor.texture; this.uni.uGr.value = g;
  }
  private lp = new THREE.Vector3();
  /** 0 i skugga, 1 i sol */
  ljus(p: THREE.Vector3) { if (!this.djup) return 1; let s = 0; for (const [a, b] of [[0, 0], [.09, .05], [-.09, .05], [0, .14], [.05, -.06]]) { this.lp.set(p.x + a, p.y + .08 + b, p.z - a).applyMatrix4(this.skv); const i = Math.round((this.lp.x * .5 + .5) * 511), j = Math.round((this.lp.y * .5 + .5) * 511), k = (j * 512 + i) * 4; if (i < 0 || j < 0 || i > 511 || j > 511) { s++; continue; } if (this.lp.z * .5 + .5 - .003 < this.djup[k] / 255 + this.djup[k + 1] / 65025) s++; } return s / 5; }
}
