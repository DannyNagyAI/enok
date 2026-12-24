import { direkt, type Steg } from './jamn';
/** Vindens styrka i vanliga fall och medan örnen talar. Tillsammans med rösten (.8) ska summan aldrig nå 1. */
const LOUD = .5, SOFT = .2;

const TAKT = 44100; let brusat: Float32Array<ArrayBuffer> | null = null;
/** Elva sekunder vind. Räknas fram medan spelet laddas, så att trycket på Spela inte hackar. */
export function* brus(): Steg<Float32Array<ArrayBuffer>> {
  if (brusat) return brusat; const d = new Float32Array(TAKT * 11); let b = 0;
  for (let i = 0; i < d.length; i++) { if (i % 20000 === 0) yield; b = b * .96 + (Math.random() * 2 - 1) * .2; d[i] = b; }
  for (let i = 0; i < 4000; i++) { const t = i / 4000; d[i] = d[i] * t + d[d.length - 4000 + i] * (1 - t); } return brusat = d;
}

/** All ljudbild skapas här, utan ljudfiler. Startar först vid tryck. */
export class Sound {
  private c?: AudioContext; private wind!: BiquadFilterNode; private wg!: GainNode; private low!: GainNode; private master!: GainNode; private air!: GainNode; private noise!: AudioBuffer; private wet!: GainNode;
  /** Hur mycket det blåser: 1 på kalfjället, mindre där det är lä. */ vind = 1;
  private next = 7; private pad: GainNode[] = []; private padT = 0; private step = 0;
  private out!: GainNode; private tyst = false; private held = false;
  /** Ljud av eller på, för allt. */
  quiet(m: boolean) { this.tyst = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 1, this.c.currentTime, .04); }
  start() {
    if (this.c) { if (!this.held) void this.c.resume(); return; }
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return;
    const c = this.c = new A({ latencyHint: 'balanced' }); void c.resume(); this.out = c.createGain(); this.out.gain.value = this.tyst ? 0 : 1; this.out.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = 0; this.master.gain.setTargetAtTime(LOUD, c.currentTime, 1); this.master.connect(this.out);
    const b = direkt(brus()), n = this.noise = c.createBuffer(1, b.length, TAKT); n.getChannelData(0).set(b);
    const src = c.createBufferSource(); src.buffer = n; src.loop = true; src.loopEnd = 11 - 4000 / TAKT; src.start();
    this.wind = c.createBiquadFilter(); this.wind.type = 'bandpass'; this.wind.Q.value = .7; this.wg = c.createGain(); this.wg.gain.value = 0; src.connect(this.wind).connect(this.wg).connect(this.master);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 170; this.low = c.createGain(); this.low.gain.value = 0; src.connect(lp).connect(this.low).connect(this.master);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; this.air = c.createGain(); this.air.gain.value = 0; src.connect(hp).connect(this.air).connect(this.master);
    // fjällets rum: två dämpade ekon. Ett faltningseko lät likt men kostade så mycket att ljudet knastrade på mobiler.
    this.wet = c.createGain(); this.wet.gain.value = .5;
    for (const [d, pan] of [[.31, -.6], [.47, .6]]) { const e = c.createDelay(1), f = c.createBiquadFilter(), fb = c.createGain(), p = c.createStereoPanner(); e.delayTime.value = d; f.type = 'lowpass'; f.frequency.value = 1500; fb.gain.value = .5; p.pan.value = pan; this.wet.connect(e).connect(f).connect(fb).connect(e); f.connect(p).connect(this.master); }
  }
  /** Ljudet, bara när det verkligen spelar. Mobiler håller det låst tills fingret lyfts, och då står klockan still: allt som startas under tiden skulle spelas i en klump efteråt. */
  get live() { return this.c?.state === 'running' ? this.c : null; }
  /** Rösten går vid sidan om vinden, som dämpas medan örnen talar. */
  voiceOut() { return this.c ? { c: this.c, out: this.out as AudioNode } : null; }
  /** Dämpningen ligger kvar en stund efter sista ordet, så att vinden inte pumpar mellan meningarna. */
  duck(on: boolean) {
    if (!this.c) return; const t = this.c.currentTime; if (on) this.hold = t + 2.6; const d = t < this.hold; if (d === this.ducked) return;
    this.ducked = d; this.master.gain.setTargetAtTime(d ? SOFT : LOUD, t, d ? .25 : 1.2);
  }
  private hold = 0; private tick = 0;
  private ducked = false;
  pause(p: boolean) { this.held = p; if (this.c) void (p ? this.c.suspend() : this.c.resume()); }
  flap(a: number) {
    const c = this.live; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(230, t); f.frequency.exponentialRampToValueAtTime(560, t + .12); f.frequency.exponentialRampToValueAtTime(170, t + .34);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55 * a, t + .09); g.gain.exponentialRampToValueAtTime(.001, t + .38); s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 2, .45);
  }
  private puff(f0: number, f1: number, vol: number, len: number, type: BiquadFilterType = 'bandpass') {
    const c = this.live; if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 2, len + .05);
  }
  tramp() { this.puff(1500 + Math.random() * 900, 700, .16, .07); }
  /** Ekorrens lilla tjatter, ett ljud för varje ord. */
  tjatter() { const c = this.live; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime, f = 1050 + Math.random() * 420; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .62, t + .055); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .075); o.connect(g).connect(this.master); o.start(t); o.stop(t + .09); this.puff(3000, 1700, .035, .03); }
  private kg?: GainNode; private kf?: BiquadFilterNode; private vat?: BiquadFilterNode;
  /** Magen mot snö eller is: ett sus som följer farten. */
  glid(v: number, is: number) { const c = this.live; if (!c) return; if (!this.kg) { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopEnd = 11 - 4000 / TAKT; this.kf = c.createBiquadFilter(); this.kf.type = 'bandpass'; this.kf.Q.value = .55; this.kg = c.createGain(); this.kg.gain.value = 0; s.connect(this.kf).connect(this.kg).connect(this.master); s.start(0, 3); } const k = Math.min(1, v / 11), t = c.currentTime; this.kg.gain.setTargetAtTime(v < .2 ? 0 : (.10 + .55 * k) * (1 - .45 * is), t, .06); this.kf!.frequency.setTargetAtTime((700 + 1900 * k) * (1 + .5 * is), t, .08); }
  /** Under vattnet blir allt dovt. */
  under(p: boolean) { const c = this.c; if (!c) return; if (!this.vat) { this.vat = c.createBiquadFilter(); this.vat.type = 'lowpass'; this.vat.Q.value = .4; this.vat.frequency.value = 20000; this.master.disconnect(); this.master.connect(this.vat).connect(this.out); } this.vat.frequency.setTargetAtTime(p ? 520 : 20000, c.currentTime, p ? .05 : .12); }
  puffa() { this.puff(1500, 380, .22, .2); }
  thud2() { this.puff(240, 80, .35, .16, 'lowpass'); }
  plask(v = 1) { this.puff(420, 120, .8 * v, .40, 'lowpass'); this.puff(2600, 700, .42 * v, .5); setTimeout(() => this.puff(1700, 500, .22 * v, .45), 130); }
  bubbel() { const c = this.live; if (!c) return; for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .06 + Math.random() * .04, f = 260 + Math.random() * 240; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(g).connect(this.master); o.start(t); o.stop(t + .1); } }
  /** Laxen pratar: en liten bubbla för varje ord. */
  blubb() { const c = this.c?.state === 'running' ? this.c : null; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime, f = 210 + Math.random() * 150; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .085); o.connect(g).connect(this.master); o.start(t); o.stop(t + .1); }
  /** Uttrarnas vissling: kort, ljus och lite sträv. */
  vissla(k = 1) { const c = this.live; if (!c) return; const t = c.currentTime + .01, o = c.createOscillator(), g = c.createGain(), a = 2350 * k; o.type = 'triangle'; o.frequency.setValueAtTime(a * .92, t); o.frequency.linearRampToValueAtTime(a * 1.12, t + .08); o.frequency.linearRampToValueAtTime(a, t + .26); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.035, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(this.master); g.connect(this.wet); o.start(t); o.stop(t + .3); }
  /** Uttern pratar: ett kort, mjukt pip för varje ord. */
  pipa() { const c = this.live; if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = 720 + Math.random() * 260; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + .04); o.frequency.exponentialRampToValueAtTime(f * .9, t + .10); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.026, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + .11); o.connect(g).connect(this.master); o.start(t); o.stop(t + .13); }
  /** Björnen brummar: ett mjukt, lågt ljud för varje ord. */
  brumma(v = 1) { const c = this.live; if (!c) return; const o = c.createOscillator(), l = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime, f = 78 + Math.random() * 26, d = .15 + Math.random() * .05; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.22, t + .05); o.frequency.exponentialRampToValueAtTime(f * .8, t + d); l.type = 'lowpass'; l.Q.value = 3; l.frequency.setValueAtTime(300, t); l.frequency.linearRampToValueAtTime(620, t + .06); l.frequency.linearRampToValueAtTime(240, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.20 * v, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(l).connect(g).connect(this.master); o.start(t); o.stop(t + d + .02); }
  /** Ett tungt steg i riset, ett smask och ett sniff. */
  lunk(v: number) { this.puff(190, 70, .22 + .22 * v, .12, 'lowpass'); this.puff(1300 + Math.random() * 600, 420, .05 + .05 * v, .10); }
  smask() { this.puff(700 + Math.random() * 500, 260, .20, .07); this.puff(2100, 900, .07, .04); }
  sniff() { this.puff(1500, 3300, .15, .13); }
  thud() { this.puff(260, 70, .9, .22, 'lowpass'); this.puff(1800, 600, .3, .16); }
  /** Ripor som smattrar upp ur ljungen. */
  burst() { for (let i = 0; i < 16; i++) setTimeout(() => this.puff(520 + Math.random() * 300, 260, .34 * (1 - i / 20), .05), i * 46 + Math.random() * 14); }
  /** Klorna tar, dunet yr. */
  grab() { this.puff(900, 240, .28, .22); this.puff(160, 70, .35, .22, 'lowpass'); }
  /** Tassar i ljung och på snö. */
  tass(snow: boolean, v: number) { if (snow) { this.puff(3400 + Math.random() * 900, 1500, .10 + v * .05, .08); this.puff(420, 160, .10 + v * .05, .06, 'lowpass'); } else this.puff(900 + Math.random() * 500, 300, .07 + v * .06, .06); }
  /** Små klor under snön. Hörs från det håll där lämmeln är. pan -1 vänster, 1 höger */
  krafs(pan: number, vol: number, /** dovt när öronen pekar åt fel håll */ klart = 1) {
    const c = this.live; if (!c) return; const n = 2 + Math.floor(Math.random() * 4), t0 = c.currentTime + .02, p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master); p.connect(this.wet);
    for (let i = 0; i < n; i++) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = t0 + i * (.075 + Math.random() * .03); s.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.value = (2300 + Math.random() * 1500) * (.35 + .65 * klart); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + .055); s.connect(f).connect(g).connect(p); s.start(t, Math.random() * 2, .07); }
  }
  /** Någon går i gräset: ett mjukt steg och strån som viker sig. pan -1 vänster, 1 höger */
  prassel(pan: number, vol: number) {
    const c = this.live; if (!c) return; const t = c.currentTime + .02, p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.master);
    for (const [f0, f1, v, d, l] of [[210, 90, 1.5, 0, .10], [2900, 1500, .42, .03, .20], [4200, 2100, .26, .13, .24]] as const) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = t + d; s.buffer = this.noise; f.type = f0 < 300 ? 'lowpass' : 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0 * (.9 + Math.random() * .2), a); f.frequency.exponentialRampToValueAtTime(f1, a + l); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol * v, a + .025); g.gain.exponentialRampToValueAtTime(.001, a + l); s.connect(f).connect(g).connect(p); s.start(a, Math.random() * 2, l + .05); }
  }
  /** Räven försvinner ner i snön. */
  poff() { this.puff(900, 120, .9, .34, 'lowpass'); this.puff(3600, 700, .32, .42); }
  /** Valparna gnyr: små korta toner som glider. */
  pip(k = 1) {
    const c = this.live; if (!c) return; const t = c.currentTime + .01, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), a = 720 + Math.random() * 380, l = .09 + Math.random() * .12;
    o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 2400; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(a * 1.35, t + l * .4); o.frequency.linearRampToValueAtTime(a * .9, t + l);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * k, t + .02); g.gain.linearRampToValueAtTime(0, t + l); o.connect(f).connect(g); g.connect(this.master); g.connect(this.wet); o.start(t); o.stop(t + l + .02);
  }
  /** Lämmeln skriker: korta, gälla stötar. */
  skrik() {
    const c = this.live; if (!c) return; for (let i = 0; i < 5; i++) { const t = c.currentTime + .01 + i * .115, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), a = 1900 + Math.random() * 250;
      o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 2900; f.Q.value = 1.1; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(a * 1.5, t + .03); o.frequency.linearRampToValueAtTime(a * .85, t + .085);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .012); g.gain.linearRampToValueAtTime(0, t + .092); o.connect(f).connect(g); g.connect(this.master); g.connect(this.wet); o.start(t); o.stop(t + .1); }
  }
  /** Kungsörnens rop: några ljusa, ensliga gläfs som studsar mot fjället. */
  ornrop() {
    const c = this.live; if (!c) return; for (const [d, a, l, v] of [[0, 1, .2, 1], [.34, 1.04, .17, .85], [.64, .98, .3, .7]] as const) { const t = c.currentTime + .03 + d, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'triangle'; o2.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 1.4; for (const [q, m] of [[o, 1], [o2, 1.006]] as const) { q.frequency.setValueAtTime(1250 * a * m, t); q.frequency.linearRampToValueAtTime(1980 * a * m, t + l * .28); q.frequency.exponentialRampToValueAtTime(1080 * a * m, t + l); q.connect(f); q.start(t); q.stop(t + l + .03); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07 * v, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + l); f.connect(g); g.connect(this.master); g.connect(this.wet); }
  }
  /** Stora vingar som sveper förbi tätt ovanför. */
  svep(v = 1) { this.puff(240, 900, .55 * v, .5); this.puff(130, 60, .7 * v, .7, 'lowpass'); setTimeout(() => this.puff(1100, 220, .4 * v, .6), 220); }
  /** Små tänder i mossa. */
  gnag() { this.puff(2600 + Math.random() * 900, 1500, .13, .035); }
  /** 0 som vanligt, 1 världen håller andan */ hush = 0;
  /** En mjuk klang när man flyger genom de gyllene fröna. */
  chime(n: number) {
    const c = this.live; if (!c) return; const t = c.currentTime, S = [587.33, 659.26, 739.99, 880, 987.77, 1174.66];
    for (const [k, d, v] of [[0, 0, .05], [2, .11, .035]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = S[(n + k) % 6]; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + .02); g.gain.exponentialRampToValueAtTime(.0005, t + d + 1.5); o.connect(g); g.connect(this.master); g.connect(this.wet); o.start(t + d); o.stop(t + d + 1.6); }
  }
  /** Ljungpipare: en ensam, klagande vissling långt bort. */
  private plover() {
    const c = this.c!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .05, p = c.createStereoPanner(), f = 1980 + Math.random() * 90;
    p.pan.value = Math.random() * 1.6 - .8; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f * 1.04, t + .13); o.frequency.linearRampToValueAtTime(f * .93, t + .62);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + .1); g.gain.setValueAtTime(.022, t + .35); g.gain.linearRampToValueAtTime(0, t + .66);
    o.connect(g).connect(p); p.connect(this.wet); p.connect(this.master); o.start(t); o.stop(t + .7);
  }
  /** Glesa, långa toner som följer höjden. */
  private tone(f: number, g0: number) {
    const c = this.c!, g = c.createGain(), t = c.currentTime, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f * 3;
    for (const [m, d, a] of [[1, -3, 1], [1, 4, 1], [2, 0, .25]]) { const o = c.createOscillator(), q = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; o.detune.value = d; q.gain.value = a; o.connect(q).connect(lp); o.start(t); o.stop(t + 13); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(g0, t + 4.5); g.gain.linearRampToValueAtTime(0, t + 12.5); lp.connect(g); g.connect(this.master); g.connect(this.wet); void this.pad;
  }
  update(dt: number, speed: number, agl: number, lift: number, alt: number) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, k = Math.min(1, Math.max(0, (speed - 12) / 44));
    if (t - this.tick > .1) { // tio gånger i sekunden räcker, och köar inte upp hundratals ändringar
      this.tick = t; const near = speed > 6 ? Math.max(0, 1 - agl / 25) * .16 : 0; // marksuset hörs bara i fart
      this.wind.frequency.setTargetAtTime(260 + k * k * 1300, t, .25); this.wg.gain.setTargetAtTime((.09 + k * .75) * this.vind * (1 - .8 * this.hush), t, .25);
      this.low.gain.setTargetAtTime((.14 * (1 - .7 * this.hush) + Math.min(4, Math.max(0, lift)) * .04 + k * .3) * this.vind, t, .5); this.air.gain.setTargetAtTime((.012 + k * .14 + near) * this.vind, t, .25);
    }
    this.next -= dt; if (this.next < 0) { this.next = 14 + Math.random() * 22; if (agl < 420) this.plover(); }
    this.padT -= dt; if (this.padT < 0) {
      this.padT = 6.5; const S = [146.83, 220, 164.81, 246.94, 196, 293.66, 185, 220], hi = alt > 1650 ? 2 : 1;
      this.tone(S[this.step++ % S.length] * hi, .020); if (this.step % 4 === 1) this.tone(73.42, .035);
    }
  }
}
