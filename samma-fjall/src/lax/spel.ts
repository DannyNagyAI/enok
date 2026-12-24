import * as THREE from 'three';
import type { Input } from '../input';
import type { Sound } from '../sound';
import { type Alv, alvS, armO, bredd, HEM, KAM, LIP, mark, mittO, plats, steg, strand, TA, TB, TO, trappY, ytan } from './alv';
import type { Flock, Lax } from './lax';
import { damp, mix, slump, ss, turn } from './ljus';
import type { Yr } from './yr';

/* Laxens resa hem. s är meter uppströms, o är meter åt höger. Den simmar alltid framåt av sig själv; spelaren styr, hoppar och gräver. */
export type Lage = 'vanta' | 'simma' | 'fel' | 'pool' | 'hopp' | 'trappa' | 'grav' | 'agg' | 'var' | 'slut';
const G = 8.5, SOK = 283.2;
export class Spel {
  lage: Lage = 'vanta'; lageT = 0; s = 6; o = 0; y = -1.6; vs = 0; vo = 0; vy = 0; luft = false; /** hur laddat hoppet är */ kraft = 0; pool = 0; la = 0; host = 0; doft = 0; grop = 0; vit = 0; ny: (h: string) => void = () => {}; blick = new THREE.Vector3(); avst = 3; klippt = true; /** ljust när bilden byts */ blink = 0; laddar = false; hoppat = 0; gravT = 0; stilla = 0; agg: THREE.InstancedMesh;
  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private cp = new THREE.Vector3(); private cl = new THREE.Vector3(); private h = { t: 0, s0: 0, o0: 0, y0: 0, s1: 0, o1: 0, y1: 0, vy: 0, T: 0, ok: false, w: 0 }; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private r = slump(3); private bt = 0; private st = 0; private lt = 0; private luktat = false; private sagt = new Set<string>(); private fotad = false; private hal = false; private vila = 0; private sido = 1; private fl: { t: number; o: number; u: boolean; k: number; v: number; ok: boolean }[] = []; private fp: { s: number; o: number; y: number; f: number }[] = []; tid = 0;
  constructor(private alv: Alv, public djur: Lax, public yngel: Lax, private flock: Flock, private yr: Yr, private cam: THREE.PerspectiveCamera, private inp: Input, private ljud: Sound, eggM: THREE.Material, private lugn: () => boolean) {
    this.agg = new THREE.InstancedMesh(new THREE.SphereGeometry(.026, 12, 9), eggM, 46); this.agg.frustumCulled = false; this.agg.visible = false; for (let i = 0; i < 6; i++) this.fl.push({ t: i / 6, o: -6 + i * 2.3, u: false, k: i % 3 === 2 ? 1 : 0, v: 0, ok: i % 2 === 0 }); for (let i = 0; i < 4; i++) this.fp.push({ s: 11 + i * 2.2, o: [-2.4, 2.6, -4.2, 4.4][i], y: [-1.1, -2.2, -2.6, -1.4][i], f: i * 2 });
  }
  private en(k: string) { if (!this.sagt.has(k)) { this.sagt.add(k); this.ny(k); } }
  private till(l: Lage) { this.lage = l; this.lageT = 0; }
  private blinka(f: () => void) { this.blink = 1; f(); this.klippt = true; }
  borja() { this.blinka(() => { this.s = 6; this.o = 0; this.y = -1.7; this.vs = 2; this.till('simma'); this.djur.mesh.visible = true; }); }
  igen() { this.sagt.clear(); this.luktat = this.fotad = this.hal = false; this.host = this.doft = this.grop = this.vit = this.kraft = 0; this.hoppat = 0; this.agg.visible = false; this.yngel.mesh.visible = false; this.luft = false; this.borja(); }
  /** Ett kort tryck: ett skutt upp ur vattnet. */
  tryck() { if (this.lage === 'simma' && !this.luft && this.vy < 3 && !(this.s > 108 && this.s < 126)) { this.vy = 5.4; this.ljud.bubbel(); this.en('skutt'); } }
  /** det spelaren är på väg mot, för pilen */ mal(v: THREE.Vector3): THREE.Vector3 | null { if (this.lage === 'pool' && this.pool === 2 && this.sagt.has('hog')) return v.set(TO, 4.4, -288); return null; }
  tick(dt: number) {
    this.lageT += dt; this.tid += dt; const d = this.djur, L = this.lage; this.blink = Math.max(0, this.blink - dt * 1.5); let takt = 1.3, ut = .055; d.krum = 0; const x = this.inp.x, y = this.inp.y; this.stilla = this.inp.haller ? 0 : this.stilla + dt;
    if (L === 'simma') { [takt, ut] = this.simma(dt, x, y); } else if (L === 'fel') { this.vs = damp(this.vs, -3.6, 2.5, dt); this.s += this.vs * dt; this.vo = 0; this.o = damp(this.o, this.s > 133 ? armO(this.s) : -2.5, 2.2, dt); this.y = damp(this.y, -1.8, 2, dt); takt = 1; if (this.s < 124) { this.vs = 1; this.till('simma'); } }
    else if (L === 'pool') { [takt, ut] = this.iPool(dt, x); } else if (L === 'hopp') { this.hoppa(dt); takt = 3.2; ut = .10; } else if (L === 'trappa') { [takt, ut] = this.iTrappan(dt); } else if (L === 'grav') { [takt, ut] = this.grava(dt); } else if (L === 'agg') this.lagg(dt); else if (L === 'var') this.var_(dt);
    // hur den ligger i vattnet
    if (L !== 'hopp') { const vs = Math.max(1.2, Math.abs(this.vs)), gy = L === 'grav' || L === 'agg' ? .15 : Math.atan2(-this.vo, vs + 1.2), kurs = L === 'simma' ? (this.mittK(this.s + 1) - this.mittK(this.s - 1)) / 2 : 0; const m = gy - Math.atan(kurs); const dy = turn(m - d.yaw); d.yaw += dy * (1 - Math.exp(-5 * dt)); d.boj = Math.max(-.5, Math.min(.5, -dy * 1.5)); const mp = this.luft || this.vy > 2 ? Math.atan2(this.vy, vs + 1.5) : Math.atan2(this.vy, vs + 2); d.pitch = damp(d.pitch, mp, this.luft ? 9 : 5, dt); if (L !== 'grav') d.roll = damp(d.roll, -this.vo * .07, 4, dt); }
    plats(this.s, this.o, this.y, d.pos); d.vattenY = ytan(this.s, this.o); d.fart = this.vs; d.tick(dt, takt, ut); this.andra(dt); this.yr.doft.value = this.doft; this.yr.strom.value = damp(this.yr.strom.value, L === 'trappa' || L === 'var' ? 0 : L === 'grav' || L === 'agg' ? .3 : this.la > .5 ? .25 : 1, 2.5, dt); this.yr.tick(dt);
    if (this.yngel.mesh.visible) { this.yngel.tick(dt, 2.6, .10); }
    // dånet ökar mot fallet
    const nf = L === 'vanta' ? .5 : Math.exp(-Math.abs(this.s - 284) / 26); this.ljud.glid(1.2 + 4.2 * nf, 0);
  }
  private mittK(s: number) { return plats(s, 0, 0, this.b).x; }
  private bubblor(dt: number, n: number) { this.bt -= dt * n; if (this.bt < 0) { this.bt = .5 + this.r() * .8; this.djur.nos(this.a); this.yr.ny(this.a, 2, null, .3, .3, 2, .022, .03, ytan(this.s, this.o)); } }
  private simma(dt: number, x: number, y: number): [number, number] {
    const d = this.djur, yt = ytan(this.s, this.o); this.bubblor(dt, 1);
    // lä bakom stenarna
    let la = 0; for (const q of this.alv.stenar) if (q.r > 1.2) { const ds = q.s - this.s, dd = Math.abs(q.o - this.o); if (ds > .4 && ds < q.r + 5.2 && dd < q.r * 1.05 && this.y < q.y + .5) la = 1; } this.la = damp(this.la, la, 4, dt); if (la && this.s > 30 && this.s < 96) { this.vila += dt; if (this.vila > .35) this.en('vila'); }
    let f = 3.7 + 1.5 * this.la; if (this.s > 326) f = 3.2; /* ut ur trappan: låt strömmen föra laxen mot mitten om man inte styr */ if (this.s > TB && this.s < 350 && this.o > 6 && !this.inp.haller) this.vo = damp(this.vo, -1.1, 3, dt); if (this.s > HEM - 14) f = mix(1.1, 3.2, ss(1, 14, HEM - this.s)); if (this.luft) f = 5;
    // vägskälet: den stannar till och luktar
    this.doft = damp(this.doft, this.s > 92 && this.s < 196 ? 1 : 0, 1.6, dt); if (this.s > 106 && !this.luktat) { this.en('lukt'); f = mix(.35, 3.7, ss(121, 106, this.s)); if (this.lt === 0) this.ljud.chime(1); this.lt += dt; if (this.lt > 6.2) this.luktat = true; } if (this.luktat && this.s > 100 && this.s < 128) f = 2.6;
    this.vs = damp(this.vs, f, 2.6, dt); this.vo = damp(this.vo, this.luft ? x * 1.4 : x * 3.6, 5, dt); this.o += this.vo * dt; this.s += this.vs * dt;
    if (this.luft) { this.vy -= G * dt; this.y += this.vy * dt; if (this.y < yt - .05 && this.vy < 0) { this.luft = false; this.vy *= .45; this.ljud.under(true); this.ljud.plask(.8); this.yr.plask(this.a.copy(d.pos), yt); } }
    else { if (this.vy > 3) { this.vy += 2 * dt; } else { const auto = this.inp.haller ? 0 : (yt - 1.7 - this.y) * .25 * (this.s < 330 ? 1 : .4); this.vy = damp(this.vy, y * 2.4 + auto, 4, dt); } this.y += this.vy * dt; if (this.vy > 3 && this.y > yt - .05) { this.luft = true; this.vy = 5.1; this.ljud.under(false); this.ljud.plask(.6); this.yr.plask(this.a.copy(d.pos), yt, .7); this.en('uppe'); } else if (this.vy <= 3) this.y = Math.min(this.y, yt - .26); }
    // stränder, botten och stenar
    const B = mark(this.s, this.o) + .34; if (!this.luft && this.y < B) { this.y = Math.min(yt - .24, damp(this.y, B, 14, dt)); this.vy = Math.max(this.vy, 0); } const k = strand(this.s, this.o); if (k > -1.3) { const g = strand(this.s, this.o + .2) - strand(this.s, this.o - .2); this.o -= Math.sign(g || this.o) * (k + 1.3) * (1 - Math.exp(-9 * dt)); }
    if (!this.luft) for (const q of this.alv.stenar) { const ds = this.s - q.s, dd = this.o - q.o, R = q.r + .42, l = Math.hypot(ds, dd); if (l < R && this.y < q.y + .22) { const n = dd || .1; this.o += Math.sign(n) * (R - l) * (1 - Math.exp(-10 * dt)) * 1.2; if (q.y < yt - .7) this.y += (q.y + .3 - this.y) * (1 - Math.exp(-5 * dt)); if (l < R * .8) this.vs *= Math.exp(-2.5 * dt); } }
    // fel arm: doften är borta
    if (this.s > 133 && this.s < 190 && Math.abs(this.o - armO(this.s)) < Math.abs(this.o - mittO(this.s) - 1)) { this.doft = damp(this.doft, 0, 5, dt); if (this.s > 146 && !this.luft) { this.ny('fel'); this.till('fel'); } } else if (this.s > 136 && this.s < 190) this.en('ratt');
    if (this.s > 198) this.en('mat'); if (this.s > 232) this.en('fall'); if (this.s > 251.5 && this.s < 300 && !this.luft) { this.pool = 0; this.till('pool'); }
    if (this.s > 330) { this.host = ss(336, 364, this.s); if (this.s > 340) this.en('host'); } if (this.s > HEM - 1.4 && !this.luft) { this.till('grav'); this.en('hem'); }
    return [1.15 + this.vs * .34, .045 + .012 * Math.abs(this.vo) + (this.vy > 3 ? .05 : 0)];
  }
  private iPool(dt: number, x: number): [number, number] {
    const i = this.pool, [l, y0] = LIP[i], ner = this.inp.nere && this.lageT > .5, sista = i === 2; this.bubblor(dt, .8); this.la = damp(this.la, 0, 3, dt);
    if (ner) { this.laddar = true; this.kraft = Math.min(1, this.kraft + dt / .95); } const k = this.kraft, ms = (sista ? SOK : l - 4.3) - k * 1.2; if (sista && !this.sagt.has('trappa') && this.lageT > 1.2 && this.hoppat < 3) this.en('hog');
    this.vs = damp(this.vs, Math.max(-2, Math.min(4.6, (ms - this.s) * 2.2)), 5, dt); this.s += this.vs * dt; this.vo = damp(this.vo, x * 3, 5, dt);
    // trappan hittar man till höger. Den som väntar länge visas dit
    const vag = sista && (this.o > 11.5 || this.hoppat > 2 && this.lageT > 9 && !this.inp.haller); if (vag) this.vo = damp(this.vo, 2.6, 6, dt); this.o += this.vo * dt; this.o = Math.max(-7, Math.min(sista ? 15.2 : 7, this.o)); const my = y0 - .95 - k * .85 + Math.sin(this.tid * 1.3) * .06; this.vy = damp(this.vy, (my - this.y) * 3, 6, dt); this.y += this.vy * dt;
    if (sista && this.o > 14.2) { this.kraft = 0; this.laddar = false; this.till('trappa'); this.en('klart'); return [1.4, .05]; }
    if (this.laddar && !ner) { this.laddar = false; const ok = !sista && k > .55 - .13 * this.hoppat; this.start(ok, k); return [3, .1]; }
    this.djur.krum = -k * .55; return [1.3 + k * 3.2, .05 + k * .035];
  }
  private start(ok: boolean, k: number) { const [l, y0, y1] = LIP[this.pool], h = this.h; h.t = 0; h.s0 = this.s; h.o0 = this.o; h.y0 = this.y; h.w = y0; h.ok = ok; const top = ok ? y1 - y0 + .95 : Math.max(.7, k * (this.pool === 2 ? 2.7 : 1.7)); h.vy = Math.sqrt(2 * G * top); h.y1 = ok ? y1 - .15 : y0 - .15; h.T = (h.vy + Math.sqrt(Math.max(0, h.vy * h.vy - 2 * G * (h.y1 - y0)))) / G; h.s1 = ok ? l + 2.5 : l - 3.6; h.o1 = this.o; this.kraft = 0; this.hoppat++; this.sido = this.o > 1 ? -1 : 1; this.till('hopp'); this.ljud.bubbel(); }
  private hoppa(dt: number) {
    const h = this.h, d = this.djur, A = .34, l = LIP[this.pool][0]; h.t += dt; const sU = l - (this.pool === 2 ? 3.4 : 2.6);
    if (h.t < A) { const u = h.t / A, e = u * u; this.s = mix(h.s0, sU, e); this.y = mix(h.y0, h.w, e); d.pitch = damp(d.pitch, 1.05, 12, dt); d.krum = .3; if (h.t + dt >= A) { this.ljud.under(false); this.ljud.plask(.8); this.yr.plask(plats(this.s, this.o, h.w, this.a), h.w, 1); this.luft = true; } return; }
    const t = h.t - A; this.o = h.o0; const u = Math.min(1, t / h.T); this.s = h.ok ? mix(sU, h.s1, u) : mix(sU, sU + 1.1, Math.sin(u * Math.PI)); this.y = h.w + h.vy * t - .5 * G * t * t; const v = h.vy - G * t; d.pitch = Math.atan2(v, h.ok ? 4 : 2.2) * .92; d.roll = Math.sin(t * 5) * .22 * (this.lugn() ? .3 : 1); d.krum = .28 * Math.sin(t * 6); d.yaw = damp(d.yaw, 0, 6, dt); this.st -= dt; if (this.st < 0) { this.st = .05; this.yr.ny(d.pos, 2, null, 1, .6, 1, .04, .12); }
    if (u >= 1) { this.luft = false; this.y = h.y1; this.vy = -1.2; this.vs = h.ok ? 4 : 1; const yt = h.ok ? LIP[this.pool][2] : h.w; this.ljud.under(true); this.ljud.plask(1); this.yr.plask(plats(this.s, this.o, yt, this.a), yt, 1.2); if (h.ok) { this.pool++; this.hoppat = 0; this.ny('over'); } else { this.ny(this.pool === 2 ? 'hog' : 'kort'); if (this.pool === 2) this.hoppat = 3; } this.till('pool'); d.roll = 0; }
  }
  private halO(k: number) { return this.alv.hal(k); }
  private iTrappan(dt: number): [number, number] {
    const fk = TA + 6 * KAM, mitt = fk + 2.1, nara = Math.exp(-Math.pow((this.s - mitt) / .8, 2)); let f = 2.5; if (this.s > fk - .5 && this.s < mitt + 1.2) f = mix(2.0, .42, nara); this.vs = damp(this.vs, this.o < 13.8 && this.s > 285 ? 0 : f, 4, dt); this.s += this.vs * dt; this.vo = 0;
    const s = this.s, u = (s - TA) / KAM, k = Math.floor(u), fr = u - k; let mo = TO, my = 5 - 1.05; if (s > TA - 2 && s < TB) { const w = (q: number) => q < 0 || q > 7 ? TO : this.halO(q), yv = (q: number) => q < 0 ? 5 - 1.05 : 5 + .5 * q - 1.04; const e = fr < .5 ? 0 : 1; mo = mix(w(k), w(k + 1), ss(.12, .88, fr)); my = mix(yv(k), yv(k + 1), ss(.05, .95, fr)); if (k < 0) { mo = mix(TO, w(0), ss(.45, .95, fr)); my = 5 - 1.05; } void e; } else if (s >= TB) my = 9 - 1.1;
    const o0 = this.o; this.o = damp(this.o, mo, 7, dt); this.vo = (this.o - o0) / Math.max(dt, 1e-3) * .7; const y0 = this.y; this.y = damp(this.y, my, 6, dt); this.vy = (this.y - y0) / Math.max(dt, 1e-3);
    this.vit = damp(this.vit, s > fk - 1 && s < fk + 4 ? 1 : 0, 3, dt); if (s > fk + .3) this.en('rakna'); if (!this.fotad && s > mitt - .1) { this.fotad = true; this.vit = 2.2; this.ny('foto'); } if (s > TB + 4) { this.vs = 3; this.till('simma'); this.klippt = true; }
    return [1.2 + this.vs * .4, .055];
  }
  private grava(dt: number): [number, number] {
    const B = mark(HEM, 0); this.s = damp(this.s, HEM, 2, dt); this.o = damp(this.o, 0, 2, dt); this.vs = damp(this.vs, 0, 3, dt); this.vo = 0; const g = this.lageT > 4 && (this.inp.nere || this.lageT > 13); this.vy = 0; this.y = damp(this.y, B + (g ? .24 : .42), 4, dt); this.djur.roll = damp(this.djur.roll, g ? 1.05 : 0, 4, dt);
    if (g) { this.grop = Math.min(1, this.grop + dt / 3.4); this.gravT -= dt; if (this.gravT < 0) { this.gravT = .09; plats(HEM - .35, (this.r() - .5) * .3, B + .05, this.a); this.yr.ny(this.a, 6, this.b.set(0, .5, 1.1), 1.0, .9, 3, .013, .2); this.yr.ny(this.a, 2, this.b.set(0, .3, 1.3), .5, .5, 5, .34, .2); if (this.r() < .3) this.ljud.tass(false, .8); } this.en('grav'); if (this.grop >= 1) { this.till('agg'); this.ny('agg'); this.agg.visible = true; } }
    return g ? [4.2, .12] : [1.2, .05];
  }
  private lagg(dt: number) {
    const B = mark(HEM, 0), t = this.lageT; this.djur.roll = damp(this.djur.roll, 0, 3, dt); this.y = damp(this.y, B + .46, 2.5, dt); this.vs = damp(this.vs, 0, 3, dt); if (t > 6.5) { this.s += (t - 6.5) * .9 * dt; this.y += .12 * dt; this.vs = 1.4; } this.vy = 0; const n = this.agg.count; for (let i = 0; i < n; i++) { const T = Math.max(0, Math.min(1, (t - .5 - i * .055) / .9)), a = i * 2.4, R = .055 * Math.sqrt(i), x = Math.cos(a) * R, z = Math.sin(a) * R; plats(HEM, 0, 0, this.a); this.a.set(this.a.x + x, mix(B + .34, B - .30 + (i * 7 % 5) * .008 + R * .35, T * T), this.a.z + z + mix(.25, .0, T)); this.agg.setMatrixAt(i, this.m.compose(this.a, this.q, this.b.setScalar(T > 0 ? 1 : 0))); } this.agg.instanceMatrix.needsUpdate = true;
    /* gruset sopas tillbaka */ if (t > 5) this.grop = Math.max(.25, 1 - (t - 5) * .3); if (t > 9) { this.till('var'); this.ny('vinter'); }
  }
  private var_(dt: number) {
    const t = this.lageT, Y = this.yngel, B = mark(HEM, 0); if (t < 2.2) { this.blink = Math.min(1, t * 1.2); return; } if (!Y.mesh.visible) { this.host = 0; this.grop = .3; Y.mesh.visible = true; this.djur.mesh.visible = false; this.klippt = true; for (let i = 0; i < this.agg.count; i++) if (i % 6) this.agg.setMatrixAt(i, this.m.makeScale(0, 0, 0)); this.agg.instanceMatrix.needsUpdate = true; this.ny('var'); }
    if (t < 4) this.blink = Math.max(this.blink, 1 - (t - 2.2) / 1.6); const u = ss(4, 7, t); plats(HEM, 0, 0, this.a); Y.pos.set(this.a.x + .02 + Math.sin(t * .7) * .012 * u, mix(B - .17, B + .035, u) + Math.sin(t * 1.9) * .006 * u, this.a.z - .02 * u); Y.yaw = -.18 + Math.sin(t * .6) * .16; Y.pitch = mix(.9, .10, u); Y.vattenY = 9; if (t > 6.6) this.en('slut'); if (t > 17) { this.till('slut'); this.ny('klar'); } void dt;
  }
  // ---- de andra laxarna ----
  private andra(dt: number) {
    const F = this.flock, fallet = this.lage === 'vanta' || this.s > 214 && this.s < 300, sov = this.s > 300 || this.lage === 'var'; this.fl.forEach((f, i) => { const [l, y0, y1] = LIP[f.k]; if (fallet) f.t += dt / (f.u ? 1 : 1); const P = 3.1 + i * .37; if (f.t > P) { f.t = 0; f.o = (this.r() - .5) * 15; if (this.lage !== 'vanta' && Math.abs(f.o - this.o) < 1.8) f.o += f.o > 0 ? -3.5 : 3.5; f.ok = this.r() > .42; } if (this.lage !== 'vanta' && Math.abs(f.o - this.o) < 3.4 && f.k <= this.pool) f.o = this.o + 3.4 * (f.o > this.o ? 1 : -1); const h = y1 - y0, top = f.ok ? h + .8 : h * .68, T = f.ok ? 1.28 : 2 * Math.sqrt(2 * top / G); let s: number, y: number, p: number; const luft = f.t < T && fallet; if (luft) { const v = Math.sqrt(2 * G * top); y = y0 + v * f.t - .5 * G * f.t * f.t; s = l - 2.5 + (f.ok ? f.t / T * 4.6 : Math.sin(f.t / T * 3.14) * .9); p = Math.atan2(v - G * f.t, 3) * .95; } else { s = l - 5 + Math.sin(this.tid * .5 + i) * .8; y = y0 - 1.5 - (i % 3) * .5; p = .1; } if (luft !== f.u) { f.u = luft; const yv = !luft && f.ok ? y1 : y0; if (this.cam.position.distanceTo(plats(!luft && f.ok ? l + 2.1 : s, f.o, yv, this.a)) < 26) { this.yr.plask(this.a, yv, .55); if (this.lage !== 'vanta') this.ljud.plask(.22); } } plats(s, f.o, y, this.a); F.satt(i, dt, this.a, luft ? 0 : Math.sin(this.tid + i) * .15, p, sov || !luft && this.lage === 'vanta' ? 0 : .84 + i * .035, luft ? 3 : 1.4, luft ? .10 : .05, 0, luft && f.ok && s > l ? y1 : y0, luft ? Math.sin(f.t * 5 + i) * .3 : 0); });
    /* sällskapet i älven */ this.fp.forEach((q, i) => { const med = this.lage === 'simma' && this.s < 252, ms = this.s + [3.6, 1.8, 6.4, 5.2][i] + Math.sin(this.tid * .4 + q.f) * 1.4; if (med && Math.abs(ms - q.s) > 24) q.s = ms + 14; q.s += Math.max(-1, Math.min(8, med ? 2 + (ms - q.s) * .9 : 0)) * dt; let mo = [-2.6, 2.9, -.8, 4.6][i] * (this.s > 108 && this.s < 205 ? .75 : 1) + Math.sin(this.tid * .5 + q.f * 2) * .8 + (q.s > 100 && q.s < 215 ? mittO(q.s) : 0); const W = bredd(q.s) - 2; mo = Math.max(mittO(q.s) - W, Math.min(mittO(q.s) + W, mo)); if (Math.abs(mo - this.o) < 1.1) mo += mo > this.o ? 1.1 : -1.1; for (const t of this.alv.stenar) if (Math.abs(t.s - q.s) < t.r + 1.4 && Math.abs(t.o - mo) < t.r + .5) mo = t.o + (t.r + .6) * Math.sign(mo - t.o || 1); const vo = Math.max(-3, Math.min(3, (mo - q.o) * 1.6)); q.o += vo * dt; const my = Math.max(mark(q.s, q.o) + .45, Math.min(-.45, [-1.2, -2.3, -2.7, -1.5][i] + Math.sin(this.tid * .6 + q.f) * .35)); q.y = damp(q.y, my, 2, dt); plats(q.s, q.o, q.y, this.a); F.satt(6 + i, dt, this.a, Math.atan2(-vo, 4) - Math.atan((this.mittK(q.s + 1) - this.mittK(q.s - 1)) / 2), 0, med || this.lage === 'fel' ? .80 + i * .06 : 0, 2, .055, -vo * .06, 0); }); F.klar();
  }
  // ---- kameran ----
  kamera(dt: number, genast = false) {
    const c = this.cam, d = this.djur, P = d.pos, port = c.aspect < .8, a = this.a, b = this.b, L = this.lage; let fov = port ? 62 : 52, k = 4.2; genast ||= this.klippt; this.klippt = false;
    if (L === 'vanta') { const g = Math.sin(this.tid * .13) * (this.lugn() ? .2 : 1); plats(port ? 250.5 : 249.5, port ? -2.6 + g * .6 : -5.2 + g, 1.1 + g * .1, a); plats(266, port ? .6 : 1.6, port ? 2.1 : 2.4, b); fov = port ? 72 : 50; }
    else if (L === 'hopp' || L === 'pool' && this.pool > 0 && this.s < LIP[this.pool - 1][0] + 6) { /* från sidan, så att både fallet och laxen syns */ const i = L === 'hopp' ? this.pool : this.pool - 1, [l, y0] = LIP[i], sd = this.sido, w = this.lugn() ? .3 : 1; const o = Math.max(-8.4, Math.min(8.4, this.o - sd * (port ? 2.6 : 4.2))); plats(l - (port ? 7.6 : 6.8), o, y0 + 1.05 + Math.max(0, P.y - y0) * .55, a); b.copy(P); b.y = Math.max(P.y, y0 + .3) + .25; b.z -= .5; fov = port ? 62 : 50; k = 9 * w; if (L === 'hopp' && this.lageT < .25) { this.under(dt, port, a, b); k = 5; } }
    else if (L === 'trappa') { const fk = TA + 6 * KAM; if (this.s > fk + 1.15 && this.s < fk + 3.5) { /* i den vita kammaren, där laxarna räknas */ plats(fk + 2.1, TO - 1.42, trappY(fk + 1) - .92, a); b.set(P.x, P.y + .03, mix(P.z, a.z, .15)); fov = port ? 84 : 62; if (!this.hal) { this.hal = true; genast = true; } } else { if (this.hal && this.s >= fk + 3.5) { this.hal = false; genast = true; } plats(this.s - (port ? 2.6 : 3.0), TO - (port ? .4 : 1.2), P.y + (port ? 3.7 : 3.2), a); b.copy(P); b.z -= port ? 1.7 : 1.5; b.x -= port ? .3 : 1.2; b.y += .5; fov = port ? 62 : 52; k = 3.5; if (this.lageT < .05) genast = true; } }
    else if (L === 'grav' || L === 'agg') { const B = mark(HEM, 0), t = Math.min(1, this.lageT / 3); plats(HEM - mix(2.4, port ? 1.5 : 1.35, t), port ? -1.35 : -1.75, B + mix(.9, .95, t), a); plats(HEM + .1, .05, B + .16, b); fov = port ? 62 : 48; k = 2; if (L === 'agg') { const n = ss(0, 2.5, this.lageT); plats(HEM - mix(1.4, .55, n), mix(-1.5, port ? -.95 : -1.15, n), B + mix(.95, .62, n), a); plats(HEM + .05, .05, B - .02, b); } }
    else if (L === 'var' && this.yngel.mesh.visible || L === 'slut') { const B = mark(HEM, 0), t = Math.min(1, this.lageT / 9), D = port ? .36 : .33; plats(HEM, 0, 0, a); const x0 = a.x, z0 = a.z; a.set(x0 - D * mix(1.25, 1, t), B + mix(.16, .10, t), z0 - D * .62); b.set(x0 + .02, B + (port ? .0 : .02), z0 - .02); fov = port ? 50 : 42; k = 3; }
    else this.under(dt, port, a, b);
    if (this.luft && L === 'simma') { k = 6; }
    if (genast) { this.cp.copy(a).sub(P); this.cl.copy(b).sub(P); c.position.copy(a); this.blick.copy(b); c.fov = fov; } else { const fast = L === 'hopp' || L === 'vanta' || L === 'grav' || L === 'agg' || L === 'var' || L === 'slut' || L === 'pool' && this.pool > 0 && this.s < LIP[this.pool - 1][0] + 6, q = 1 - Math.exp(-k * dt); if (fast) { c.position.lerp(a, q); this.blick.lerp(b, 1 - Math.exp(-k * 1.6 * dt)); this.cp.copy(c.position).sub(P); this.cl.copy(this.blick).sub(P); } else { this.cp.lerp(a.sub(P), q); this.cl.lerp(b.sub(P), q); c.position.copy(P).add(this.cp); this.blick.copy(P).add(this.cl); } c.fov = damp(c.fov, fov, 2.5, dt); }
    // aldrig mitt i ytan
    if (L !== 'vanta') { const cs = alvS(c.position.x, c.position.z), wy = this.ytaVid(c.position), h = c.position.y - wy; if (Math.abs(h) < .16) c.position.y = wy + (h > 0 ? .16 : -.16); void cs; }
    this.avst = c.position.distanceTo(P); c.updateProjectionMatrix(); c.lookAt(this.blick); c.updateMatrixWorld();
  }
  ytaVid(p: THREE.Vector3) { const s = alvS(p.x, p.z); return s > TA - 1 && s < TB + .8 && Math.abs(p.x - TO) < 1.8 ? trappY(s) : steg(s); }
  private under(dt: number, port: boolean, a: THREE.Vector3, b: THREE.Vector3) {
    void dt; const P = this.djur.pos, i = this.lage === 'pool' && this.pool === 2, sd = this.o > 3 && !i ? -1 : 1, bak = port ? 1.95 : 1.8, si = (port ? 1.0 : 1.45) * sd; plats(this.s - bak, this.o + si, this.y + .34, a); const cs = this.s - bak, co = this.o + si, wy = ytan(cs, co), B = mark(cs, co); if (this.luft) a.y = Math.max(wy + .3, this.y + .1); else if (this.lage === 'pool' || this.lage === 'hopp') a.y = Math.min(this.y + .05, wy - .4); else a.y = Math.min(wy - .32, Math.max(B + .35, a.y)); b.copy(P); b.z -= port ? .12 : .9; b.x -= sd * (port ? .05 : .15); b.y += this.lage === 'pool' ? .55 : .10; if (this.lage === 'fel') { b.z += .8; }
  }
}
