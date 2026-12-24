import type { Sound } from '../sound';

/* Ekorrens röst. Varje replik är [längd, [när frasen börjar, det som sägs]]. Finns filen i skog-rost/ hörs rösten.
   Saknas den visas orden i samma takt, med ett litet tjatter till, så att en ny ljudfil bara är att lägga dit. */
const ORD = {
  e_hej: [6.06, [[.03, 'Hej! Jag är en ekorre.'], [2.05, 'Snart kommer vintern, och jag har inget bo!'], [4.80, 'Hjälper du mig att bygga?']]],
  e_latt: [0, [[0, 'Jag väger bara ungefär tre hekto.'], [0, 'Därför vågar jag mig ut på tunna grenar!']]],
  e_forst: [3.79, [[.03, 'Perfekt! Här, tätt intill stammen, ska boet sitta.']]],
  e_nott: [0, [[0, 'Jag gömmer nötter i marken. En här, och en där.'], [0, 'Vänta. Var var det nu igen?']]],
  e_svans: [0, [[0, 'Vet du vad svansen är bra till?'], [0, 'Den hjälper mig att hålla balansen.']]],
  e_snart: [2.14, [[.03, 'En sak till, sedan är det klart!']]],
  e_klart: [0, [[0, 'Åh, vad mysigt! Mossa, lav och gräs.'], [0, 'Nu får vintern komma.']]],
  e_upp: [0, [[0, 'Du, vill du se något fint?'], [0, 'Kom, vi klättrar ända upp i toppen!']]],
  e_topp: [0, [[0, 'Oj! Titta, hela skogen!'], [0, 'Och långt där borta ligger fjället.'], [0, 'Där bor lämmeln, räven och örnen.']]],
  e_orn: [0, [[0, 'Ser du? Där flyger den.'], [0, 'Nu sitter vi alldeles stilla.']]],
  e_slut: [0, [[0, 'Nästa gång du är i skogen, titta upp i granarna.'], [0, 'Kanske ser du ett bo!'], [0, 'Kom, nu hoppar vi!']]],
  m_se: [0, [[0, 'Sch! Ser du? En mård!'], [0, 'Tryck, så stampar jag och varnar de andra!']]],
  m_spring: [0, [[0, 'Nu hör hela skogen. Spring!']]],
  m_tunn: [0, [[0, 'Puh! Mården väger mycket mer än jag.'], [0, 'Tunna grenar är min bästa gömma.']]],
  m_bar: [0, [[0, 'Mården måste också äta.'], [0, 'På hösten tycker den om blåbär. Titta, där går den!']]],
} as const;
export type Replik = keyof typeof ORD;
type Fras = { a: number; b: number; s: string };
const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../skog-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));
const TAKT = .066, PAUS = .55;

export class Rost {
  nu: Replik | null = null; mun = 0; private t = 0; private lang = 0; private fras: Fras[] = []; private ko: { k: Replik; t: number }[] = []; private buf = new Map<string, AudioBuffer>(); private hamtat = false; private src?: AudioBufferSourceNode; private gain?: GainNode; private an?: AnalyserNode; private a = new Float32Array(512); private t0 = 0;
  private p?: HTMLElement; private i = -1; private ord: { el: HTMLElement; t: number; sagt: boolean }[] = []; private vila = 0; sagda = new Set<Replik>();
  constructor(private ljud: Sound, private box: HTMLElement, private las: HTMLElement) {}
  hamta() {
    const A = this.ljud.voiceOut(); if (!A || this.hamtat) return; this.hamtat = true;
    void (async () => { for (const k of Object.keys(ORD)) if (FIL[k]) try { const r = await fetch(FIL[k]); if (r.ok) this.buf.set(k, await A.c.decodeAudioData(await r.arrayBuffer())); } catch { /* texten räcker */ } })();
  }
  /** Ställer en replik i kön. Den kommer när ekorren har landat, och bara en gång. */
  sag(k: Replik) { if (this.sagda.has(k)) return; this.sagda.add(k); this.ko.push({ k, t: 0 }); }
  /** Något viktigare händer: tyst nu, och glöm det som väntar. */
  tyst() { this.ko = []; this.slut(); }
  /** vilken fras som sägs just nu */ get del() { return this.i; } get upptagen() { return !!this.nu || this.ko.length > 0; }
  private borja(k: Replik) {
    this.nu = k; this.t = 0; this.i = -1; const [len, ph] = ORD[k]; let t = .1; const b = this.buf.get(k);
    const kanda = len > 0; this.fras = ph.map(([a, s], i) => { if (kanda) return { a, b: (ph[i + 1]?.[0] ?? len) - .25, s }; const f = { a: t, b: t + s.length * TAKT, s }; t = f.b + PAUS; return f; }); this.lang = kanda ? len : t;
    if (!kanda && b) { const q = b.duration / this.lang; for (const f of this.fras) { f.a *= q; f.b *= q; } this.lang = b.duration; } this.las.textContent = ph.map(p => p[1]).join(' '); this.spela();
  }
  private spela() {
    const A = this.ljud.voiceOut(), b = this.nu && this.buf.get(this.nu); if (!A || !b || A.c.state !== 'running' || this.t > b.duration - .4) return; this.an ??= A.c.createAnalyser(); this.an.fftSize = 512;
    const s = this.src = A.c.createBufferSource(), g = this.gain = A.c.createGain(), t = A.c.currentTime; s.buffer = b; g.gain.setValueAtTime(this.t ? 0 : .8, t); g.gain.linearRampToValueAtTime(.8, t + .08); s.connect(g).connect(this.an); g.connect(A.out); s.start(t, this.t); this.t0 = t - this.t;
  }
  private slut() { this.nu = null; const s = this.src, g = this.gain; this.src = undefined; if (s && g) { const t = g.context.currentTime; g.gain.setTargetAtTime(0, t, .07); try { s.stop(t + .4); } catch { /* redan slut */ } } this.bort(); }
  private bort() { const p = this.p; this.p = undefined; this.ord = []; if (p) { p.classList.remove('syns'); p.classList.add('ut'); setTimeout(() => p.remove(), 450); } }
  private skriv(f: Fras) {
    this.bort(); const p = this.p = document.createElement('p'); let n = 0; f.s.split(' ').forEach((w, i) => { const e = document.createElement('span'); e.textContent = w; this.ord.push({ el: e, t: f.a + (f.b - f.a) * n / f.s.length - .05, sagt: false }); n += w.length + 1; if (i) p.append(' '); p.append(e); }); this.box.append(p); void p.offsetWidth; p.classList.add('syns');
  }
  /** lugn: ekorren sitter eller springer. I luften börjar ingen replik. stilla: den sitter still, och då kommer repliken direkt. */
  update(dt: number, lugn: boolean, stilla: boolean) {
    let m = 0; this.vila -= dt; if (!this.nu) { const f = this.ko[0]; if (f) { f.t += dt; if (this.vila < 0 && lugn && (stilla && f.t > .25 || f.t > 1.4)) { this.ko.shift(); this.borja(f.k); } } }
    if (this.nu) {
      if (!this.src) this.spela(); const c = this.src?.context; this.t = c && c.state === 'running' ? Math.max(0, c.currentTime - this.t0 - ((c as AudioContext).outputLatency || 0)) : this.t + dt; const t = this.t;
      let i = -1; while (i + 1 < this.fras.length && t >= this.fras[i + 1].a - .1) i++; if (i !== this.i) { this.i = i; this.skriv(this.fras[i]); }
      for (const w of this.ord) if (!w.sagt && t >= w.t) { w.sagt = true; w.el.classList.add('sagt'); if (!this.src) this.ljud.tjatter(); }
      const f = this.fras[Math.max(0, i)]; if (this.src && this.an) { this.an.getFloatTimeDomainData(this.a); let e = 0; for (const v of this.a) e += v * v; m = Math.min(1, Math.max(0, Math.sqrt(e / 512) * 6.5 - .05)); } else if (t > f.a && t < f.b) m = Math.max(0, .5 + .5 * Math.sin(t * 27)) * (.7 + .3 * Math.sin(t * 7.3));
      if (t > this.lang + .5) { this.slut(); this.vila = .5; }
    }
    this.ljud.duck(!!this.nu && !!this.src); this.mun += (m - this.mun) * (1 - Math.exp(-(m > this.mun ? 34 : 20) * dt));
  }
}
