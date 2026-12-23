/** Örnens röst. Varje replik är en egen liten fil som hämtas först när spelet är igång. */
export const LINES = {
  hem: [4.4, 'Där borta på klippan har jag mitt bo. Kom, så flyger vi hem.'],
  bo: [8.4, 'Välkommen hem till mig. Jag är en kungsörn. Det här boet har vi byggt av grenar och ris, högt uppe på en klippa.'],
  agg: [8.3, 'Jag minns i våras. Då låg det två ägg här. Vi ruvade dem i sex veckor, i både snö och blåst.'],
  ungar: [11.2, 'Sedan kom ungarna. Vita och duniga, och alltid hungriga! Efter tio veckor kunde de flyga. Nu är det höst, och boet är tomt.'],
  lammel: [8.1, 'Titta, där nere springer en lämmel! De år då det finns många lämlar och sorkar, då klarar sig fler örnungar.'],
  ripa: [5, 'Och där går riporna. Här på fjället är det mest ripa jag äter.'],
  topp: [7.4, 'Nu står vi högst upp på Helags. Det finns inget högre berg i hela Sverige, söder om Lappland.'],
  gang: [6.1, 'Mina vingar är ungefär två meter breda. Men på marken går jag lite vaggande.'],
  dyk: [4.9, 'När jag dyker från skyn kan jag nå nästan tvåhundra kilometer i timmen.'],
} as const;
export type Line = keyof typeof LINES;

export class Voice {
  line: Line | null = null; t = 0; mouth = 0;
  private buf = new Map<Line, AudioBuffer>(); private src?: AudioBufferSourceNode; private gain?: GainNode; private an?: AnalyserNode; private a = new Float32Array(512); private asked = false;
  constructor(private audio: () => { c: AudioContext; out: AudioNode } | null, private say: (s: string) => void) {}
  preload() {
    const A = this.audio(); if (!A || this.asked) return; this.asked = true;
    void (async () => { for (const k of Object.keys(LINES) as Line[]) try { const r = await fetch(`${import.meta.env.BASE_URL}rost/${k}.mp3`); if (r.ok) this.buf.set(k, await A.c.decodeAudioData(await r.arrayBuffer())); } catch { /* spelet går utan röst */ } })();
  }
  play(k: Line) {
    this.stop(); this.line = k; this.t = 0; this.say(LINES[k][1]);
    const A = this.audio(), b = this.buf.get(k); if (!A || !b) return;
    this.an ??= A.c.createAnalyser(); this.an.fftSize = 512;
    const s = this.src = A.c.createBufferSource(), g = this.gain = A.c.createGain(); s.buffer = b; g.gain.value = 1.15; s.connect(g).connect(this.an); g.connect(A.out); s.start();
  }
  stop() {
    this.line = null; const s = this.src, g = this.gain; this.src = undefined; if (!s || !g) return;
    const t = g.context.currentTime; g.gain.setTargetAtTime(0, t, .09); try { s.stop(t + .5); } catch { /* redan slut */ }
  }
  /** Näbben följer ljudstyrkan. Utan ljud rör den sig ändå, så att man ser att örnen pratar. */
  update(dt: number) {
    let m = 0;
    if (this.line) {
      this.t += dt; if (this.t > LINES[this.line][0] + .1) { this.line = null; this.src = undefined; }
      else if (this.src && this.an) { this.an.getFloatTimeDomainData(this.a); let e = 0; for (const v of this.a) e += v * v; m = Math.min(1, Math.max(0, Math.sqrt(e / this.a.length) * 6.5 - .05)); }
      else m = Math.max(0, Math.sin(this.t * 17) * .5 + Math.sin(this.t * 7.3) * .5) * (Math.sin(this.t * 1.9) > -.75 ? .9 : 0);
    }
    this.mouth += (m - this.mouth) * (1 - Math.exp(-(m > this.mouth ? 32 : 18) * dt));
  }
}
