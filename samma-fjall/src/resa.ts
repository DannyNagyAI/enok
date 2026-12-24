import * as THREE from 'three';
import { ANG_AT, type Ang } from './ang';
import type { Pose } from './eagle';
import type { Flight } from './flight';
import { DEN_AT } from './glsl';
import { bild, varmResten } from './jamn';
import { Menu } from './meny';
import { Motes } from './motes';
import { orn } from './ornspel';
import { tillbaka } from './start';
import type { Blick, Djur, Spel, Varld } from './varld';
import { Voice } from './voice';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ORDNING: Djur[] = ['lammel', 'rav', 'orn'];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const PEAK = V(184, 1797, 1544), PLATS = V((ANG_AT[0] + DEN_AT[0]) / 2, 0, (ANG_AT[1] + DEN_AT[1]) / 2);

/** En kurva genom tid och rum som aldrig svänger förbi sina punkter. Kameran kan stå still en decimeter över marken och sedan korsa hela fjället utan ryck. */
class Bana {
  private m: THREE.Vector3[];
  constructor(private k: { t: number; p: THREE.Vector3 }[]) {
    const n = k.length, d = k.slice(1).map((b, i) => b.p.clone().sub(k[i].p).divideScalar(b.t - k[i].t));
    this.m = k.map((_, i) => i === 0 || i === n - 1 ? V() : V(...(['x', 'y', 'z'] as const).map(c => { const a = d[i - 1][c], b = d[i][c]; if (a * b <= 0) return 0; const h0 = k[i].t - k[i - 1].t, h1 = k[i + 1].t - k[i].t, w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); }) as [number, number, number]));
  }
  at(t: number, o: THREE.Vector3) {
    const k = this.k; let i = 0; while (i < k.length - 2 && t > k[i + 1].t) i++; const h = k[i + 1].t - k[i].t, s = Math.min(1, Math.max(0, (t - k[i].t) / h)), s2 = s * s, s3 = s2 * s;
    return o.set(0, 0, 0).addScaledVector(k[i].p, 2 * s3 - 3 * s2 + 1).addScaledVector(this.m[i], (s3 - 2 * s2 + s) * h).addScaledVector(k[i + 1].p, 3 * s2 - 2 * s3).addScaledVector(this.m[i + 1], (s3 - s2) * h);
  }
}
type Flyg = { bana: Bana; T: number; t: number; fran: Blick; till: Djur | 'meny'; mal: Blick | null; /** när nästa djur tar över bilden */ byt: number; bytt: boolean; vanta: number; slut: boolean; las: { t: number; v: THREE.Vector3; w: number }[]; av?: { p: THREE.Vector3; q: THREE.Quaternion } };

/** Dagen på fjället: menyn, djuren ett efter ett, och örnen som bär blicken mellan dem. */
export class Resa {
  meny: Menu; private spel!: Spel; private byggda = new Map<Djur, Promise<Spel>>(); private klara = new Map<Djur, Spel>(); private sedda = new Set<Djur>(); private flyg: Flyg | null = null; private upptagen = false;
  private cam: THREE.PerspectiveCamera; private time = 40; private rost: Voice; private sagt = 0; private ridan = document.getElementById('ridan')!; private ljus: Motes[] = [];
  // örnen under resan
  private E = V(); private Ev = V(0, 0, -1); private EP: Pose = { flap: 0, amp: .25, fold: 0, turn: 0, lookYaw: 0, lookPitch: 0, tail: .1, load: 1, time: 0, stand: 0, wing: 0, legs: 0, step: 0, walk: 0, crouch: 0, mouth: 0 }; private bank = 0; private yaw = 0; private pit = 0;
  private a = V(); private b = V(); private q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private sikt = V(0, 0, -1); private forr = V(); private forrE = V(); private sistaQ = new THREE.Quaternion();

  constructor(private v: Varld, djur: Djur) {
    this.cam = v.camera; const sr = document.getElementById('rost')!; this.rost = new Voice(() => v.sound.voiceOut(), t => { sr.textContent = t; }, k => k === 'dar' || k === 'alla' || k === 'ut');
    this.meny = new Menu(djur, v.input, v.sound, d => this.borja(d), () => this.hem(), v.calm.matches, v.test); v.ram = dt => { this.meny.frame(dt, v.camera); v.hero = this.meny.hero; }; v.input.onFirst = () => document.body.classList.add('flyger');
    PLATS.y = v.land.height(PLATS.x, PLATS.z); for (let i = 0; i < 2; i++) { const l = new Motes(v.shared); l.mesh.visible = false; v.scene.add(l.mesh); this.ljus.push(l); }
    if (v.test) Object.assign(window, { resa: this });
  }
  /** Bygger ett djurs värld, lite i taget. */
  private bygg(d: Djur) {
    let p = this.byggda.get(d); if (!p) {
      p = (async () => { const s = await (d === 'orn' ? orn(this.v) : d === 'rav' ? (await import('./ravspel')).rav(this.v) : (await import('./lammelspel')).lammel(this.v)); if (s !== this.spel) s.grupp.visible = false; return s; })();
      this.byggda.set(d, p);
    } return p;
  }
  /** Bygger nästa djur i förväg och värmer upp det, så att det är klart när resan börjar. */
  async forbered(d: Djur) { if (this.klara.has(d)) return; const s = await this.bygg(d); if (!this.v.test) await varmResten(this.v.r, this.v.scene, this.cam, s.grupp, () => this.meny.paused); this.klara.set(d, s); }
  /** direkt: bara ett djur, för prov. */
  async oppna(direkt: boolean) { const d = direkt ? this.meny.djur : 'orn'; this.v.menyn = !direkt; this.spel = await this.bygg(d); this.klara.set(d, this.spel); this.meny.nu(d); this.v.ren(); this.spel.in(); }
  /** Samma bild en gång till, utan att tiden går. */ omrita() { this.spel.draw(1 / 60, true); }
  /** Öppningsbilden börjar när örnen har solen och Helags framför sig. */
  async forsta(hero = false) { if (hero) { let t = performance.now(); for (let i = 0; i < 470; i++) { this.spel.step(1 / 60, 1 / 60); if (performance.now() - t > 9) { await bild(); t = performance.now(); } } } this.v.hero = this.meny.hero; this.v.entre = hero && !this.v.calm.matches ? 1 : 0; this.spel.step(1 / 60, 1 / 60); this.spel.draw(1, true); }

  // --- början: menyn släpper taget och det bär av
  private borja(d: Djur) {
    const { v } = this; v.quality.vila(1.5); v.sound.start(); this.v.menyn = false; this.sedda.clear(); this.sagt = 0;
    if (v.test && this.spel.djur === d) return this.tumme();
    if (d === 'orn') { const f = (this.spel as unknown as { plats: Flight }).plats; if (Math.hypot(f.pos.x - 3150, f.pos.z - 3050) < 900) return this.tumme(); }
    this.res(d);
  }
  private tumme() { const { input } = this.v; input.used = false; document.body.classList.remove('flyger', 'resa'); input.open = true; this.meny.nu(this.spel.djur); this.spel.begin(); }
  /** Tillbaka till menyn mitt i dagen. */
  private hem() { void this.morker(true, async () => { this.stang(); this.flyg = null; this.v.efter = null; this.rost.stop(); if (this.spel.djur !== 'orn') this.lamna(); this.sedda.clear(); this.spel = await this.nyOrn(); this.menyn(false); }); }
  /** En ny dag för örnen: samma fjäll, men berättelsen börjar om. */
  private async nyOrn(plats?: THREE.Vector3, yaw = 0) { for (const s of this.klara.values()) this.bort(s); this.klara.clear(); this.byggda.clear(); this.v.menyn = true; const s = await this.bygg('orn'); this.klara.set('orn', s); if (plats) { const f = (s as unknown as { plats: Flight }).plats; f.pos.copy(plats); f.yaw = yaw; } this.v.ren(); s.in(); s.draw(1, true); return s; }
  private bort(s: Spel) { s.ut(); s.grupp.removeFromParent(); }
  private menyn(allt: boolean) { document.body.classList.remove('resa', 'flyger'); this.v.input.open = this.v.input.used = false; this.v.menyn = true; tillbaka(allt); this.meny.visa(this.sedda); void this.forbered(this.meny.djur); }
  private lamna() { this.v.input.halt(); this.spel.ut(); this.v.ren(); }

  /** Mörkt en kort stund, som när man blinkar. */
  private async morker(ljus: boolean, g: () => void | Promise<void>) {
    this.upptagen = true; this.ridan.classList.toggle('ljus', ljus); this.ridan.classList.add('pa'); await new Promise(k => setTimeout(k, 340)); await g(); await bild(); await bild(); this.ridan.classList.remove('pa'); this.upptagen = false;
  }

  // --- vidare: djuret är hemma, och spelaren väljer: ett nytt djur, eller mer av samma
  private vidare() {
    const d = this.spel.djur; this.sedda.add(d); const i = ORDNING.indexOf(d), n = [1, 2].map(k => ORDNING[(i + k) % 3]).find(x => !this.sedda.has(x)); this.v.input.halt(); this.valet = true; if (n) void this.forbered(n);
    this.meny.val(d, n, this.sedda, val => { this.stang(); if (val === 'mer') { this.v.input.open = true; this.spel.mer(); } else { if (val !== 'meny') this.nytt(val); this.res(val); } });
  }
  private valet = false;
  private stang() { this.valet = false; this.meny.val(); }
  /** Ett djur som man redan har varit får en ny dag. Det måste byggas om, för berättelsen har redan hänt. */
  private nytt(d: Djur) { const s = this.klara.get(d); if (!s || !this.sedda.has(d)) return; s.grupp.removeFromParent(); this.klara.delete(d); this.byggda.delete(d); }
  private res(till: Djur | 'meny') {
    document.body.classList.add('resa'); this.v.input.halt(); if (till !== 'meny') void this.forbered(till); else this.rost.forbered('dar', 'alla', 'ut');
    if (this.spel.under() || this.v.calm.matches) void this.morker(!this.spel.under(), async () => { this.lyft(till); if (this.v.calm.matches && till !== 'meny') await this.still(till); }); else this.lyft(till);
  }
  /** Minskad rörelse: ingen flygning, bara en mjuk toning till nästa plats. */
  private async still(till: Djur) {
    this.flyg = null; await this.forbered(till); this.taOver(till); this.spel.draw(1, true); this.v.efter = null; this.tumme();
  }
  /** Lägger vägen över fjället dit bort: mjuk fart, och alltid högt över det som kommer under. */
  private fard(K: { t: number; p: THREE.Vector3 }[], till: THREE.Vector3, slut: number) {
    const a = K[K.length - 1], N = 9, n = Math.max(1, Math.round(a.p.distanceTo(till) / 20)), h: number[] = []; for (let i = 0; i <= n; i++) h.push(this.hojd(a.p.x + (till.x - a.p.x) * i / n, a.p.z + (till.z - a.p.z) * i / n));
    const u = (i: number) => { const x = i / N; return .5 * x + .5 * x * x * (3 - 2 * x); };
    for (let i = 1; i < N; i++) { const p = a.p.clone().lerp(till, u(i)); let m = 0; for (let k = Math.floor(u(i - 1.4 < 0 ? 0 : i - 1.4) * n); k <= Math.min(n, Math.ceil(u(Math.min(N, i + 1.4)) * n)); k++) m = Math.max(m, h[k]); const luft = 70 * Math.min(1, i / 3, (N - i) / 3); p.y = Math.max(p.y, m + 14 + luft); K.push({ t: a.t + (slut - a.t) * i / N, p }); }
    K.push({ t: slut, p: till });
  }
  private hojd(x: number, z: number) { return this.v.land.height(x, z); }
  private lyft(till: Djur | 'meny') {
    const { v, cam } = this, fran0 = this.spel.djur, orn0 = fran0 === 'orn' && this.v.eagle.mesh.visible; const eag = v.eagle.mesh.position.clone(), eq = v.eagle.mesh.quaternion.clone(); if (orn0) this.time = v.shared.uTime.value as number;
    this.time = v.shared.uTime.value as number; this.lamna(); cam.updateMatrixWorld(); const fran = v.blick(), a = fran.p, nara = till !== 'meny' && till !== 'orn' && !orn0, K: { t: number; p: THREE.Vector3 }[] = [{ t: 0, p: a.clone() }]; let T: number, vanta: number, byt: number, mal: Blick | null = null; const las: Flyg['las'] = [];
    v.eagle.mesh.visible = true; const f = V(0, 0, -1).applyQuaternion(fran.q).setY(0).normalize(); if (orn0) { this.E.copy(eag); this.Ev.set(0, 0, -1).applyQuaternion(eq); this.yaw = Math.atan2(-this.Ev.x, -this.Ev.z); } else { this.E.copy(a).addScaledVector(f, -30).add(V(-f.z * 26, 34, f.x * 26)); this.Ev.copy(f); this.yaw = Math.atan2(-f.x, -f.z); } this.bank = this.pit = 0; this.sikt.copy(f); this.forr.copy(a); this.forrE.copy(a);
    if (till === 'meny') { // slutet: tillbaka över platserna där man nyss var, sedan upp mot toppen i kvällssolen
      const P = PLATS, A = V(ANG_AT[0], 0, ANG_AT[1]), D = V(DEN_AT[0], 0, DEN_AT[1]); A.y = this.hojd(A.x, A.z); D.y = this.hojd(D.x, D.z); const d = D.clone().sub(A).setY(0).normalize(), n = V(-d.z, 0, d.x), at = (o: THREE.Vector3, k: number, m: number, h: number) => o.clone().addScaledVector(d, k).addScaledVector(n, m).add(V(0, h, 0));
      K.push({ t: 2.6, p: a.clone().add(V(0, 26, 0)).addScaledVector(P.clone().sub(a).setY(0).normalize(), 22) }); this.fard(K, at(A, -46, 9, 25), 13.4); K.push({ t: 16, p: at(A, -24, 8, 19) }, { t: 21, p: at(D, -28, -7, 17) });
      const u = PEAK.clone().sub(P).setY(0).normalize(), e = P.clone().addScaledVector(u, 420); e.y = this.hojd(e.x, e.z) + 210; K.push({ t: 25, p: at(D, -8, -40, 40) }, { t: 32, p: P.clone().addScaledVector(u, 110).add(V(0, 120, 0)) }, { t: 43, p: e }); T = 43; vanta = 99; byt = 40.5;
      las.push({ t: 11, v: A, w: 0 }, { t: 13.2, v: A, w: 1 }, { t: 15.9, v: A, w: 1 }, { t: 17.3, v: D, w: 1 }, { t: 21.5, v: D, w: 1 }, { t: 26, v: PEAK, w: 1 }, { t: 60, v: PEAK, w: 1 }); this.rost.preload();
      if (v.calm.matches) { // stilla bild över båda platserna
        const s = at(A, -40, 12, 24), m = A.clone().lerp(D, .35); fran.p.copy(s); fran.q.setFromRotationMatrix(this.m.lookAt(s, m, V(0, 1, 0))); fran.fov = cam.aspect < 1 ? 64 : 52; this.forr.copy(s); this.forrE.copy(s); this.sikt.copy(m).sub(s).normalize(); this.E.copy(s).addScaledVector(this.sikt, 7); K.splice(0, K.length, { t: 0, p: s }, { t: 43, p: s.clone() }); las.splice(0, las.length, { t: -1, v: m, w: 1 }, { t: 99, v: m, w: 1 });
      }
      for (const s of this.klara.values()) if (s.djur !== 'orn') s.grupp.visible = true;
    } else {
      const s = this.klara.get(till), at = till === 'lammel' ? V(ANG_AT[0], 0, ANG_AT[1]) : till === 'rav' ? V(DEN_AT[0], 0, DEN_AT[1]) : V(3150, 0, 3050); at.y = this.hojd(at.x, at.z); void s;
      if (nara) { // rakt upp ur gräset: där borta ligger lyan
        const d = at.clone().sub(a).setY(0).normalize(), n = V(-d.z, 0, d.x); K.push({ t: 1.6, p: a.clone().add(V(0, .55, 0)) }, { t: 4.6, p: a.clone().addScaledVector(d, -7).addScaledVector(n, 4).add(V(0, 9, 0)) }, { t: 8.2, p: a.clone().lerp(at, .45).addScaledVector(n, 13).setY(Math.max(a.y, at.y) + 15) }); las.push({ t: 1.2, v: at, w: 0 }, { t: 4.4, v: at.clone().add(V(0, .6, 0)), w: 1 }, { t: 10, v: at.clone().add(V(0, .6, 0)), w: 1 }, { t: 20, v: at, w: 1 }); T = 13; vanta = 8.2; byt = 9;
      } else {
        const d = at.clone().sub(a).setY(0), L = d.length(); d.divideScalar(L); const kliv = orn0 ? 60 : 24; if (!orn0) K.push({ t: 1.5, p: a.clone().add(V(0, 1.1, 0)) }); K.push({ t: orn0 ? 2.4 : 4, p: a.clone().addScaledVector(d, kliv).add(V(0, orn0 ? 34 : 20, 0)) }); const ned = at.clone().addScaledVector(d, till === 'orn' ? -190 : -46).setY(till === 'orn' ? at.y + 260 : at.y + 30); this.fard(K, ned, 12.6); T = till === 'orn' ? 15 : 17.6; vanta = 12.2; byt = till === 'orn' ? 12.6 : 13.2;
        if (till !== 'orn') las.push({ t: 9.4, v: at, w: 0 }, { t: 12.4, v: at.clone().add(V(0, .4, 0)), w: 1 }, { t: 14.8, v: at.clone().add(V(0, .3, 0)), w: 1 }, { t: T + 5, v: at.clone().add(V(0, .3, 0)), w: 1 });
      }
      K.push({ t: T, p: till === 'orn' ? K[K.length - 1].p.clone().addScaledVector(at.clone().sub(a).setY(0).normalize(), 62).add(V(0, -6, 0)) : at.clone().add(V(0, 1.5, 0)) });
    }
    this.flyg = { bana: new Bana(K), T, t: 0, fran, till, mal, byt, bytt: false, vanta, slut: till === 'meny', las }; this.K = K; this.sagt = 0; for (let i = 0; i < 4; i++) setTimeout(() => v.sound.chime(i), 300 + i * 340);
  }
  private K: { t: number; p: THREE.Vector3 }[] = [];
  /** Kurvans sista punkt flyttas dit nästa djurs kamera verkligen står. */
  private landa(b: Blick) { const f = this.flyg!; f.mal = b; this.K[this.K.length - 1].p.copy(b.p); const n = this.K.length, u = this.K[n - 2]; void u; f.bana = new Bana(this.K); }
  private taOver(d: Djur) { this.v.ren(); this.spel = this.klara.get(d)!; if (d === 'orn') (this.spel as unknown as { plats: Flight }).plats.beenHome = false; this.spel.in(); this.meny.nu(d); }

  private flygsteg(dt: number) {
    const f = this.flyg!, { v, cam, E, Ev, a, b } = this, redo = f.till === 'meny' || this.klara.has(f.till), fart = redo ? 1 : Math.min(1, Math.max(.04, (f.vanta - f.t) * .7)); f.t = Math.min(f.T, f.t + dt * fart); const t = f.t; this.time += dt;
    // nästa djur ställer sig på plats, och kurvan får sitt riktiga slut
    if (redo && !f.mal && f.till !== 'meny' && t < f.byt) { const s = this.klara.get(f.till)!; if (s.dorr) { s.grupp.visible = true; const d = s.dorr(); this.landa(d); } else if (f.till === 'lammel') { s.grupp.visible = true; } }
    f.bana.at(t, a); const spelar = f.bytt && !this.spel.dorr;
    // blicken: först som djuret, sedan framåt längs vägen eller mot platsen, till sist som nästa djur
    b.copy(a).sub(this.forr); this.forr.copy(a); const l = Math.hypot(b.x, b.z); if (l > dt * .8) { b.divideScalar(l); b.y = Math.max(-.32, Math.min(.12, b.y * .45 - .08)); this.sikt.lerp(b.normalize(), 1 - Math.exp(-2.2 * dt)).normalize(); }
    const bl = this.b.copy(this.sikt), L = f.las; if (L.length > 1 && t > L[0].t && t < L[L.length - 1].t) { let i = 0; while (i < L.length - 2 && t > L[i + 1].t) i++; const k = ss(L[i].t, L[i + 1].t, t), w = L[i].w + (L[i + 1].w - L[i].w) * k, c = V().copy(L[i].v).lerp(L[i + 1].v, k).sub(a).normalize(); bl.lerp(c, w).normalize(); }
    this.m.lookAt(V(), bl, cam.up); this.q.setFromRotationMatrix(this.m); const inn = ss(0, f.slut || f.fran.p.y > a.y + 9 ? 3 : 3.4, t), Q = f.fran.q.clone().slerp(this.q, inn), tall = cam.aspect < 1; let fov = f.fran.fov + ((tall ? 64 : 52) - f.fran.fov) * ss(0, 4, t);
    const kam = (dt2: number) => { // sista biten: bilden är redan nästa djurs, kameran glider in i dess blick
      const g = f.mal ?? v.blick(), k = ss(f.byt, f.T, t); if (spelar && f.till === 'orn') { f.av ??= { p: a.clone().sub(g.p), q: this.sistaQ.clone() }; cam.position.copy(g.p).addScaledVector(f.av.p, 1 - k); cam.quaternion.copy(f.av.q).slerp(g.q, k); Q.copy(cam.quaternion); } else if (spelar || !f.mal) { cam.position.copy(spelar ? a.lerp(g.p, k) : a); } else cam.position.copy(a);
      Q.slerp(g.q, f.mal || spelar ? ss(f.byt + (f.till === 'orn' ? 0 : 1.2), f.T, t) : 0); fov += (g.fov - fov) * ss(f.byt, f.T, t); cam.quaternion.copy(Q); cam.fov = fov; this.sistaQ.copy(Q);
      const over = cam.position.y - (v.land.extra && f.till !== 'lammel' ? v.land.ground(cam.position.x, cam.position.z) : this.hojd(cam.position.x, cam.position.z)); const min = t < 2.5 || t > f.T - 3 ? .05 : 2; if (over < min) cam.position.y += min - over; cam.near = Math.max(.02, Math.min(.8, over * .12)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); void dt2;
      if (spelar && f.till === 'lammel') { const A = (this.spel as Spel & { ang: Ang }).ang; A.uni.uLangt.value = t >= f.T ? 0 : ss(.5, 13, over); (A.uni.uKam.value as THREE.Vector3).copy(cam.position).sub(A.O); }
    };
    if (spelar) { v.efter = kam; this.spel.step(dt, dt); this.orn(dt, f, true); this.spel.draw(dt); v.efter = null; }
    else { v.ram(dt); f.mal ? kam(dt) : (cam.position.copy(a), cam.quaternion.copy(Q), this.sistaQ.copy(Q), cam.fov = fov, cam.near = Math.max(.02, Math.min(.8, (a.y - this.hojd(a.x, a.z)) * .12)), cam.updateProjectionMatrix(), cam.updateMatrixWorld()); this.orn(dt, f, false); this.rita(dt); }
    void E; void Ev;
    if (redo && !f.bytt && t >= f.byt) { f.bytt = true; if (f.till === 'meny') { f.bytt = false; f.byt = 1e9; } else if (!this.klara.get(f.till)!.dorr) { this.byttTill(f.till); } }
    if (f.slut) this.slutord(t); v.sound.duck(!!this.rost.line); v.sound.update(dt, 16 + 14 * ss(1, 5, t) * ss(f.T, f.T - 5, t), Math.max(20, a.y - this.hojd(a.x, a.z)), 0, a.y);
    if (t >= f.T && !this.upptagen) this.framme(f);
  }
  private byttTill(d: Djur) { const c = this.v.blick(), e = this.E.clone(); this.taOver(d); if (d === 'orn') { const f = (this.spel as unknown as { plats: Flight }).plats; f.pos.copy(e); f.yaw = this.yaw; f.pitch = f.bank = 0; this.spel.draw(1, true); } this.cam.position.copy(c.p); this.cam.quaternion.copy(c.q); this.E.copy(e); }
  private slutord(t: number) {
    const r = this.rost; if (this.sagt === 0 && t > 13.2) { this.sagt = 1; r.play('dar'); } else if (this.sagt === 1 && t > 24) { this.sagt = 2; r.play('alla'); } else if (this.sagt === 2 && t > 33.6 && !r.line) { this.sagt = 3; r.play('ut'); }
  }
  private framme(f: Flyg) {
    if (f.till === 'meny') { this.upptagen = true; this.flyg = null; const p = this.E.clone(), y = this.yaw; void this.morker(true, async () => { this.spel = await this.nyOrn(p.setY(Math.max(p.y, this.hojd(p.x, p.z) + 160)), y); this.menyn(true); }); return; }
    if (this.klara.get(f.till)!.dorr) { void this.morker(false, () => { this.flyg = null; this.taOver(f.till as Djur); this.spel.step(1 / 60, 1 / 60); this.spel.draw(1, true); this.tumme(); }); return; }
    if (f.till === 'lammel') (this.spel as Spel & { ang: Ang }).ang.uni.uLangt.value = 0; this.flyg = null; this.tumme();
  }

  /** Örnen flyger före kameran, som en vän som visar vägen. */
  private orn(dt: number, f: Flyg, spelar: boolean) {
    const { v, E, cam } = this, m = v.eagle.mesh, t = f.t, till = f.till; if (spelar && till === 'orn') return; const tall = cam.aspect < 1;
    const d = V(0, 0, -1).applyQuaternion(cam.quaternion), h = V(d.x, 0, d.z).normalize(), s = V(-h.z, 0, h.x), ner = till !== 'orn' && till !== 'meny' ? ss(f.vanta + .3, f.T, t) : 0;
    const len = 6.5 + ner * 95, mal = V().copy(cam.position).addScaledVector(V(d.x, d.y + Math.max(0, -d.y - .1) * .5, d.z).normalize(), len).addScaledVector(s, Math.sin(this.time * .33) * .9 + ner * 40); mal.y += (tall ? -.5 : -.9) + ner * 34; const g = this.hojd(mal.x, mal.z) + 6; if (mal.y < g) mal.y = g;
    const p0 = E.clone(), k = ss(.3, 4.6, t); E.add(this.forrE.sub(cam.position).negate()); E.lerp(mal, 1 - Math.exp(-(k * 4 + 1.6) * dt)); this.forrE.copy(cam.position); const gE = this.hojd(E.x, E.z) + 4; if (E.y < gE) E.y = gE; const sv = E.clone().sub(p0).divideScalar(Math.max(dt, 1e-3)); if (sv.length() > 1) this.Ev.lerp(sv.normalize(), 1 - Math.exp(-3 * dt)).normalize();
    const yaw = Math.atan2(-this.Ev.x, -this.Ev.z), dy = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)); this.yaw += dy * (1 - Math.exp(-4 * dt)); this.bank = damp(this.bank, Math.max(-.7, Math.min(.7, dy * 2.2)) - Math.cos(this.time * .33) * .10, 2.5, dt); this.pit = damp(this.pit, Math.max(-.35, Math.min(.35, Math.asin(Math.max(-1, Math.min(1, this.Ev.y))) * .7)), 2.5, dt);
    m.visible = E.distanceTo(cam.position) < 900; m.position.copy(E); m.rotation.set(this.pit, this.yaw, this.bank, 'YXZ'); const P = this.EP, upp = ss(.02, .22, this.pit) * .5 + (Math.sin(this.time * .62) > .35 ? .32 : 0); P.time = this.time; P.amp = damp(P.amp, .04 + upp, 2.5, dt); P.flap += dt * 13; P.turn = this.bank * .4; P.mouth = this.rost.mouth; P.lookYaw = damp(P.lookYaw, this.rost.line ? .7 : 0, 2, dt); v.eagle.pose(P, 1);
    const u = v.sun, B = v.terrain.uni.uBird.value as THREE.Vector4, hh = E.y - this.hojd(E.x, E.z), sd = hh / u.y; B.set(E.x - u.x * sd, E.z - u.z * sd, 1.35 + sd * .004, spelar ? 0 : .85 * Math.max(0, 1 - sd / 400)); (v.terrain.uni.uBirdDir.value as THREE.Vector2).set(-Math.sin(this.yaw), -Math.cos(this.yaw));
  }
  /** Fjället mellan två liv. Platserna man har varit på lyser svagt. */
  private rita(dt: number) {
    const { v, cam } = this, c = cam.position, over = c.y - this.hojd(c.x, c.z); v.shared.uTime.value = this.time; (v.shared.uCam.value as THREE.Vector3).copy(c); this.rost.update(dt); v.text.update(dt, this.rost.line, this.rost.t);
    const A = (this.klara.get('lammel') as (Spel & { ang: Ang }) | undefined)?.ang; if (A) { const n = c.distanceTo(A.O); const slut = !!this.flyg?.slut; A.group.visible = n < (slut ? 150 : 32); A.uni.uLangt.value = Math.min(ss(.5, 13, over), slut ? .5 : 1); (A.uni.uKam.value as THREE.Vector3).copy(c).sub(A.O); if (A.group.visible) A.detail(.7); }
    const pr = v.r.getPixelRatio(); [ANG_AT, DEN_AT].forEach((p, i) => { const vis = this.sedda.has(ORDNING[i]) && !!this.flyg?.slut; this.ljus[i].update(vis ? { x: p[0], z: p[1], r: 3.2, top: 9999 } : undefined, vis ? this.hojd(p[0], p[1]) : 0, pr, 1.7); });
    v.terrain.update(cam); v.flora.update(over, ss(30, 3, over)); v.r.render(v.scene, cam);
  }

  bild(dt: number) {
    if (this.flyg) return this.flygsteg(dt); if (this.upptagen && !this.spel.grupp.visible) return;
    const s = this.spel, n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) s.step(dt / n * s.takt(), dt / n); s.draw(dt); s.ljud(dt); this.t += dt;
    if (!this.upptagen && document.body.classList.contains('igang') && !this.valet && s.klar()) this.vidare();
    // nästa värld byggs medan man fortfarande spelar, när det är lugnt
    if (this.v.input.open && this.t > 25 && !this.v.test) { this.t = -1e9; const i = ORDNING.indexOf(s.djur), n2 = ORDNING[(i + 1) % 3]; void this.forbered(n2); }
  }
  private t = 0;
}
