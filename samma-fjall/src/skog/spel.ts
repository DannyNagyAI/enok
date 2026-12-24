import * as THREE from 'three';
import type { Bo } from './bo';
import type { Input } from '../input';
import type { Sound } from '../sound';
import type { Ekorre } from './ekorre';
import type { Gnistor } from './gnistor';
import type { Jakt } from './mard';
import { FJALL, type Topp } from './topp';
import { KANT, mark, mix, Skog, ss, type Gren, type Trad } from './skog';

/* En tumme: dra för att springa, släpp ytterst på grenen för att hoppa. Hoppet siktar själv på den bästa grenen åt det håll man drar,
   och banan räknas om hela vägen, så att man alltid landar även när grenen gungar. */
type Mal = { g: Gren; s: number } | { t: Trad; h: number; th: number } | { p: THREE.Vector3 };
type Lage = 'mark' | 'stam' | 'gren' | 'luft' | 'bo' | 'topp';
const V = () => new THREE.Vector3(), G = 7.4, UPP = new THREE.Vector3(0, 1, 0), vrid = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Spel {
  lage: Lage = 'mark'; pos = V(); fram = new THREE.Vector3(0, 0, -1); upp = UPP.clone(); v = 0; tid = 0;
  g: Gren | null = null; s = 0; t: Trad | null = null; h = 0; th = 0; private dir = 1; private grenMinne: Gren | null = null; private trotta = 0; /** fart över marken, som får sladda */ private fart = V(); private vand = 0; private sov = 0; /** sekunder högst upp i granen */ uppe = 0; private vridt = 0; private drag = 0; /** en skugga över ekorren */ private sk = 0; /** träden man nyss var i, så att färden går vidare */ private spar: number[] = [];
  mal: Mal | null = null; private visat = V(); hast = V(); private kvar = 0; private hel = 1; private ansats = -1; spets = false; private fri = 0;
  /** samma tumrörelse fortsätter åt samma håll, även när kameran svänger */ private las: { x: number; y: number; d: number } | null = null;
  private x = 0; private y = 0; private m = 0; private holl = 0; private sx = 0; private vila = 0; private off = V(); private sist = V();
  /** för hjälptexten och proven */ antal = { hopp: 0, landat: 0, fall: 0, sprang: 0, utpa: 0, vant: 0 }; ny: (h: string) => void = () => {};
  yaw = 0; private yv = 0; private lut = -.12; private dist = 1.5; private fok = V(); private vid = 0; private skak = 0; private sidan = 1; private lit = 1; avst = 1;
  jakt: Jakt | null = null; /** kameran ser sig om efter mården, 0 till 1 */ bak = 0; private slappT = 0; private bv = .4; private bt = 0; private skymd = 0; private sikt = V();
  constructor(public skog: Skog, public e: Ekorre, public cam: THREE.PerspectiveCamera, public inp: Input, public ljud: Sound, public gn: Gnistor, public bo: Bo, public topp: Topp, public lugn: () => boolean) {
    e.onSteg = () => { if (this.lage === 'mark') { ljud.tass(false, .35 + this.v * .05); if (this.v > 3) gn.barr(this.pos, 2); } else ljud.krafs(0, .035); }; this.start();
  }
  start() {
    const t = this.skog.trad[0], g = t.grenar.reduce((a, b) => Math.abs(b.h - 3.6) < Math.abs(a.h - 3.6) ? b : a); this.lage = 'gren'; this.t = t; this.g = g; this.s = g.L * .60; this.dir = 1; this.stall(); this.sist.copy(this.pos); this.off.set(0, 0, 0); this.yaw = Math.atan2(-this.fram.x, -this.fram.z) + .5; this.fok.copy(this.pos);
    this.e.pos.copy(this.pos); this.e.q.setFromRotationMatrix(this.bas()); this.e.group.quaternion.copy(this.e.q); this.kamera(0, true);
  }
  private M = new THREE.Matrix4(); private a = V(); private b = V(); private c = V(); private d = V(); private n = V();
  private bas() { this.fram.addScaledVector(this.upp, -this.fram.dot(this.upp)); if (this.fram.lengthSq() < 1e-6) this.fram.set(this.upp.y, this.upp.z, this.upp.x); this.fram.normalize(); this.a.copy(this.fram).negate(); this.b.crossVectors(this.upp, this.a); return this.M.makeBasis(this.b, this.upp, this.a); }
  private normal(th: number, o: THREE.Vector3) { return o.set(Math.cos(th), 0, Math.sin(th)); }
  private stamPunkt(t: Trad, h: number, th: number, o: THREE.Vector3) { const r = this.skog.radie(t, h) * 1.02; this.skog.axel(t, h, o); o.x += Math.cos(th) * r; o.z += Math.sin(th) * r; return o; }
  /** Läget på underlaget blir en plats och en riktning i världen. */
  private stall() {
    const S = this.skog; if (this.lage === 'gren' && this.g) { const g = this.g; S.punkt(g, this.s, this.pos); S.tangent(g, this.s, this.c); this.upp.copy(UPP).addScaledVector(this.c, -this.c.y).normalize(); this.pos.addScaledVector(this.upp, S.grad(g, this.s) * .97); this.fram.copy(this.c).multiplyScalar(this.dir); }
    else if (this.lage === 'stam' && this.t) { this.stamPunkt(this.t, this.h, this.th, this.pos); this.normal(this.th, this.upp); }
  }
  private byt(l: Lage) { this.lage = l; }
  malPunkt(m: Mal, o: THREE.Vector3) { if ('p' in m) return o.copy(m.p); if ('g' in m) { this.skog.punkt(m.g, m.s, o); o.y += this.skog.grad(m.g, m.s); return o; } return this.stamPunkt(m.t, m.h, m.th, o); }
  /** Vägkartan: vilka träd varje gren når, och hur många hopp det är till målet från varje träd. */
  private nar: Set<number>[] = []; private steg2: number[] = []; private malNu: unknown = null; private malGren: Gren | null = null; private rakt = new Set<Gren>();
  private vag() {
    const B = this.bo, S = this.skog, m = B.mal(this.pos), id = B.bar ?? (m === B.toppen ? 'topp' : m ? B.saker.find(s => !s.lage && s.pos === m) : null) ?? null; if (id === this.malNu) return; this.malNu = id; this.rakt.clear(); this.malGren = null;
    if (!this.nar.length) for (const g of S.grenar) { const r = new Set<number>(), p = S.punkt(g, g.L * .95, V()), f = S.tangent(g, g.L * .9, V()), a = Math.atan2(f.z, f.x), q = V(); for (const h of S.grenar) if (h.tr !== g.tr) for (const u of [.55, .85]) { S.punkt(h, h.L * u, q); const d = Math.hypot(q.x - p.x, q.z - p.z), dy = q.y - p.y; if (d > 1.1 && d < 4.6 && dy < .1 + Math.min(.8, d * .34) && dy > -3.2 && Math.abs(vrid(Math.atan2(q.z - p.z, q.x - p.x) - a)) < .6) r.add(h.tr); } this.nar.push(r); }
    this.steg2 = S.trad.map(() => 99); if (!id || !m) return; const ko: number[] = [], add = (t: number, n: number) => { if (this.steg2[t] > n) { this.steg2[t] = n; ko.push(t); } };
    if (B.bar) { this.malGren = B.gren; add(B.gren.tr, 0); } else if (id === 'topp') add(B.gren.tr, 0); else if (typeof id === 'object' && id.g) { this.malGren = id.g; add(id.g.tr, 0); }
    else { for (const g of S.grenar) { const p = S.punkt(g, g.L * .95, V()), f = S.tangent(g, g.L * .9, V()), d = Math.hypot(m.x - p.x, m.z - p.z); if (d > .7 && d < 5.3 && m.y - p.y > -6.6 && m.y < p.y && Math.abs(vrid(Math.atan2(m.z - p.z, m.x - p.x) - Math.atan2(f.z, f.x))) < .55) { this.rakt.add(g); add(g.tr, 0); } } }
    while (ko.length) { const t = ko.shift()!; for (const g of S.grenar) if (this.nar[g.id].has(t)) add(g.tr, this.steg2[t] + 1); }
  }
  /** Hur långt det är till målet om man tar den här grenen. */
  private get uppat() { return this.malNu === 'topp'; }
  private kvarVia(g: Gren) { if (g === this.malGren || this.rakt.has(g)) return -1; let b = 99; for (const t of this.nar[g.id]) b = Math.min(b, this.steg2[t]); return Math.min(b, 12); }
  /** Bästa landningen åt det håll tummen pekar. Snäll på sidan, noga med avståndet. */
  sok(p: THREE.Vector3, sikte: number, luft = false): Mal | null {
    const S = this.skog; let b = 1e9, val: Mal | null = null; const sx = -Math.sin(sikte), sz = -Math.cos(sikte), fr = this.g?.tr ?? -1, hem = this.malNu !== null, hopp = (t: number) => hem ? Math.min(12, this.steg2[t]) * .9 : 0;
    const prova = (q: THREE.Vector3, k: number, m: () => Mal) => { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), dy = q.y - p.y; if (d < (luft ? .5 : 1.0) || d > 4.9 || dy > .15 + Math.min(.95, d * .38) || dy < -3.4) return; const v = Math.acos(Math.max(-1, Math.min(1, (dx * sx + dz * sz) / d))); if (v > 1.15) return; const c = v * v * 3.2 + Math.abs(d - 2.6) * .32 + Math.abs(dy + .25) * .38 + k; if (c < b) { b = c; val = m(); } };
    for (const g of S.grenar) { if (g === this.g) continue; const t = S.trad[g.tr]; if ((t.x - p.x) ** 2 + (t.z - p.z) ** 2 > 60) continue; for (const u of [.48, .62, .76, .88]) { const s = g.L * u; S.punkt(g, s, this.d); prova(this.d, (g.tr === fr ? 1.4 : 0) + (g === this.grenMinne ? .7 : 0) + (!hem && this.spar.includes(g.tr) ? .55 : 0) + Math.abs(u - .7) * .5 + hopp(g.tr) - (g === this.malGren ? 1 : 0), () => ({ g, s })); } }
    for (let i = 0; i < S.trad.length; i++) { const t = S.trad[i]; if (i === fr) continue; const th = Math.atan2(p.z - t.z, p.x - t.x), h = Math.max(.5, Math.min(t.topp - .4, p.y - t.y - .35)); this.stamPunkt(t, h, th, this.d); prova(this.d, 1.0 + hopp(i), () => ({ t, h, th })); }
    if (!this.bo.bar) for (const s of this.bo.saker) if (!s.lage) { const dx = s.pos.x - p.x, dz = s.pos.z - p.z, d = Math.hypot(dx, dz), dy = s.pos.y - p.y; if (d < .7 || d > 5.6 || dy > .4 || dy < -7) continue; const v = Math.acos(Math.max(-1, Math.min(1, (dx * sx + dz * sz) / d))); if (v < .7 && v * v * 3.2 - .8 < b) { b = v * v * 3.2 - .8; val = s.g ? { g: s.g, s: s.s! } : { p: s.pos.clone() }; } }
    return val;
  }
  private hoppa() {
    const S = this.skog; this.ansats = -1; this.antal.hopp++; this.fri = 0; if (this.g) this.g.bv += .55; this.pos.y += .02; const m = this.mal; this.ljud.svep(.22); this.ljud.krafs(0, .06); this.gn.flis(this.pos, 7, .5);
    if (m) { this.malPunkt(m, this.a); const d = Math.hypot(this.a.x - this.pos.x, this.a.z - this.pos.z), dy = this.a.y - this.pos.y, T = Math.max('p' in m && dy > -.6 ? .30 + d * .12 : .52 + d * .15, .55 + Math.sqrt(Math.max(0, -dy)) * .22 + Math.max(0, dy) * .25); const lang = dy < -6 ? Math.max(T, Math.sqrt(-dy) * .62) : T; this.kvar = this.hel = lang; this.hast.copy(this.a).sub(this.pos).divideScalar(lang); this.hast.y += .5 * G * lang; }
    else { this.hel = 1; this.hast.set(-Math.sin(this.sikte()), 0, -Math.cos(this.sikte())).multiplyScalar(2.7); this.hast.y = 2.5; this.kvar = 0; this.hel = 1; }
    this.jakt?.hoppat(this.g); this.grenMinne = this.g; this.byt('luft'); this.sidan = this.fri2(m); this.spets = false; this.las = null; void S; this.ny('hopp');
  }
  /** Vilken sida om hoppet som är fri från stammar, så att kameran kan glida ut dit. */
  private fri2(m: Mal | null) { if (!m) return 0; this.malPunkt(m, this.a); this.a.add(this.pos).multiplyScalar(.5); const f = Math.atan2(-this.hast.x, -this.hast.z); let b = 0, val = 0; for (const s of [1, -1]) { let n = 9; for (const r of [.9, 1.5]) { const x = this.a.x + Math.sin(f + s * .95) * r, z = this.a.z + Math.cos(f + s * .95) * r; for (const t of this.skog.trad) n = Math.min(n, Math.hypot(t.x - x, t.z - z)); } if (n > b) { b = n; val = s; } } return b > .55 ? val : 0; }
  private sikte() { const f = this.lage !== 'luft' ? Math.atan2(-this.fram.x, -this.fram.z) : this.yaw; return f - this.sx * .75; }
  /** Tryck: hoppa från där man är. */
  tryck() { const dubbel = this.tid - this.forra < .42; this.forra = this.tid; this.hemat = false; if (this.jakt?.tyst) { this.jakt.stampa(); return; } if (this.lage === 'topp') { if (this.uppe > 2.5) this.kasta(); return; } if (dubbel && this.hoppaNer()) { this.forra = -9; return; } if (this.lage === 'gren' && this.g && this.s > this.g.L * .25 && this.dir > 0) { this.mal = this.sok(this.pos, this.sikte()); this.ansats = .10; } else if (this.lage === 'stam') { this.fram.copy(this.upp); const y = Math.atan2(-this.upp.x, -this.upp.z); this.mal = this.sok(this.pos, y - this.sx * .75); if (this.mal) this.ansats = .10; } else if (this.lage === 'mark') this.skutta(); }
  private forra = -9; /** på väg till boet av sig själv, sista biten */ hemat = false; /** kameran tittar mot boet, sekunder kvar */ tittT = 0;
  /** Är vägen fri från stammar mellan två platser? */
  private fritt(ax: number, az: number, bx: number, bz: number, utom: Trad | null, luft = .16) { const vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz + 1e-6; for (const t of this.skog.trad) { const ox = ax - t.x, oz = az - t.z; if (t === utom || Math.hypot(ox, oz) < this.skog.radie(t, .5) + luft + .15 && ox * vx + oz * vz > 0) continue; /* på väg bort från stammen man sitter på */ const u = Math.max(0, Math.min(1, ((t.x - ax) * vx + (t.z - az) * vz) / l)); if (Math.hypot(ax + vx * u - t.x, az + vz * u - t.z) < this.skog.radie(t, .5) + luft) return false; } return true; }
  /** Två snabba tryck: ner på marken i stället för till nästa gren. Går också mitt i ett hopp. */
  private hoppaNer() {
    const S = this.skog, p = this.pos, hojd = p.y - S.hojd(p.x, p.z), luft = this.lage === 'luft'; if (this.lage !== 'gren' && this.lage !== 'stam' && !luft || hojd < .45 || hojd > 10 || luft && this.mal && 'p' in this.mal) return false; const f = luft ? Math.atan2(-this.hast.x, -this.hast.z) : this.lage === 'stam' ? Math.atan2(-this.upp.x, -this.upp.z) : Math.atan2(-this.fram.x, -this.fram.z), d = 1.3 + hojd * .16; let val: THREE.Vector3 | null = null;
    const ut = this.lage === 'stam' ? this.t : null; /* ligger något att hämta nedanför landar den vid det */ if (!this.bo.bar) for (const s of this.bo.saker) if (!s.lage && !s.g) { const l = Math.hypot(s.pos.x - p.x, s.pos.z - p.z); if (l > .3 && l < 4 && Math.abs(vrid(Math.atan2(-(s.pos.x - p.x), -(s.pos.z - p.z)) - f)) < 1.7 && this.fritt(p.x, p.z, s.pos.x, s.pos.z, ut)) val = s.pos.clone(); }
    for (const v of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2, -2, 2.6, -2.6, 3.1]) { if (val) break; const x = p.x - Math.sin(f + v) * d, z = p.z - Math.cos(f + v) * d; if (Math.hypot(x, z) < KANT - .3 && this.fritt(p.x, p.z, x, z, ut)) val = new THREE.Vector3(x, S.hojd(x, z), z); } if (!val) return false;
    this.mal = { p: val }; if (luft) this.kvar = this.hel = Math.max(.45, .5 + Math.sqrt(hojd) * .30); else { if (this.lage === 'stam') this.fram.copy(this.upp); this.ansats = .05; } this.ny('dubbel'); return true;
  }
  /** Når ekorren boet härifrån? I samma gran, nära stammen på marken, eller ett hopp bort. */
  get naraBo() {
    const B = this.bo, p = this.pos, t = B.trad; if (!B.bar || this.jakt?.aktiv || this.ansats >= 0) return false; if (this.lage === 'stam' && this.t === t || this.lage === 'gren' && this.g!.tr === B.gren.tr) return true;
    if (this.lage === 'mark') return Math.hypot(p.x - t.x, p.z - t.z) < 6 && this.fritt(p.x, p.z, t.x, t.z, t); return (this.lage === 'gren' || this.lage === 'stam') && !!this.hemHopp();
  }
  private hemHopp(): Mal | null { const g = this.bo.gren, p = this.pos; for (const u of [.45, .6, .75]) { this.skog.punkt(g, g.L * u, this.d); const d = Math.hypot(this.d.x - p.x, this.d.z - p.z), dy = this.d.y - p.y; if (d > 1 && d < 4.9 && dy < .15 + Math.min(.95, d * .38) && dy > -3.4 && this.fritt(p.x, p.z, this.d.x, this.d.z, this.lage === 'stam' ? this.t : null)) return { g, s: g.L * u }; } return null; }
  /** Knappen vid boet: nära tar ekorren sig dit, längre bort visar kameran var det är. */
  tillBo() { if (!this.naraBo) { this.tittT = 2.2; return false; } this.hemat = true; this.las = null; const B = this.bo; if ((this.lage === 'gren' || this.lage === 'stam') && (this.lage === 'stam' ? this.t !== B.trad : this.g!.tr !== B.gren.tr)) { this.mal = this.hemHopp(); if (this.lage === 'stam') this.fram.copy(this.upp); this.ansats = .10; } return true; }
  /** Hopp från marken: upp på en stam om det finns en framför, annars ett långt skutt. */
  private skutta() { const t = this.narmast(2.5); if (t) this.mal = { t, h: 1.0, th: Math.atan2(this.pos.z - t.z, this.pos.x - t.x) }; else { const l = .8 + this.v * .36, x = this.pos.x + this.fram.x * l, z = this.pos.z + this.fram.z * l, r = Math.min(1, KANT / Math.hypot(x, z)); this.mal = { p: new THREE.Vector3(x * r, this.skog.hojd(x * r, z * r), z * r) }; } this.g = null; this.ansats = .02; }
  private narmast(r: number) { let b = r, val: Trad | null = null; for (const t of this.skog.trad) { const dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = Math.hypot(dx, dz); if (d < b && (dx * this.fram.x + dz * this.fram.z) / d > .86) { b = d; val = t; } } return val; }
  private landa(m: Mal) {
    const f = Math.min(1, this.hast.length() / 5), nere = this.hast.y; this.antal.landat++; this.sist.copy(this.pos); this.vila = 0; this.trotta = 0; this.jakt?.landat();
    if ('p' in m) { this.lage = 'mark'; this.g = null; this.pos.y = this.skog.hojd(this.pos.x, this.pos.z); this.fram.set(this.hast.x, 0, this.hast.z).normalize(); this.v = this.m > .2 ? 3 : 1.2; this.fart.copy(this.fram).multiplyScalar(this.v); this.e.huk = 1; this.skak = f * .8; this.ljud.tass(false, 1); this.ljud.tramp(); this.gn.barr(this.pos, 9); this.off.copy(this.sist).sub(this.pos); this.las = null; this.ny('mark'); return; }
    const i = 'g' in m ? m.g.tr : this.skog.trad.indexOf(m.t); if (this.spar.at(-1) !== i) this.spar.push(i); if (this.spar.length > 5) this.spar.shift();
    if ('g' in m) { this.lage = 'gren'; this.g = m.g; this.t = this.skog.trad[m.g.tr]; this.s = m.s; this.skog.tangent(m.g, m.s, this.c); this.dir = this.c.x * this.hast.x + this.c.z * this.hast.z >= 0 ? 1 : -1; m.g.bv += Math.max(.4, -nere * .52) * (m.s / m.g.L) ** 2 + .35; this.gn.barr(this.pos, 10); } else { this.lage = 'stam'; this.g = null; this.t = m.t; this.h = m.h; this.th = m.th; this.fram.copy(UPP); this.gn.flis(this.pos, 14, 1); }
    this.v = this.m > .2 ? 1.6 : .9; this.las = this.m > .2 ? { x: this.x, y: this.y, d: this.dir } : null; this.stall(); this.off.copy(this.sist).sub(this.pos); this.e.huk = 1; this.skak = f; this.ljud.tramp(); this.ljud.krafs(0, .09); this.ljud.gnag(); this.ny('landat');
  }
  /** Tvärvändning: klorna tar, farten vänds. */
  private tvar() { this.v *= .2; this.e.huk = .8; this.vand = .24; this.skak = Math.max(this.skak, .25); this.ljud.krafs(0, .10); if (this.lage === 'mark') { this.ljud.tass(false, 1); this.gn.barr(this.pos, 12); } else this.gn.flis(this.pos, 9, .9); this.antal.vant++; }
  /** Tummens riktning, eller den gamla om den inte har ändrats. */
  private styr(d: number): number { if (this.m < .15) { return 0; } if (this.las) { const k = (this.x * this.las.x + this.y * this.las.y) / (this.m * Math.hypot(this.las.x, this.las.y) + 1e-6); if (k > .62) return this.las.d; this.las = null; } const t = Math.abs(d) > .22 ? Math.sign(d) : this.m > .4 ? this.dir : 0; /* pekar tummen tvärs över grenen springer ekorren vidare dit den är vänd */ if (t) this.las = { x: this.x, y: this.y, d: t }; return t; }

  steg(dt: number) {
    this.tid += dt; const S = this.skog, I = this.inp; this.x = I.haller ? I.x : 0; this.y = I.haller ? I.y : 0; const J = this.jakt, fast = !!J?.tyst && this.lage !== 'luft'; if (fast) this.x = this.y = 0; this.m = Math.min(1, Math.hypot(this.x, this.y)); const held = I.haller && !fast, slappt = this.holl > .12 && !held && !fast; this.slappT = held ? 0 : this.slappT + dt; this.holl = held ? this.holl + dt : 0; if (held) this.sx = this.x;
    const yw = this.bak > .15 ? Math.atan2(-this.fram.x, -this.fram.z) : this.yaw; /* ser den sig om betyder uppåt ändå framåt */ const sy = Math.sin(yw), cy = Math.cos(yw); let wx = -sy * this.y + cy * this.x, wz = -cy * this.y - sy * this.x; // tummen i världen
    this.tittT = held ? 0 : Math.max(0, this.tittT - dt); if (this.hemat) { const B = this.bo, t = B.trad; if (held || !B.bar || J?.aktiv || this.lage === 'stam' && this.t !== t || this.lage === 'gren' && this.g!.tr !== B.gren.tr && this.ansats < 0) this.hemat = false; else if (this.lage !== 'luft') { this.x = 0; this.y = this.m = 1; this.las = null; if (this.lage === 'mark') { const dx = t.x - this.pos.x, dz = t.z - this.pos.z, l = Math.hypot(dx, dz) + 1e-6; wx = dx / l; wz = dz / l; } else if (this.g) { S.tangent(this.g, this.s, this.c); const l = Math.hypot(this.c.x, this.c.z), r = this.g === B.gren && this.s < S.radie(t, this.g.h) + .3 ? 1 : -1; wx = this.c.x / l * r; wz = this.c.z / l * r; } } }
    this.sist.copy(this.pos); const fore = this.lage; let vill = 0; this.e.huk = damp(this.e.huk, 0, 7, dt); this.e.svang = 0;
    if (this.ansats >= 0) { this.e.huk = 1; this.v = 0; if (this.lage === 'gren' && this.g) this.g.last = this.tyngd(this.g); this.stall(); if ((this.ansats -= dt) < 0) this.hoppa(); }
    else if (this.lage === 'gren' && this.g) {
      const g = this.g; S.tangent(g, this.s, this.c); const l = Math.hypot(this.c.x, this.c.z), r = this.styr((wx * this.c.x + wz * this.c.z) / l / Math.max(.2, this.m)); if (r) { if (r !== this.dir && this.v > .8) this.tvar(); this.dir = r; } vill = r ? mix(1.1, 3.3, ss(.2, .9, this.m)) : 0; this.v = damp(this.v, vill, vill > this.v ? 9 : 12, dt);
      const nara = ss(0, .5, g.L - this.s); if (this.dir > 0) this.v = Math.min(this.v, .25 + 3.2 * nara); this.s += this.v * this.dir * dt; g.last = this.tyngd(g); this.antal.sprang += this.v * dt;
      const ute = this.s > g.L * .52 && this.dir > 0; this.spets = this.dir > 0 && this.s >= g.L - .05; if (this.spets) { this.s = g.L - .04; this.v = 0; this.e.huk = damp(this.e.huk, 1, 16, dt); }
      this.mal = ute ? this.sok(this.pos, this.sikte()) : null; if (this.s > g.L * .5) { if (!this.trotta) { this.trotta = 1; this.antal.utpa++; this.ny('ute'); } }
      if (ute && slappt) this.ansats = this.spets ? .03 : .07;
      else if (this.s < S.radie(this.t!, g.h) + .02 && this.dir < 0) { this.lage = 'stam'; this.th = g.az; this.h = g.h + .10; this.grenMinne = g; this.g = null; this.mal = null; this.spets = false; this.las = this.m > .15 ? { x: this.x, y: this.y, d: 9 } : null; this.fram.copy(UPP); this.ny('stam'); }
      else this.s = Math.max(this.s, S.radie(this.t!, g.h));
      this.stall();
    } else if (this.lage === 'stam' && this.t) {
      const t = this.t; let x = this.x, y = this.y; if (this.las) { const r = this.styr(0); if (r === 9) { x = 0; y = this.m; } }
      const R = S.radie(t, this.h); this.normal(this.th, this.n); const hoger = Math.sign(cy * -this.n.z - sy * this.n.x) || 1; let vh = y, vt = x * hoger; if (this.m < .15) vh = vt = 0; // vt: runt stammen, positivt åt växande vinkel
      const upp = this.uppat && t === this.bo.trad, hogt = this.h > t.topp; if (upp && y > .3) { vt *= .35; vh = Math.max(vh, this.m * .8); } const nasta = this.hemat ? this.bo.gren : !upp && !hogt && y > .3 && Math.abs(x) < .55 * this.m + .05 ? this.grenOver(t) : null; if (nasta) { const da = vrid(nasta.az - this.th) * R, dh = nasta.h - this.h, l = Math.hypot(da, dh) + 1e-6; vt = da / l * this.m; vh = dh / l * this.m; }
      vill = Math.hypot(vh, vt) * (upp || hogt ? 3.6 : 2.5); this.v = damp(this.v, vill, 11, dt); if (vill > .1) { const l = Math.hypot(vh, vt), q = this.v / l; this.h += vh * q * dt; this.th += vt * q * dt / Math.max(.12, R); this.antal.sprang += this.v * dt; this.c.set(-Math.sin(this.th) * vt, vh, Math.cos(this.th) * vt).normalize(); this.fram.lerp(this.c, 1 - Math.exp(-14 * dt)); }
      const tak = this.bo.full && t === this.bo.trad ? t.H - .10 : t.topp; if (this.h >= tak) { this.h = tak; if (tak > t.topp) { this.uppna(); return; } } for (const g of t.grenar) { const da = Math.abs(vrid(g.az - this.th)) * R, dh = Math.abs(g.h - this.h); if (g === this.grenMinne && nasta !== g) { if (dh > .45 || da > .35) this.grenMinne = null; else continue; } if (dh < .13 && da < .12 && (nasta === g || Math.abs(x) > (upp ? .8 : .3) * this.m && this.m > .2)) { this.lage = 'gren'; this.g = g; this.s = S.radie(t, g.h) + .05; this.dir = 1; this.trotta = 0; this.las = { x: this.x, y: this.y, d: 1 }; this.ny('gren'); break; } }
      if (this.lage === 'stam' && this.h < .10) { if (vh < 0) { this.lage = 'mark'; this.v = 1; this.fart.set(0, 0, 0); this.normal(this.th, this.n); const ax = t.x + this.n.x * (R + .16), az = t.z + this.n.z * (R + .16); this.pos.set(ax, mark(ax, az), az); this.fram.copy(this.n); this.las = null; } else this.h = .10; }
      this.stall();
    } else if (this.lage === 'mark') {
      const gm = this.bo.mal(this.pos); if (gm && this.m > .3 && this.y > .5 * this.m) { const g = Math.atan2(-wx, -wz), dx = gm.x - this.pos.x, dz = gm.z - this.pos.z, da = vrid(Math.atan2(-dx, -dz) - g); if (Math.abs(da) < 1.9 && dx * dx + dz * dz > .04) { const n = g + da * .45 * (1 - Math.abs(this.x) / this.m), q = Math.hypot(wx, wz); wx = -Math.sin(n) * q; wz = -Math.cos(n) * q; } } /* rakt fram drar lite mot målet */
      const ra = Math.hypot(this.pos.x, this.pos.z), ox = this.pos.x / (ra + 1e-6), oz = this.pos.z / (ra + 1e-6), ut = wx * ox + wz * oz; if (ra > KANT - 1.6 && ut > -.35 * this.m) { const k = (ut + .5 * this.m) * ss(KANT - 1.6, KANT - .4, ra); wx -= ox * k; wz -= oz * k; } /* i gläntans kant viker den av inåt */
      const l = Math.hypot(wx, wz) + 1e-6; vill = this.m > .15 ? mix(1, 4.1, ss(.2, .95, this.m)) : 0; this.vand -= dt;
      if (vill) { const a = Math.atan2(-this.fram.x, -this.fram.z), da = vrid(Math.atan2(-wx, -wz) - a); if (Math.abs(da) > 1.5 && this.v > 1.6 && this.vand < -.15) this.tvar(); const k = a + da * (1 - Math.exp(-(this.vand > 0 ? 20 : 12) * dt)); this.fram.set(-Math.sin(k), 0, -Math.cos(k)); this.e.svang = Math.max(-1, Math.min(1, da * 1.3)); } else { this.fram.y = 0; this.fram.normalize(); }
      this.v = damp(this.v, vill, vill > this.v ? 9 : 7, dt); const grepp = 1 - Math.exp(-(this.vand > 0 ? 7 : 16) * dt); this.fart.y = 0; this.fart.x += (this.fram.x * this.v - this.fart.x) * grepp; this.fart.z += (this.fram.z * this.v - this.fart.z) * grepp;
      this.pos.addScaledVector(this.fart, dt); this.antal.sprang += this.v * dt; const rr = Math.hypot(this.pos.x, this.pos.z); if (rr > KANT) { this.pos.x *= KANT / rr; this.pos.z *= KANT / rr; }
      for (const t of S.trad) { const dx = this.pos.x - t.x, dz = this.pos.z - t.z, d = Math.hypot(dx, dz), R = S.radie(t, .1) + .13; if (d < R) { if (vill && (wx * dx + wz * dz) / d / l < -.25) { this.lage = 'stam'; this.t = t; this.th = Math.atan2(dz, dx); this.h = .14; this.fram.copy(UPP); this.grenMinne = null; this.las = { x: this.x, y: this.y, d: 9 }; this.ny('stam'); break; } this.pos.x = t.x + dx / d * R; this.pos.z = t.z + dz / d * R; } }
      if (this.lage === 'mark') { const px = this.pos.x, pz = this.pos.z, y = S.hojd(px, pz), k = .5; const lyft = y - this.pos.y; if (Math.abs(lyft) > .03) this.off.y -= lyft; this.pos.y = y; const c = (v: number) => Math.max(-k * .2, Math.min(k * .2, v)); this.d.set(c(S.hojd(px - .1, pz) - S.hojd(px + .1, pz)), .2, c(S.hojd(px, pz - .1) - S.hojd(px, pz + .1))).normalize(); this.upp.lerp(this.d, 1 - Math.exp(-14 * dt)).normalize(); } else this.stall();
      this.mal = null; if (slappt && this.v > 1.7 && this.lage === 'mark') this.skutta();
    } else if (this.lage === 'bo') this.sova(dt, slappt); else if (this.lage === 'topp') this.titta(dt); else this.flyg(dt);
    if (this.lage !== fore && this.lage !== 'luft' && fore !== 'luft') { this.off.add(this.sist).sub(this.pos); if (this.off.length() > .6) this.off.setLength(.6); }
    this.off.multiplyScalar(Math.exp(-11 * dt)); this.vila = this.v < .1 && this.lage !== 'luft' && !this.spets ? this.vila + dt : 0;
    this.vag(); const tog = this.bo.ta(this.a.copy(this.pos).add(this.off)); if (tog) { this.malNu = undefined; this.vag(); this.ljud.chime(this.bo.antal); this.ljud.gnag(); this.gn.barr(tog.pos, 6); this.ny('tog'); }
    if (this.bo.bar && this.lage === 'gren' && this.g === this.bo.gren && this.pos.distanceTo(this.bo.pos) < .62) { this.bo.lamna(); this.e.huk = 1; this.ljud.chime(this.bo.antal + 1); this.ljud.tass(false, 1); this.gn.barr(this.bo.pos, 14); this.v = 0; if (this.bo.full) { this.lage = 'bo'; this.sov = 0; this.mal = null; this.pos.add(this.off); this.off.set(0, 0, 0); this.ny('klart'); } else this.ny('hemma'); }
    const e = this.e; e.pos.copy(this.pos).add(this.off); e.q.setFromRotationMatrix(this.bas()); e.v = this.lage === 'luft' ? 0 : this.v; e.luft = this.lage === 'luft' ? 1 : 0; e.sit = this.lage !== 'stam' && this.vila > .5 ? 1 : 0; e.ata = !J?.aktiv && this.lage !== 'topp' && e.prat < .05 && !this.pratar && !this.bo.bar && this.vila > 2.2 && Math.sin(this.tid * .9) > -.5 && this.lage !== 'stam' ? 1 : 0; e.rund = this.lage === 'gren' && this.g ? 1 / S.grad(this.g, this.s) : this.lage === 'stam' ? 3 : 0;
    if (this.mal && this.lage === 'gren') { this.malPunkt(this.mal, this.visat); e.look = this.visat; } else if (this.lage === 'luft' && this.mal) { this.malPunkt(this.mal, this.visat); e.look = this.visat; } else if (this.lage === 'topp') e.look = this.topp.ornT > 0 && this.topp.ornT < 150 ? this.topp.ornPos : this.pratar && this.uppe > 11 ? this.cam.position : null; else e.look = J?.aktiv && (J.tyst || J.fas === 'ner' || J.gap < 5 && this.v < .2) ? J.plats : this.pratar && this.v < .2 ? this.cam.position : null;
    const gm = this.bo.mal(this.pos), P = this.gn.malP; if (gm) { if (Math.hypot(P.x - gm.x, P.z - gm.z) > .5) P.w = 0; P.set(gm.x, gm.y, gm.z, damp(P.w, 1, 3, dt)); } else P.w = damp(P.w, 0, 4, dt);
    this.gn.mal(this.mal && !('p' in this.mal) && (this.lage === 'gren' || this.lage === 'luft') ? this.visat : null, this.lage === 'luft' ? .5 : 1);
  }
  /** Boet är klart: ekorren kryper in och kikar ut. Dra, så är den ute igen. */
  private sova(dt: number, slappt: boolean) {
    const B = this.bo; this.sov += dt; const k = ss(0, 1.1, this.sov); if (this.sov <= dt + 1e-6) this.inn.copy(this.pos); this.a.copy(B.pos).addScaledVector(B.ut, .062); this.a.y -= .060; this.pos.lerpVectors(this.inn, this.a, k); this.pos.addScaledVector(B.ut, Math.sin(k * Math.PI) * .12); this.pos.y += Math.sin(k * Math.PI) * .22; /* ett litet skutt över grenen och in */ this.off.set(0, 0, 0); this.fram.copy(B.ut); this.upp.copy(UPP); this.v = 0; this.e.kura = k; this.vila = 0;
    if (this.sov > 3.5 && this.m > .3 || slappt && this.sov > 3.5) { this.e.kura = 0; this.lage = 'stam'; this.g = null; this.t = B.trad; this.h = B.gren.h + .42; this.th = B.gren.az + .5; this.fram.copy(UPP); this.v = 0; this.sist.copy(this.pos); this.stall(); this.off.copy(this.sist).sub(this.pos); this.las = null; this.ny('ute2'); }
  }
  /** Högst upp: ekorren sätter sig på spetsen, vänd mot fjället. */
  private uppna() { this.lage = 'topp'; this.uppe = 0; this.vridt = 0; this.drag = 0; this.v = 0; this.g = null; this.mal = null; this.las = null; this.bo.toppad = true; this.e.huk = 1; this.topp.knuff(.10, .06); this.ljud.krafs(0, .08); this.inn.copy(this.sist); this.ny('topp'); }
  private spetsen(o: THREE.Vector3) { const t = this.bo.trad; this.skog.axel(t, t.H - .075, o); return o; }
  /** Dra i sidled för att se sig om. Tryck, eller håll framåt, och den kastar sig ut. Dra neråt så klättrar den ner. */
  private titta(dt: number) {
    this.uppe += dt; this.spetsen(this.a); this.pos.copy(this.a); if (this.uppe <= dt * 1.5) { this.off.copy(this.inn).sub(this.pos); } this.sist.copy(this.pos); this.v = 0; this.upp.copy(UPP); this.b.set(FJALL.x * .62 + FJALL.z * .78, 0, FJALL.z * .62 - FJALL.x * .78); this.fram.lerp(this.b, 1 - Math.exp(-5 * dt)); this.vila = Math.max(this.vila, .6);
    if (Math.abs(this.x) > .2) this.vridt -= this.x * 1.15 * dt; const vill = this.uppe > 3 ? this.y > .55 && Math.abs(this.x) < .5 ? 1 : this.y < -.55 && Math.abs(this.x) < .5 ? -1 : 0 : 0; this.drag = vill && Math.sign(this.drag) === vill ? this.drag + vill * dt : vill * dt; if (this.drag > .55 && this.uppe > this.minst) this.kasta(); else if (this.drag < -.35) this.ner();
  }
  /** så länge ekorren vill visa utsikten innan den hoppar av bara farten */ minst = 5;
  private ner() { const t = this.bo.trad; this.lage = 'stam'; this.t = t; this.h = t.H - .35; this.th = Math.atan2(FJALL.z, FJALL.x) + 2.2; this.fram.set(0, -1, 0); this.sist.copy(this.pos); this.stall(); this.off.copy(this.sist).sub(this.pos); this.ny('ner'); }
  /** Det långa språnget från toppen ner till en gren i ett träd bredvid. */
  private kasta() {
    const S = this.skog, B = this.bo; let b = 1e9, val: Mal | null = null; for (const g of S.grenar) { if (g.tr === B.gren.tr) continue; S.punkt(g, g.L * .7, this.a); const dx = this.a.x - this.pos.x, dz = this.a.z - this.pos.z, d = Math.hypot(dx, dz); if (d < 4 || d > 9.5) continue; const c = Math.abs(vrid(Math.atan2(-dx, -dz) - this.yaw)) * 1.5 + Math.abs(d - 5.5) * .4 - g.h * .35; if (c < b) { b = c; val = { g, s: g.L * .7 }; } }
    this.mal = val; this.t = B.trad; this.spar = [B.gren.tr]; this.topp.knuff(-.35 * Math.sin(this.yaw), -.35 * Math.cos(this.yaw)); this.hoppa(); this.ny('kast');
  }
  private inn = V();
  /** Mården är för nära: ekorren kastar sig undan av sig själv. */
  undan(fran: THREE.Vector3) {
    if (this.lage === 'topp') { this.kasta(); return true; } if (this.lage === 'luft' || this.lage === 'bo' || this.ansats >= 0) return false; const bort = Math.atan2(fran.x - this.pos.x, fran.z - this.pos.z); let m: Mal | null = null;
    for (const v of [0, .7, -.7, 1.4, -1.4, 2.1, -2.1]) { m = this.sok(this.pos, bort + v); if (m) break; }
    if (!m) { let x = this.pos.x - Math.sin(bort) * 2.4, z = this.pos.z - Math.cos(bort) * 2.4; const r = Math.min(1, (KANT - .5) / Math.hypot(x, z)); x *= r; z *= r; m = { p: new THREE.Vector3(x, this.skog.hojd(x, z), z) }; }
    this.mal = m; if (this.lage === 'stam') this.fram.copy(this.upp); if (this.lage !== 'gren') this.g = null; this.las = null; this.holl = 0; this.hoppa(); return true;
  }
  private tyngd(g: Gren) { return .15 * (this.s / g.L) ** 2; }
  private flyg(dt: number) {
    const S = this.skog; this.fri += dt; const h = this.hast; this.e.svang = this.x; if (this.mal) {
      // styr med svansen: håll åt sidan så väljer ekorren en gren däråt, så länge det finns tid
      const u = 1 - this.kvar / this.hel; if (Math.abs(this.x) > .45 && !('p' in this.mal) && u < .55 && u > .08) { const f = Math.atan2(-h.x, -h.z), n = this.sok(this.pos, f - this.x * .8, true); if (n && !this.samma(n)) { this.malPunkt(n, this.a); const d = Math.hypot(this.a.x - this.pos.x, this.a.z - this.pos.z); if (d < 3.4 && d > .9 && this.a.y < this.pos.y + .35) { this.mal = n; const k = Math.max(this.kvar, .42 + d * .13); this.hel = this.hel - this.kvar + k; this.kvar = k; } } }
      if ('g' in this.mal && Math.abs(this.y) > .3) this.mal.s = Math.max(this.mal.g.L * .4, Math.min(this.mal.g.L * .92, this.mal.s));
      const T = Math.max(.03, this.kvar); this.malPunkt(this.mal, this.a); this.b.copy(this.a).sub(this.pos).addScaledVector(h, -T).multiplyScalar(2 / (T * T)); if (this.b.length() > 60) this.b.setLength(60); this.pos.addScaledVector(h, dt).addScaledVector(this.b, .5 * dt * dt); h.addScaledVector(this.b, dt); this.kvar -= dt; if (this.kvar <= .02) { this.landa(this.mal); return; }
    } else { // fritt fall: svansen bromsar, och varje gren i närheten går att gripa
      h.y -= G * dt; if (h.y < -3.6) h.y = damp(h.y, -3.6, 6, dt); const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); h.x += (-sy * this.y + cy * this.x) * 5 * dt; h.z += (-cy * this.y - sy * this.x) * 5 * dt; const l = Math.hypot(h.x, h.z); if (l > 3) { h.x *= 3 / l; h.z *= 3 / l; } this.pos.addScaledVector(h, dt);
      if (this.fri > .3 && h.y < 0) { for (const g of S.grenar) { const t = S.trad[g.tr]; if (g === this.g || Math.abs(t.y + g.h - this.pos.y) > 1.2 || (t.x - this.pos.x) ** 2 + (t.z - this.pos.z) ** 2 > 10) continue; for (const u of [.4, .55, .7, .85]) { S.punkt(g, g.L * u, this.a); if (this.a.distanceTo(this.pos) < .75) { this.mal = { g, s: g.L * u }; this.kvar = this.hel = .24; return; } } } }
      for (const t of S.trad) { const d = Math.hypot(t.x - this.pos.x, t.z - this.pos.z), hh = this.pos.y - t.y; if (d < S.radie(t, hh) + .35 && this.fri > .3 && hh > .3 && hh < t.topp) { this.mal = { t, h: hh - .1, th: Math.atan2(this.pos.z - t.z, this.pos.x - t.x) }; this.kvar = this.hel = .18; return; } }
      const y = S.hojd(this.pos.x, this.pos.z); if (this.pos.y < y + .02) { this.pos.y = y; this.lage = 'mark'; this.antal.fall++; this.g = null; this.fram.set(h.x, 0, h.z).normalize(); this.v = 1.4; this.fart.copy(this.fram).multiplyScalar(1.4); this.e.huk = 1; this.skak = .7; this.ljud.poff(); this.gn.barr(this.pos, 18); this.ny('mossa'); return; }
    }
    this.fram.copy(h).normalize(); this.fram.y *= .75; this.upp.copy(UPP); const sl = this.x * .35; this.upp.x += Math.cos(this.yaw) * sl; this.upp.z -= Math.sin(this.yaw) * sl; this.upp.normalize(); this.e.fas = Math.min(1, 1 - this.kvar / this.hel); if (!this.mal) this.e.fas = .5;
  }
  /** ekorren talar, och tittar då på den som spelar */ pratar = false;
  private samma(m: Mal) { const n = this.mal; return !!n && ('g' in m && 'g' in n && m.g === n.g || 't' in m && 't' in n && m.t === n.t || 'p' in m && 'p' in n); }
  /** Helst en gren ut åt sidan sett från kameran: då följer ögat med utan att bilden snurrar runt. */
  private svang(az: number) { const d = Math.abs(vrid(Math.atan2(-Math.cos(az), -Math.sin(az)) - this.yaw)); return 1.1 * Math.max(0, d - 1.2) + .9 * Math.max(0, .8 - d); }
  /** Nästa gren uppåt när man bara håller framåt. Högst upp blir det närmaste gren. */
  private grenOver(t: Trad): Gren | null { if (this.malGren && t.grenar.includes(this.malGren)) return this.malGren; const m = this.malNu !== null; let b = 1e9, v: Gren | null = null; /* håller man bara framåt leder grenarna mot målet */ for (const g of t.grenar) { if (g === this.grenMinne && !(m && this.kvarVia(g) < 0)) continue; const dh = g.h - this.h; const c = (dh > -.12 ? dh * (m ? .6 : 1) : m ? .8 - dh * .45 : 3 - dh * 1.5) + Math.abs(vrid(g.az - this.th)) * .12 + this.svang(g.az) * (m ? .5 : 1) + (m ? this.kvarVia(g) * 3 : 0); if (c < b) { b = c; v = g; } } return v; }

  /** Kameran håller ekorren i bild hela tiden och är aldrig bakom en stam. */
  /** Den lilla filmen: kameran glider fram till mården och tillbaka igen. */
  film = 0; private filmar = false; private fp = V(); private fq = new THREE.Quaternion(); private fm = new THREE.Matrix4(); private ft = V();
  private filma(dt: number, still: boolean) {
    const J = this.jakt, c = this.cam, S = this.skog, vill = !!J?.film; if (vill && !this.filmar && J) { let b = 1e9; const m = J.plats, e = this.e.pos, mot = J.fas === 'syns', y0 = Math.atan2(m.x - e.x, m.z - e.z) + (mot ? Math.PI : 0), D = mot ? 1.35 : 1.75;
      for (const v of [.4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.2, -2.2]) { const x = m.x + Math.sin(y0 + v) * D, z = m.z + Math.cos(y0 + v) * D; let q = Math.abs(v) * .5; for (const t of S.trad) { const R = S.radie(t, Math.max(.2, m.y - t.y)) + .12; for (const [ex, ez, w] of [[m.x, m.z, 5], [e.x, e.z, mot ? 0 : 1]]) { const vx = ex - x, vz = ez - z, u = Math.max(0, Math.min(1, ((t.x - x) * vx + (t.z - z) * vz) / (vx * vx + vz * vz))); if (Math.hypot(x + vx * u - t.x, z + vz * u - t.z) < R) q += w; } } if (q < b) { b = q; this.fp.set(x, Math.max(m.y + (mot ? .32 : .62), S.hojd(x, z) + .3), z); } } this.ft.copy(m); }
    this.filmar = vill; const T = still ? 1e3 : 1.25; this.film = Math.max(0, Math.min(1, this.film + (vill ? T : -T) * dt)); if (this.film <= 0 || !J) return; const k = this.film * this.film * (3 - 2 * this.film);
    if (vill) { this.ft.lerp(J.plats, 1 - Math.exp(-9 * dt)); if (J.fas !== 'syns') this.fp.y = damp(this.fp.y, Math.min(this.fp.y, J.plats.y + .75), 3, dt); } this.a.copy(this.ft); this.a.y += .13; this.fm.lookAt(this.fp, this.a, UPP); this.fq.setFromRotationMatrix(this.fm); c.position.lerp(this.fp, k); c.quaternion.slerp(this.fq, k); c.updateMatrixWorld(); (S.uni.uCam.value as THREE.Vector3).copy(c.position); this.avst = c.position.distanceTo(this.e.pos);
  }
  private kik = 0;
  kamera(dt: number, direkt = false) {
    const S = this.skog, c = this.cam, bred = c.aspect > 1, still = this.lugn(); let y = this.yaw, k = 2.6, d = bred ? 1.12 : 1.25, l = -.24;
    if (this.lage === 'gren') { y = Math.atan2(-this.fram.x, -this.fram.z); if (this.spets || this.mal) y -= this.sx * (this.holl ? .45 : 0); k = this.v > .3 || this.spets ? 2.7 : .5; l = this.spets || this.mal ? -.17 : -.26; d += this.mal ? .20 : 0; }
    else if (this.lage === 'stam') { const n = Math.atan2(this.upp.x, this.upp.z), f = vrid(n - y), tol = 1.2; y = Math.abs(f) > tol ? y + f - Math.sign(f) * tol : y; k = 2.6; d += .10; l = this.fram.y > .3 ? .10 : -.30; if (this.h > this.t!.topp + 1) { l = mix(l, -.06, ss(.6, .95, this.h / this.t!.H)); d += .25; } }
    else if (this.lage === 'bo') { y = Math.atan2(-this.bo.ut.x, -this.bo.ut.z) + Math.PI + -.12; k = 1.6; d = bred ? .70 : .72; l = -.10; }
    else if (this.lage === 'topp') { const u = still ? 1 : ss(0, 4.5, this.uppe); y = Math.atan2(-FJALL.x, -FJALL.z) + mix(.30, bred ? .16 : -.02, u) + this.vridt; const T = this.topp, op = T.ornPos; if (T.ornT > 27 && T.ornT < 130) { const f = vrid(Math.atan2(this.pos.x - op.x, this.pos.z - op.z) - y); y += Math.max(-.55, Math.min(.55, f)) * .75 * ss(27, 40, T.ornT) * ss(130, 80, T.ornT); } k = 1.5; d = mix(1.2, bred ? 1.45 : 1.55, u); l = mix(-.02, -.06, u); }
    else if (this.lage === 'luft') { const u = Math.min(1, this.kvar / this.hel); y = Math.atan2(-this.hast.x, -this.hast.z) + (still ? 0 : this.sidan * .55 * ss(0, .45, u)); k = 3.1; d += .28; l = -.13 - (still ? 0 : ss(4, 10, -this.hast.y) * .30); } else { if (this.v > .4) y = Math.atan2(-this.fram.x, -this.fram.z); k = this.y > -.35 && this.m > .15 ? 1.5 : 0; /* springer den mot kameran backar bilden i stället för att snurra */ d += .15; l = -.30; }
    const J = this.jakt, ser = !!J?.aktiv && this.lage !== 'luft' && this.lage !== 'topp' && (J.fas === 'syns' || J.fas === 'faller' || J.fas === 'ner' || J.fas === 'jagar' && (J.slutet && this.slappT > .1 || !still && this.slappT > .35 && J.gap > 1.4 && (this.skymd -= dt) < 0)); this.bak = damp(this.bak, ser ? 1 : 0, ser ? 5 : 9, dt); if (ser) { /* ekorren i förgrunden, mården bakom */
      const p = J!.plats, dx = p.x - this.e.pos.x, dz = p.z - this.e.pos.z, l2 = Math.hypot(dx, dz); const y0 = Math.atan2(-dx, -dz); if ((this.bt -= dt) < 0) { /* den fria sidan */ this.bt = .5; let b = 1e9; for (const v of [.3, -.3, .6, -.6, 1.15, -1.15, 1.6, -1.6]) { let q = Math.abs(v) * .5 + (Math.sign(v) === Math.sign(this.bv) ? 0 : .25); const cx = this.e.pos.x + Math.sin(y0 + v) * 1.4, cz = this.e.pos.z + Math.cos(y0 + v) * 1.4; for (const t of S.trad) { const h1 = this.e.pos.y - t.y; if (Math.abs(t.x - cx) > 6 || Math.abs(t.z - cz) > 6) continue; const R = S.radie(t, Math.max(.2, h1)); for (const [ex, ez, w] of [[this.e.pos.x, this.e.pos.z, 4], [p.x, p.z, 1.5]]) { const vx = ex - cx, vz = ez - cz, l = vx * vx + vz * vz, u = Math.max(0, Math.min(.96, ((t.x - cx) * vx + (t.z - cz) * vz) / l)); if (Math.hypot(cx + vx * u - t.x, cz + vz * u - t.z) < R + .06) q += w; } } if (q < b) { b = q; this.bv = v; } } if (b > 4 && J!.fas === 'jagar') this.skymd = 1.2; }
      y = y0 + this.bv; k = still ? 1.2 : 3.4; d = bred ? 1.25 : 1.5; l = Math.max(-.85, Math.min(.25, Math.atan2(p.y - this.e.pos.y, Math.max(.6, l2)) * .8)); }
    const talar = !J?.aktiv && this.pratar && this.v < .2 && this.m < .15 && (this.lage === 'gren' || this.lage === 'mark'); /* när ekorren pratar glider bilden runt till sidan, så att munnen syns. Mindre än ett kvarts varv, så framåt är fortfarande framåt */
    if (talar) { const bak = Math.atan2(-this.fram.x, -this.fram.z), sida = vrid(this.yaw - bak) < 0 ? -1 : 1; y = bak + sida * 1.35; k = 1.5; d -= .28; l = -.12; }
    const titt = this.tittT > 0 && !J?.aktiv && this.lage !== 'luft'; if (titt) { const p = this.bo.pos, e = this.e.pos, l2 = Math.hypot(p.x - e.x, p.z - e.z); y = Math.atan2(-(p.x - e.x), -(p.z - e.z)); k = 3.4; l = Math.max(-.3, Math.min(.42, Math.atan2(p.y - e.y, Math.max(.8, l2)) * .75)); }
    let f = vrid(y - this.yaw); const mx = (ser || titt) && !still ? 3.6 : J?.aktiv ? 2.6 : 1.8, tol = talar || ser || titt ? 0 : this.lage === 'gren' ? this.mal ? .42 : .85 : this.lage === 'luft' ? .30 : 0; f = Math.sign(f) * Math.max(0, Math.abs(f) - tol); /* kameran får stå lite snett: då blir bilden lugnare, och man ser ekorren från sidan */ this.yv = damp(this.yv, Math.max(-mx, Math.min(mx, f * k)), 6, dt); this.yaw += this.yv * dt; this.lut = damp(this.lut, l, ser ? 4 : 2.6, dt); if (direkt) { this.lut = l; this.dist = d; }
    this.a.copy(this.e.pos).addScaledVector(this.lage === 'luft' ? UPP : this.upp, .10); this.a.y += .05; if (direkt) this.fok.copy(this.a); const fk = this.lage === 'luft' ? 11 : 9; this.fok.x = damp(this.fok.x, this.a.x, fk, dt); this.fok.z = damp(this.fok.z, this.a.z, fk, dt); this.fok.y = damp(this.fok.y, this.a.y, fk * .8 + (this.lage === 'luft' ? Math.max(0, -this.hast.y - 3) * 3.2 : 0), dt);
    const cl = Math.cos(this.lut), dx = Math.sin(this.yaw) * cl, dz = Math.cos(this.yaw) * cl, dy = -Math.sin(this.lut) + .10; let bast = d; // bakåt från ekorren
    for (const t of S.trad) { const ox = this.fok.x - t.x, oz = this.fok.z - t.z; if (ox * ox + oz * oz > 14 || this.lage === 'topp' && t === this.bo.trad) continue; const hh = this.fok.y + dy * d * .5 - t.y, R = S.radie(t, Math.max(.2, hh)) + .13, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - R * R, D = B * B - A * C; if (D <= 0) continue; const q = (-B - Math.sqrt(D)) / A, q2 = (-B + Math.sqrt(D)) / A; if (q2 < 0) continue; if (q > .02 && q < bast) bast = Math.max(.42, q); }
    this.dist = damp(this.dist, bast, bast < this.dist ? 12 : 2.2, dt); const D = this.dist; c.position.set(this.fok.x + dx * D, this.fok.y + dy * D, this.fok.z + dz * D);
    for (const t of S.trad) { const h = c.position.y - t.y, ex = c.position.x - t.x, ez = c.position.z - t.z, r = Math.hypot(ex, ez), R = S.radie(t, Math.max(.1, h)) + .10; if (r < R) { c.position.x = t.x + ex / r * R; c.position.z = t.z + ez / r * R; } } const my = S.hojd(c.position.x, c.position.z) + .16; if (c.position.y < my) c.position.y = my;
    this.b.copy(this.fok); this.b.y += (bred ? .06 : .13) + this.kik * (bred ? .006 : .0045); if (ser) { this.sikt.copy(J!.plats); this.sikt.y += .12; } if (this.bak > .01 && J) { /* sikta mellan ekorren och mården, så att båda får plats */ const D1 = this.b.distanceTo(c.position), dd = this.d.copy(this.sikt).sub(c.position).normalize().dot(this.n.copy(this.b).sub(c.position).normalize()), w = Math.min(.5, (bred ? .36 : .15) / Math.max(.01, Math.acos(Math.min(1, dd)))) * this.bak; if (dd > .2) this.b.copy(this.n.lerp(this.d, w).normalize().multiplyScalar(D1).add(c.position)); } c.up.set(0, 1, 0); c.lookAt(this.b); if (!still) { this.skak = damp(this.skak, 0, 9, dt); c.rotateZ(-this.yv * .018 - this.e.svang * (this.lage === 'luft' ? .05 : 0)); c.rotateX(Math.sin(this.tid * 38) * this.skak * .004); }
    this.vid = damp(this.vid, this.lage === 'luft' && !still ? 7 : 0, 3, dt); this.kik = damp(this.kik, this.lage === 'topp' ? bred ? 12 : 17 : 0, 1.1, dt); const fov = (bred ? 50 : 64) + this.vid - this.kik - this.bak * (bred ? 8 : 18); if (Math.abs(c.fov - fov) > .02) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); this.avst = c.position.distanceTo(this.e.pos);
    this.sk = this.topp.skugga(this.e.pos); this.lit = damp(this.lit, mix(.10, 1.05, S.ljus(this.e.pos)) * (1 - .8 * this.sk), direkt ? 1e3 : 9, Math.max(dt, .001)); this.e.lit = this.lit; const u = S.uni; (u.uCam.value as THREE.Vector3).copy(c.position); (u.uDj.value as THREE.Vector3).copy(this.e.pos).addScaledVector(this.upp, .055); (u.uDjF.value as THREE.Vector3).copy(this.fram); this.filma(dt, still);
  }
}
