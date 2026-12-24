import * as THREE from 'three';
import type { Land, Shared } from '../data';
import type { Input } from '../input';
import type { Sound } from '../sound';
import type { Terrain } from '../terrain';
import type { Bjorn } from './bjorn';
import { kulle, type Flack, type Ris } from './ris';
import { BADD, Ide } from './ide';
import { direkt, type Steg } from '../jamn';
import { rivtrad } from './riv';
import type { Skog, Stam } from './skog';
import type { Doft, Yr } from './yr';

/* En höstdag för björnen: sex bärställen, en myrstack och ett ide. Man går med tummen, släpper för att äta och trycker för att resa sig och vädra.
   Nosen är björnens bästa sinne: varje doft blir ett färgat stråk i luften, och man väljer själv vilket man följer. */
const NOS = 105;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export type Handelse = 'ater' | 'hink' | 'myra' | 'myrklar' | 'res' | 'klia' | 'klart' | 'ide' | 'sover' | 'vald' | 'annan' | 'svar';
export const START = { x: -1272, z: 520 }, TOPP = { x: 856, z: -776 };

export class Spel {
  lage: 'meny' | 'ga' | 'ide' = 'meny'; hinkar = 0; fyllt = 0; ater: Flack | null = null; myraKvar = 1; gravt = 0; resT = 0; vinter = 0; rest = 0; idT = 0; steg = 0; stilla = 0; sover = false; slutT = 0; /** den säger något och står still */ pratar = false; kliT = 0; private trad: Stam | null = null; private sida = 0; private front = false;
  ny: (h: Handelse) => void = () => {}; stack: ReturnType<typeof kulle>; hem: ReturnType<typeof kulle>; camYaw = 0; avst = 5; private camP = new THREE.Vector3(); private camL = new THREE.Vector3(); private camD = 4.6; private camH = 1.7; private smask = 0; private nos = new THREE.Vector3(); private v3 = new THREE.Vector3(); private fade = document.createElement('div'); private bytt = false; ide: Ide; private bygge: Steg | null = null; /** trädet där en annan björn har gnuggat sig */ annan!: Stam; hittat = false; svarat = false; /** doften man följer */ vald: Doft | null = null; private poang = [0, 0, 0]; private gar = 0; private tog = false; private mott = 0; private varv = 0; private lika = 0;
  constructor(private land: Land, private shared: Shared, private terr: Terrain, private djur: Bjorn, private skog: Skog, readonly ris: Ris, private yr: Yr, private cam: THREE.PerspectiveCamera, private inp: Input, private ljud: Sound, private scene: THREE.Scene, private lugn: () => boolean) {
    // platserna väljs på riktig mark: plant, glest med träd och på väg mot toppen
    let x = START.x, z = START.z; const G = skog.glantor, mot = Math.atan2(-(TOPP.x - x), -(TOPP.z - z)), valj = (d: number, sida: number) => { let b = -1e9, bx = x, bz = z; for (let i = 0; i < 260; i++) { const a = mot + sida * .55 + Math.sin(i * 7.3) * .75, r = d * (.86 + (i * .618 % 1) * .3), X = x - Math.sin(a) * r, Z = z - Math.cos(a) * r, gx = (land.ground(X + 8, Z) - land.ground(X - 8, Z)) / 16, gz = (land.ground(X, Z + 8) - land.ground(X, Z - 8)) / 16, lut = Math.hypot(gx, gz), t = skog.tat(X, Z); let q = -lut * 6 - Math.abs(t - .42) * 1.2 - Math.abs(turn(a - mot)) * .25; for (let k = 0; k <= 6; k++) { const u = k / 6; if (land.isWater(x + (X - x) * u, z + (Z - z) * u)) q -= 9; } for (const g of G) if (g.z && Math.hypot(g.x - X, g.y - Z) < 34) q -= 5; if (q > b) { b = q; bx = X; bz = Z; } } x = bx; z = bz; return { x, z }; };
    G[0].set(x, z, 7, 0); let n = 1; for (let i = 0; i < 6; i++) { const p = valj(i ? 48 : 26, i % 2 ? 1 : -1); G[n++].set(p.x, p.z, 7.5, 0); ris.lagg(p.x, p.z, 3.4); }
    // myrstacken och den andra björnens tall: åt var sitt håll från första bärstället, så att de tre dofterna kommer från olika håll
    const f0 = ris.flackar[0], f1 = ris.flackar[1], fram = Math.atan2(-(f1.x - f0.x), -(f1.z - f0.z)), sida = (k: number, d: number) => { let b = -1e9, X = f0.x, Z = f0.z; for (let i = 0; i < 160; i++) { const a = fram + k * (.56 + (i * .618 % 1) * .34), r = d + ((i * .381) % 1 - .5) * 22, x = f0.x - Math.sin(a) * r, z = f0.z - Math.cos(a) * r, lut = Math.hypot(land.ground(x + 4, z) - land.ground(x - 4, z), land.ground(x, z + 4) - land.ground(x, z - 4)) / 8; let q = -lut * 6 - skog.tat(x, z) * 1.5 - Math.abs(r - d) * .02 - (land.isWater(x, z) ? 9 : 0); for (const f of ris.flackar) q -= Math.max(0, 16 - Math.hypot(f.x - x, f.z - z)); for (let u = .2; u < 1; u += .2) if (land.isWater(f0.x + (x - f0.x) * u, f0.z + (z - f0.z) * u)) q -= 5; if (q > b) { b = q; X = x; Z = z; } } return { x: X, z: Z, b }; };
    const v = [sida(1, 52), sida(-1, 40), sida(-1, 52), sida(1, 40)], [M, T] = v[0].b + v[1].b > v[2].b + v[3].b ? [v[0], v[1]] : [v[2], v[3]], mx = M.x, mz = M.z; this.annan = { x: T.x, z: T.z, r: .24, h: 5.6, gran: false }; skog.extra.push(this.annan); this.stack = kulle(shared, land, mx, mz, 1.35, 1.05, null); G[n++].set(mx, mz, 5, 0); G[n++].set(T.x, T.z, 5.5, 0);
    const p = valj(105, 0), s = ris.flackar[5]; G[n++].set(p.x, p.z, 8, 0); this.hem = kulle(shared, land, p.x, p.z, 3.3, 1.9, Math.atan2(s.z - p.z, s.x - p.x)); for (const k of [this.stack, this.hem]) scene.add(k.group); this.ide = new Ide(shared, p.x, p.z, land.ground(p.x, p.z), this.hem.hal); scene.add(this.ide.group);
    scene.add(rivtrad(shared, land, this.annan, Math.atan2(f0.x - T.x, f0.z - T.z), skog.sol(this.annan.x, this.annan.z, shared.uSun.value as THREE.Vector3)));
    djur.pos.set(START.x, 0, START.z); djur.yaw = this.camYaw = Math.atan2(-(ris.flackar[0].x - START.x), -(ris.flackar[0].z - START.z)) ; const sv = Math.atan2(-(shared.uSun.value as THREE.Vector3).x, -(shared.uSun.value as THREE.Vector3).z); djur.yaw = sv - .58; this.menyA = sv - .15; djur.onSteg = (_x, _z, fr) => { if (this.lage !== 'meny') ljud.lunk(Math.min(1, djur.v / 4) * (fr ? 1 : .7)); this.steg++; };
    this.fade.style.cssText = 'position:fixed;inset:0;background:#14210f;opacity:0;transition:opacity .7s;pointer-events:none'; document.getElementById('skog')!.after(this.fade); for (const k of [this.stack, this.hem]) k.uni.uSol.value = skog.sol(k.x, k.z, shared.uSun.value as THREE.Vector3);
  }
  /** bygger idet inuti lite i taget medan man letar bär */
  bygg(ms: number) { if (this.ide.klar) return; this.bygge ??= this.ide.bygg(); const t = performance.now(); do if (this.bygge.next().done) return; while (performance.now() - t < ms); }
  /** in under jorden: allt utomhus göms och golvet blir idets */
  private kryp() { this.bytt = true; if (!this.ide.klar) { this.bygge ??= this.ide.bygg(); direkt(this.bygge); } const b = this.djur; for (const o of this.scene.children) if (o !== b.group && o !== this.yr.group) o.visible = false; this.ide.group.visible = true; this.land.extra = (x, z) => this.ide.golv(x, z); b.inne = 1; this.ide.put(b.pos, 4.1, 0); b.yaw = this.ide.yaw(-1, 0); b.v = 1.3; b.look = null; for (let k = 0; k < 60; k++) b.update(1 / 60); this.kamera(0, true); }
  /** dit björnen ska härnäst */
  mal(o: THREE.Vector3): THREE.Vector3 | null {
    if (this.lage !== 'ga') return null; if (this.hinkar >= 6) { const h = this.hem; o.set(h.x + Math.cos(h.hal) * 4.2, 0, h.z + Math.sin(h.hal) * 4.2); o.y = this.land.ground(o.x, o.z) + .6; return o; }
    const f = this.ris.flackar.find(f => f.kvar > .01); return f ? o.set(f.x, this.land.ground(f.x, f.z) + .3, f.z) : null;
  }
  /** Det som luktar just nu, inom räckhåll för nosen. */
  dofter(): { sort: Doft; x: number; z: number; h: number }[] {
    if (this.lage !== 'ga') return []; const P = this.djur.pos, o: { sort: Doft; x: number; z: number; h: number }[] = []; if (this.hinkar >= 6) { const m = this.mal(this.v3)!; return [{ sort: 'hem', x: m.x, z: m.z, h: .6 }]; }
    const f = this.ris.flackar.find(f => f.kvar > .01); if (f) o.push({ sort: 'bar', x: f.x, z: f.z, h: .3 }); if (this.myraKvar > 0) o.push({ sort: 'myra', x: this.stack.x, z: this.stack.z, h: .8 }); if (!this.hittat) o.push({ sort: 'bjorn', x: this.annan.x, z: this.annan.z, h: 1.1 }); return o.filter(d => d.sort === 'bar' || Math.hypot(d.x - P.x, d.z - P.z) < NOS);
  }
  /** stråken syns och man har inte valt än */ get valjer() { return !this.vald && this.yr.strak.some(s => s.till > 0); } get foljer() { return this.yr.strak.some(s => s.till > 0); }
  private vadra() { const D = this.dofter(); this.vald = null; this.gar = 0; this.poang.fill(0); this.yr.strak.forEach((s, i) => { const d = D[i]; s.till = d ? 1 : 0; if (d) { if (s.sort !== d.sort) s.k = 0; s.sort = d.sort; s.mal.set(d.x, this.land.ground(d.x, d.z) + d.h, d.z); } }); }
  /** Man väljer genom att gå: det stråk man går längs blir starkare, de andra tunnas ut. */
  private folj(dt: number, mv: number) {
    const S = this.yr.strak, P = this.djur.pos; if (!this.foljer) return; const D = this.dofter(); for (const s of S) if (s.till > 0 && (!D.some(d => d.sort === s.sort && Math.hypot(d.x - s.mal.x, d.z - s.mal.z) < 1) || Math.hypot(s.mal.x - P.x, s.mal.z - P.z) < 2.6)) s.till = 0;
    if (this.resT > 0 || mv < .3) return; this.gar += dt; if (this.vald) { if (this.gar > 45) for (const s of S) s.till = 0; return; }
    let b = -1; S.forEach((s, i) => { if (s.till <= 0) return; const a = Math.cos(turn(Math.atan2(-(s.mal.x - P.x), -(s.mal.z - P.z)) - this.djur.yaw)); this.poang[i] = Math.max(0, this.poang[i] + (a - .82) * 6 * dt); if (b < 0 || this.poang[i] > this.poang[b]) b = i; }); if (b >= 0 && this.poang[b] > .9) { this.vald = S[b].sort; this.gar = 0; S.forEach((s, i) => { s.till = i === b ? 1.15 : 0; }); this.ny('vald'); } else if (this.gar > 16) for (const s of S) s.till = 0;
  }
  borja() { this.lage = 'ga'; this.stilla = 1; }
  /** en stam nära nog att klia sig mot */
  stam(nara = 2.3) { const P = this.djur.pos; let b = nara, q: Stam | null = null; if (this.lage !== 'ga' || this.kliT > 0 || this.resT > 0 || this.hinkar >= 6) return null; for (const t of this.skog.stammar(P.x, P.z)) { const d = Math.hypot(P.x - t.x, P.z - t.z) - t.r; if (!t.gran && t.h > 4.4 && d < b) { b = d; q = t; } } return q; }
  /** kameran visar björnen framifrån */ get framifran() { return this.front; }
  tryck() { if (this.lage !== 'ga' || this.resT > 0 || this.kliT > 0 || this.inp.haller) return; const A = this.annan, s = this.ater ? null : Math.hypot(A.x - this.djur.pos.x, A.z - this.djur.pos.z) < 3 && this.hinkar < 6 ? A : this.stam(); if (s) { if (s === A && !this.svarat) { this.svarat = true; this.ljud.chime(4); this.ny('svar'); } this.trad = s; this.kliT = 6.4; this.stilla = 1; this.ny('klia'); return; } this.resT = 4.2; this.tog = false; this.rest++; const D = this.dofter(); let sx = 0, sz = 0; for (const d of D) { const x = d.x - this.djur.pos.x, z = d.z - this.djur.pos.z, l = Math.hypot(x, z) || 1, w = d.sort === 'bar' ? 1.3 : 1; sx += x / l * w; sz += z / l * w; } this.mott = Math.hypot(sx, sz) > .3 ? Math.atan2(-sx, -sz) : this.camYaw; this.ny('res'); }
  private stot() { // stammar och kullar
    const P = this.djur.pos; for (const t of this.skog.stammar(P.x, P.z)) { const dx = P.x - t.x, dz = P.z - t.z, d = Math.hypot(dx, dz), r = t.r + .52; if (d < r) { const k = d > 1e-3 ? r / d : 1; P.x = t.x + dx * k; P.z = t.z + dz * k; if (d < 1e-3) P.x += r; } }
    for (const k of [this.stack, this.hem]) { const dx = P.x - k.x, dz = P.z - k.z, d = Math.hypot(dx, dz), r = k.R + .55; if (d < r && d > 1e-3) { P.x = k.x + dx * r / d; P.z = k.z + dz * r / d; } }
  }
  tick(dt: number, tid: number) {
    const b = this.djur, i = this.inp, P = b.pos; this.resT = Math.max(0, this.resT - dt); this.smask -= dt; this.fyllt = damp(this.fyllt, this.hinkar, 3, dt); b.fett = this.fyllt / 6; let mv = 0;
    if (this.lage === 'ga') {
      const m = Math.min(1, Math.hypot(i.x, i.y)); if (m > .12 && this.resT > 0 && this.resT < 3.6) this.resT = 0;
      if (m > .25 && this.kliT > 0 && this.kliT < 5) this.kliT = 0; if (m > .08 && this.resT <= 0 && this.kliT <= 0) { const y = turn(this.camYaw + Math.atan2(-i.x, i.y) - b.yaw), max = 3.1 - 1.0 * Math.min(1, b.v / 10); b.yaw += Math.max(-max, Math.min(max, y * 4)) * dt; mv = Math.pow(m, 1.4) * 10 * (1 - .75 * ss(.7, 2.6, Math.abs(y))); }
      if (this.vand && !this.pratar && this.kliT <= 0) { const y = turn(this.camYaw - b.yaw); if (m > .3 || Math.abs(y) < .12) this.vand = false; else { b.yaw += Math.sign(y) * Math.min(1.7, Math.abs(y) * 3) * dt; mv = .55; } }
      this.stilla = mv > .1 ? 0 : this.stilla + dt;
      // äta: släpp tummen i bärriset
      const f = this.ris.flackar.find(f => f.kvar > .01 && Math.hypot(P.x - f.x, P.z - f.z) < f.r + .7) ?? null, at = this.stilla > .15 && this.resT <= 0 && this.kliT <= 0 && !!f && this.hinkar < 6;
      const sk = this.stack, vid = this.myraKvar > 0 && Math.hypot(P.x - sk.x, P.z - sk.z) < sk.R + 1.5, grav = !at && vid && this.stilla > .15 && this.resT <= 0 && this.kliT <= 0;
      if (at && f) { if (this.ater !== f) { this.ater = f; this.ny('ater'); } if (this.stilla > .6) { this.ris.at(f, Math.max(0, f.kvar - dt / 4.2)); if (this.smask < 0) { this.smask = .34 + Math.random() * .22; this.ljud.smask(); } } if (f.kvar <= .01) { this.hinkar++; this.ater = null; this.ljud.chime(this.hinkar); this.ny(this.hinkar >= 6 ? 'klart' : 'hink'); } } else this.ater = null;
      if (grav) { if (this.gravt === 0) this.ny('myra'); this.gravt += dt; this.myraKvar = Math.max(0, 1 - this.gravt / 5); if (this.smask < 0) { this.smask = .4; this.ljud.smask(); this.ljud.tass(false, 1); } const y = turn(Math.atan2(-(sk.x - P.x), -(sk.z - P.z)) - b.yaw); b.yaw += y * Math.min(1, 3 * dt); if (this.myraKvar <= 0) { this.ljud.chime(3); this.ny('myrklar'); } }
      b.ata = at || grav ? 1 : 0;
      if (this.resT > 0 && this.resT < 3.2 && !this.tog) { this.tog = true; this.vadra(); this.ljud.sniff(); } this.folj(dt, mv); if (!this.hittat && this.hinkar < 6 && Math.hypot(this.annan.x - P.x, this.annan.z - P.z) < 2.8) { this.hittat = true; this.ljud.sniff(); this.ny('annan'); } if (this.resT > 0 && this.resT < 3 && Math.floor(this.resT * 3.2) !== Math.floor((this.resT + dt) * 3.2)) this.ljud.sniff();
      if (this.resT > 0) b.yaw += turn(this.mott - b.yaw) * Math.min(1, 2.2 * dt); b.res = this.resT > .5 ? 1 : 0; b.nosa = b.res;
      // klia ryggen: vänd baken mot stammen, res dig och gnid
      if (this.kliT > 0 && this.trad) { const s = this.trad, f = this.kliT; this.kliT = Math.max(0, f - dt); let dx = P.x - s.x, dz = P.z - s.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; const y = turn(Math.atan2(-dx, -dz) - b.yaw), vand = Math.abs(y) < .25 || f < 4.6; b.yaw += Math.sign(y) * Math.min(Math.abs(y), 3.4 * dt); if (!vand) mv = .5; const D = d + (s.r + (vand ? .69 : 1.05) - d) * (1 - Math.exp(-4 * dt)); P.x = s.x + dx * D; P.z = s.z + dz * D; b.res = vand && this.kliT > .5 ? 1 : 0; b.klia = b.res; this.stilla = 1; if (b.res && Math.floor(f * 1.66) !== Math.floor(this.kliT * 1.66)) this.ljud.tass(false, 1); } else b.klia = 0;
      b.blund = damp(b.blund, b.klia && this.kliT < 4.6 ? .72 : 0, 5, dt); const still = this.kliT > 0; const tm = this.mal(this.v3); b.look = null; if (this.serT && !still) b.look = this.blickT.set(this.annan.x, P.y + 1.7, this.annan.z); else if (this.pratar && !still && b.ata < .5) b.look = this.camP; else if (tm && this.resT <= 0 && !still && mv > .1 && tm.distanceTo(P) < 16) b.look = tm;
      if (this.hinkar >= 6) { this.vinter = Math.min(1, this.vinter + dt / 26); if (tm && Math.hypot(tm.x - P.x, tm.z - P.z) < 2.3) { this.lage = 'ide'; this.idT = 0; b.look = null; this.ny('ide'); } }
      b.v = this.lage === 'ga' ? mv : 0; this.lika = still ? 0 : damp(this.lika, b.v, b.v > this.lika ? 3.2 : 9, dt); if (this.lika < .05) this.lika = 0; if (this.lage === 'ga') b.v = this.lika;
    } else if (this.lage === 'ide') {
      // in i idet, ner till bädden, snurra ett varv, rulla ihop sig och somna
      this.idT += dt; const h = this.hem, c = Math.cos(h.hal), s = Math.sin(h.hal), t = this.idT; this.vinter = Math.min(1, this.vinter + dt / 9); b.res = b.ata = b.nosa = 0;
      if (t < 2.6) { const X = h.x + c * 2.3, Z = h.z + s * 2.3, d = Math.hypot(X - P.x, Z - P.z); b.yaw += turn(Math.atan2(-(X - P.x), -(Z - P.z)) - b.yaw) * Math.min(1, 5 * dt); b.v = d > .3 && t > .3 ? 1.5 : 0; if (t > 1.7) this.fade.style.opacity = '1'; }
      else { if (!this.bytt) this.kryp(); if (t > 2.9) this.fade.style.opacity = '0'; const I = this.ide, u = t - 2.6, dl = this.lod(P), mal = this.v3;
        if (this.varv === 0) { I.put(mal, BADD[0] + .15, BADD[1] + .25); const d = Math.hypot(mal.x - P.x, mal.z - P.z); b.yaw += turn(Math.atan2(-(mal.x - P.x), -(mal.z - P.z)) - b.yaw) * Math.min(1, 3 * dt); b.v = dl > 1.2 ? 1.25 : .8; if (d < .22) { this.varv = 1e-3; } }
        else if (this.varv < 1) { /* ett varv i bädden, som en hund */ b.v = .42; this.varv += dt / 4.2; b.yaw += 6.2832 / 4.2 * dt; if (this.varv >= 1) this.varv = 1; I.put(mal, BADD[0], BADD[1]); P.x += (mal.x - P.x) * .5 * dt; P.z += (mal.z - P.z) * .5 * dt; }
        else { b.v = 0; b.ligg = 1; b.rulla = 1; b.yaw += turn(I.yaw(1, 0) + 3.78 - b.yaw) * Math.min(1, 1.4 * dt); I.put(mal, BADD[0], BADD[1]); P.x += (mal.x - P.x) * 1.2 * dt; P.z += (mal.z - P.z) * 1.2 * dt; } void u; }
      this.lika = 0; if (this.sover) { if (this.slutT > 2.6) document.body.classList.add('natt'); this.slutT += dt; b.blund = damp(b.blund, 1, 1.1, dt); }
    }
    if (this.lage === 'ga') { P.x -= Math.sin(b.yaw) * this.lika * dt; P.z -= Math.cos(b.yaw) * this.lika * dt; this.stot(); } else if (b.v > 0) { P.x -= Math.sin(b.yaw) * b.v * dt; P.z -= Math.cos(b.yaw) * b.v * dt; }
    if (this.land.isWater(P.x, P.z)) { P.x += Math.sin(b.yaw) * this.lika * dt * 1.05; P.z += Math.cos(b.yaw) * this.lika * dt * 1.05; }
    this.shared.uVinter.value = this.vinter; if (this.sover && Math.floor(this.slutT / 4.4) !== Math.floor((this.slutT - dt) / 4.4)) this.ljud.brumma(.35); this.yr.tick(dt, tid, this.bytt ? 0 : this.vinter, b.nosen(this.nos)); if (this.bytt) { this.v3.copy(this.nos); this.v3.y += .1; this.yr.ande(this.v3, this.sover ? .7 : 0); this.ide.skugga.value.set(P.x, P.z, 0, 1); this.ide.natt.value = damp(this.ide.natt.value, this.sover ? 1 : 0, .35, dt); }
    // skuggan och riset under tassarna
    const u = this.terr.uni, r = b.res > .5 ? 1 : 0, S = this.shared.uSun.value as THREE.Vector3, D = u.uDjurS.value as THREE.Vector4; D.x = damp(D.x, r ? .16 : .58, 5, dt); D.y = damp(D.y, r ? .05 : .42, 5, dt); D.z = damp(D.z, r ? 2.05 : .98, 5, dt); const sol = this.skog.sol(P.x, P.z, S); D.w = damp(D.w, this.bytt ? .3 : ss(.3, .9, sol), 6, dt); (u.uDjur.value as THREE.Vector4).set(P.x, P.z, -Math.sin(b.yaw), -Math.cos(b.yaw)); this.ris.djur.set(P.x, P.z, 0, 0); b.lit = this.sken = damp(this.sken, this.bytt ? .10 + .42 * ss(-1.2, .8, this.lod(P)) * (1 - this.ide.natt.value) : sol, 5, dt); this.skog.djur.set(P.x, P.y + .7, P.z);
  }
  private sken = 1;
  kamera(dt: number, nu = false) {
    const b = this.djur, P = b.pos, C = this.cam, hog = C.aspect < 1, L = this.land;
    if (this.lage === 'meny') { const a = this.menyA, d = hog ? 4.3 : 3.9; this.camP.set(P.x - Math.sin(a) * d, 0, P.z - Math.cos(a) * d); this.camP.y = L.ground(this.camP.x, this.camP.z) + 1.0; this.camL.set(P.x - Math.sin(b.yaw) * .42, P.y + (hog ? .42 : .30), P.z - Math.cos(b.yaw) * .42); nu = true; b.look = this.camP; }
    else if (this.bytt) { /* först bakom bädden, med björnen i motljuset, sedan runt till ansiktet. Man kan titta sig omkring med tummen */
      const u = this.varv ? 1 : ss(3.4, .9, this.lod(P)), n = Math.min(1, this.slutT * .08); this.titt = damp(this.titt, this.lugn() ? 0 : this.inp.x * .45, 2.5, dt || 1); const l = -1.45 + u * (hog ? 2.05 : 1.95), q = 1.05 + Math.sin(u * 3.14) * .55 + u * 1.0; let x = l - BADD[0], z = q - BADD[1]; const a = this.titt + (this.lugn() ? 0 : Math.sin(this.idT * .13) * .04), k = 1 - .16 * n, c = Math.cos(a) * k, s = Math.sin(a) * k; [x, z] = [x * c - z * s, x * s + z * c];
      this.ide.put(this.v3, BADD[0] + x, BADD[1] + z, .22 - n * .08); const e = nu ? 1 : 1 - Math.exp(-3.4 * dt); this.camP.lerp(this.v3, e); const f = this.varv < 1 ? 1 - u : 0; b.huvud(this.nos); const w = hog ? .62 : .25; this.v3.set(mix(P.x, this.nos.x, w), P.y + mix(hog ? .16 : .30, .55, f), mix(P.z, this.nos.z, w)); this.camL.lerp(this.v3, nu ? 1 : 1 - Math.exp(-2.2 * dt)); const fov = hog ? 76 : 56; if (Math.abs(C.fov - fov) > .1) { C.fov = fov; C.updateProjectionMatrix(); } }
    else { const i = this.inp, m = Math.hypot(i.x, i.y), fr = m > .1 ? Math.max(0, i.y / m) : 1; if (this.lage === 'ga' && b.v > .2) this.camYaw += turn(b.yaw - this.camYaw) * Math.min(1, (.35 + 1.5 * fr) * dt); let mal = this.camYaw; const A = this.annan, ser = this.hittat && !this.svarat && this.kliT <= 0 && b.v < .3 && Math.hypot(A.x - P.x, A.z - P.z) < 3.2; this.serT = ser ? 1 : 0; if (ser) { this.camYaw += turn(Math.atan2(-(A.x - P.x), -(A.z - P.z)) - this.camYaw) * Math.min(1, 1.6 * dt); mal = this.camYaw; } const onskat = !this.lugn() && this.lage === 'ga' && (this.kliT > 0 || this.pratar && !this.foljer && !ser && this.resT <= 0 && b.ata < .5); if (onskat && !this.front && !this.trangt) { this.sida = this.valjSida(); } if (!onskat) this.trangt = false; const tal = this.front = onskat && !this.trangt; const spana = this.resT > 0 || this.valjer && b.v < .3; if (this.resT > 0) { this.camYaw += turn(this.mott - this.camYaw) * Math.min(1, 1.9 * dt); mal = this.camYaw; } const at = b.ata > .5;
      this.camD = damp(this.camD, (hog ? 4.5 : 4.3) + b.v * .16 + (spana ? hog ? 3.6 : 1.7 : 0) - (at ? 1.1 : ser ? .9 : 0) - (tal ? this.kliT > 0 ? -.3 : .75 : 0) + b.fett * .5, 1.8, dt); if (nu && tal) this.camD = hog ? 3.75 : 3.55; this.camH = damp(this.camH, spana ? hog ? 4.1 : 3.1 : ser ? 2.1 : tal ? this.kliT > 0 ? 1.35 : 1.0 : at ? 1.35 : 1.95, 2, dt); if (nu && tal) this.camH = 1.0; const a = tal ? b.yaw + Math.PI + this.sida : mal + (at ? .5 : ser ? .75 : 0); this.vrid = nu ? a : this.vrid + turn(a - this.vrid) * Math.min(1, (tal ? 2.6 : b.v > .2 ? 4.2 : 3) * dt); const s = Math.sin(this.vrid), c = Math.cos(this.vrid);
      this.v3.set(P.x + s * this.camD, 0, P.z + c * this.camD); this.v3.y = Math.max(P.y + this.camH, L.ground(this.v3.x, this.v3.z) + .9); const k = nu ? 1 : 1 - Math.exp(-7 * dt); this.camP.lerp(this.v3, k); const si = 0; this.v3.set(P.x - s * 1.6 + c * si, P.y + (spana ? 1.0 : ser ? 1.45 : hog ? .95 : 1.0), P.z - c * 1.6 - s * si); if (tal) { const u = this.kliT > 0 ? .1 : .5; this.v3.set(P.x - Math.sin(b.yaw) * u, P.y + (this.kliT > 0 ? hog ? .95 : 1.15 : hog ? .62 : .78), P.z - Math.cos(b.yaw) * u); } this.camL.lerp(this.v3, nu ? 1 : 1 - Math.exp(-(tal ? 3.5 : 6) * dt)); }
    if (this.serT > .01) this.camL.lerp(this.v3.set(this.annan.x, this.camL.y, this.annan.z), this.serT * .12); C.position.copy(this.camP); C.lookAt(this.camL); C.updateMatrixWorld(); this.shared.uCam.value.copy(C.position); this.avst = C.position.distanceTo(P);
  }
  /** Vinkeln framifrån när den pratar: fri sikt, sol i ansiktet och kort väg för kameran. */
  private valjSida() { const P = this.djur.pos, S = this.shared.uSun.value as THREE.Vector3, D = 3.7; let b = -1e9, v = .7; for (const q of [-.55, .55, -.9, .9, -1.25, 1.25]) { const a = this.djur.yaw + Math.PI + q, x = Math.sin(a), z = Math.cos(a); let p = (x * S.x + z * S.z) * .7 - Math.abs(turn(a - this.vrid)) * .16 - Math.abs(q) * .2; for (const t of this.skog.stammar(P.x, P.z)) { const u = Math.max(0, Math.min(D + .6, (t.x - P.x) * x + (t.z - P.z) * z)); if (u > .3 && Math.hypot(P.x + x * u - t.x, P.z + z * u - t.z) < (t.gran ? .7 + t.h * .16 : .8) && !(this.kliT > 0 && t.x === this.trad?.x)) p -= 3; } for (const k of [this.stack, this.hem]) if (Math.hypot(P.x + x * D - k.x, P.z + z * D - k.z) < k.R + .8) p -= 3; p -= Math.max(0, this.land.ground(P.x + x * D, P.z + z * D) - P.y - .5); if (p > b) { b = p; v = q; } } this.trangt = b < -2; return v; }
  /** granar i vägen åt alla håll: då stannar kameran bakom */ private trangt = false; get blick() { return this.camL; }
  /** hur långt ut mot dagen björnen är */ private lod(P: THREE.Vector3) { const h = this.hem; return (P.x - h.x) * Math.cos(h.hal) + (P.z - h.z) * Math.sin(h.hal); } private titt = 0;
  private serT = 0; private blickT = new THREE.Vector3(); private vrid = 0; private menyA = 0; private vand = true; get film() { return this.bytt; }


}
