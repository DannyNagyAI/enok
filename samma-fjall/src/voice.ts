/** Örnens röst. Varje replik är en egen liten fil som hämtas först när spelet är igång. */
/** Nyckel: [längd i sekunder, [när frasen börjar, det som sägs]]. Texten på skärmen följer samma tider. */
export const LINES = {
  hem: [4.4, [[0, 'Där borta på klippan har jag mitt bo.'], [2.6, 'Kom, så flyger vi hem.']]],
  bo: [8.4, [[0, 'Välkommen hem till mig.'], [2.05, 'Jag är en kungsörn.'], [3.63, 'Det här boet har vi byggt av grenar och ris,'], [6.77, 'högt uppe på en klippa.']]],
  agg: [8.3, [[0, 'Jag minns i våras.'], [1.7, 'Då låg det två ägg här.'], [4.27, 'Vi ruvade dem i sex veckor,'], [6.51, 'i både snö och blåst.']]],
  ungar: [11.2, [[0, 'Sedan kom ungarna.'], [1.93, 'Vita och duniga, och alltid hungriga!'], [5.78, 'Efter tio veckor kunde de flyga.'], [8.46, 'Nu är det höst, och boet är tomt.']]],
  lammel: [8.1, [[0, 'Titta, där nere springer en lämmel!'], [2.84, 'De år då det finns många lämlar och sorkar,'], [5.94, 'då klarar sig fler örnungar.']]],
  ripa: [5, [[0, 'Och där går riporna.'], [1.78, 'Här på fjället är det mest ripa jag äter.']]],
  upp: [6.3, [[0, 'Nu ska du få se mitt berg.'], [2.16, 'Följ med, ända upp på Helags!'], [4.8, 'Det är en bit att flyga.']]],
  luft: [6.9, [[0, 'Känner du?'], [1.2, 'Varm luft stiger längs berget.'], [3.76, 'Då kan jag glida uppåt,'], [5.32, 'och behöver knappt flaxa.']]],
  fint: [4.1, [[0, 'Åh, vad fint!'], [1.97, 'Här finns så mycket att upptäcka!']]],
  topp: [7.4, [[0, 'Nu står vi högst upp på Helags.'], [2.87, 'Det finns inget högre berg i hela Sverige, söder om Lappland.']]],
  jakt: [5.3, [[0, 'Nu är jag hungrig.'], [1.68, 'Där nere på heden går riporna.'], [3.76, 'Häng med, så jagar vi!']]],
  miss: [3.5, [[0, 'Oj, den hann undan!'], [2.32, 'Vi försöker igen.']]],
  fick: [4.3, [[0, 'Där!'], [.96, 'Tack, lilla ripa.'], [2.48, 'Nu flyger vi hem och äter.']]],
  hot: [7.1, [[0, 'Så, nu är jag mätt.'], [2.32, 'Vill du veta vad som hotar mig?'], [4.56, 'Det mesta är sådant som människor gör.']]],
  tag: [7.4, [[0, 'När ett djur har blivit påkört vid järnvägen'], [2.88, 'vill jag gärna äta av det.'], [4.96, 'Då hinner jag inte alltid undan för tåget.']]],
  ledning: [5.6, [[0, 'Kraftledningar är också farliga.'], [2.64, 'Flyger jag in i en, kan det gå riktigt illa.']]],
  bly: [8.4, [[0, 'Och ibland finns det bly från jägares kulor kvar i maten.'], [4.32, 'Bly är giftigt.'], [6.32, 'Då orkar jag inte flyga lika högt.']]],
  forr: [6.7, [[0, 'En del jagar oss, fast det är förbjudet.'], [3.6, 'För hundra år sedan var vi nästan borta.']]],
  hopp: [9.4, [[0, 'Men så blev vi fridlysta.'], [2.4, 'Nu är vi ungefär sjuhundra par i Sverige.'], [5.28, 'Det går att hjälpa oss!'], [7.6, 'Tack för att du flög med mig.']]],
  ut: [6.6, [[0, 'Nu är det din tur.'], [1.42, 'Gå ut och titta, lyssna och smyg.'], [4.75, 'Vilka djur bor nära dig?']]],
  gang: [6.1, [[0, 'Mina vingar är ungefär två meter breda.'], [3.69, 'Men på marken går jag lite vaggande.']]],
  syn: [6, [[0, 'Mina ögon är mycket skarpare än dina.'], [3.2, 'Titta! Där borta går ripan.']]],
  dyk: [4.9, [[0, 'När jag dyker från skyn kan jag nå nästan tvåhundra kilometer i timmen.']]],
  // slutet: örnen ser hela fjället
  dar: [5.3, [[0, 'Ser du?'], [1.1, 'Där nere bor lämmeln.'], [2.88, 'Och där sover räven med sina valpar.']]],
  alla: [8.3, [[0, 'Samma fjäll och samma dag.'], [3.04, 'Men tre helt olika liv.'], [5.68, 'Och du har levt dem alla tre!']]],
  // fjällräven
  r_hej: [7.9, [[0, 'Hej! Jag är en fjällräv.'], [2.7, 'Här under marken har jag min lya.'], [4.9, 'Och där är mina valpar.'], [6.75, 'Nu är de hungriga!']]],
  r_ut: [4.7, [[0, 'Vi fjällrävar äter helst lämmel.'], [2.65, 'Kom, så springer vi bort till snön!']]],
  r_lyssna: [5.5, [[0, 'Stanna nu.'], [1.55, 'Stå alldeles stilla.'], [3.2, 'Hör du?'], [4.05, 'Det krafsar under snön.']]],
  r_smyg: [4, [[0, 'Där är den.'], [1.3, 'Smyg sakta, sakta närmare.']]],
  r_hopp: [2.1, [[0, 'Nu!'], [1, 'Nu hoppar vi!']]],
  r_miss: [4.1, [[0, 'Hoppsan!'], [1.3, 'Bara snö på nosen.'], [3.15, 'Vi lyssnar igen.']]],
  r_fick: [4.4, [[0, 'Där!'], [.9, 'Tack, lilla lämmel.'], [2.65, 'Nu springer vi hem till valparna.']]],
  r_skugga: [4.3, [[0, 'Stanna!'], [1.25, 'Det är örnen.'], [2.5, 'Den kan ta en räv som jag.']]],
  r_puh: [3.8, [[0, 'Puh!'], [.85, 'Den flög vidare.'], [2.35, 'Kom, hem till lyan!']]],
  r_mat: [6.8, [[0, 'Här, mina små.'], [2.1, 'Nu blir det mat!'], [3.65, 'När det finns många lämlar, kan vi få många valpar.']]],
  r_is: [8.3, [[0, 'Kyla är jag bra på.'], [2.2, 'Men nu regnar det oftare på vintern.'], [4.9, 'Då blir snön till is, och maten blir svår att nå.']]],
  r_rod: [6.8, [[0, 'När det blir varmare kommer rödräven hit upp.'], [3.15, 'Den är nästan dubbelt så stor som jag, och tar vår mat.']]],
  r_forr: [9.1, [[0, 'För tjugofem år sedan var vi nästan borta.'], [3.1, 'Men människor hjälpte oss.'], [5, 'Nu är vi ungefär femhundra, i Sverige, Norge och Finland.']]],
  r_inne: [8.2, [[0, 'Välkommen hem!'], [1.75, 'Här nere är det lugnt och tryggt.'], [4.2, 'Lyan har många utgångar, och vi använder den år efter år.']]],
  r_sov: [5.2, [[0, 'Kom, mina små.'], [1.88, 'Nu vilar vi tillsammans.'], [3.8, 'God natt, fjället.']]],
  r_slut: [8, [[0, 'Vill du också hjälpa till?'], [1.7, 'Ta med dig skräpet hem från fjället.'], [3.85, 'Matrester lockar hit rödräven.'], [6.4, 'Tack för att du smög med mig.']]],
  // fjällämmel
  l_hej: [5.6, [[0, 'Hej! Här nere!'], [1.72, 'Jag är en fjällämmel.'], [3.2, 'För mig är gräset högt som träd.']]],
  l_ut: [3.4, [[0, 'Jag är hungrig.'], [1.24, 'Kom, vi springer på mina stigar!']]],
  l_mat: [4.4, [[0, 'Mums, mossa!'], [1.9, 'Mossa och gräs, det äter jag mest.']]],
  l_rav: [6.1, [[0, 'Oj.'], [.9, 'En fjällräv! Den vill äta mig.'], [3.74, 'Tryck, så skriker vi allt vi kan!']]],
  l_ha: [3.1, [[0, 'Ha!'], [.55, 'Jag är liten, men jag låter mycket.']]],
  l_gras: [3.4, [[0, 'Här är mjukt gräs.'], [2, 'Det tar vi med hem till boet.']]],
  l_skugga: [3.6, [[0, 'En skugga.'], [1.36, 'Det är örnen!'], [2.4, 'Spring till hålet!']]],
  l_miss: [3, [[0, 'Puh, den missade!'], [1.75, 'Fort, ner i hålet!']]],
  l_inne: [5, [[0, 'Hemma!'], [1.17, 'Titta, här är mina ungar.'], [3.42, 'Här nere är vi trygga.']]],
  l_vinter: [4.7, [[0, 'På vintern bor vi under snön.'], [2.32, 'Där gräver vi gångar, och får ungar.']]],
  l_ar: [4.8, [[0, 'Vissa år blir vi jättemånga!'], [2.2, 'Då får rävarna och örnarna fler ungar också.']]],
  l_hot: [5.9, [[0, 'Vill du veta vad som hotar mig?'], [2.16, 'Räven och örnen, förstås.'], [4.24, 'Men dem är jag van vid.']]],
  l_is: [6.3, [[.1, 'Värre är det när det regnar på vintern.'], [2.72, 'Då fryser snön till is,'], [4.48, 'och vi får svårt att nå maten.']]],
  l_bra: [5.3, [[0, 'Än så länge är vi många.'], [2.16, 'Men vi behöver kalla vintrar med mjuk snö.']]],
  l_slut: [5.6, [[0, 'Jag är minst av oss tre.'], [1.95, 'Men många på fjället behöver mig.'], [4.17, 'Tack för att du sprang med mig!']]],
  l_hor: [7.6, [[0, 'Vänta. Stå stilla.'], [1.9, 'Hör du?'], [3.2, 'Någon går i gräset!'], [5.2, 'Vänd dig dit det prasslar.']]],
  l_fri: [3, [[0, 'Vill du ut igen?'], [1.4, 'Då håller vi koll på himlen!']]],
} as const satisfies Record<string, readonly [number, readonly (readonly [number, string])[]]>;
export type Line = keyof typeof LINES;
/** Repliker som ännu inte är inlästa. De visas som text, med små ljud från djuret. Ta bort nyckeln när filen finns i public/rost/. */
export const STUM: ReadonlySet<string> = new Set<Line>(['syn', 'l_hor']);
/** Naturboken lyssnar här: en replik räknas när större delen av den har hörts. */
export const hort: { nar: (k: Line) => void } = { nar: () => {} };

export class Voice {
  line: Line | null = null; t = 0; mouth = 0; private sagd = false;
  private buf = new Map<Line, AudioBuffer>(); private src?: AudioBufferSourceNode; private gain?: GainNode; private an?: AnalyserNode; private a = new Float32Array(512); private asked = false; private t0 = 0;
  constructor(private audio: () => { c: AudioContext; out: AudioNode } | null, private say: (s: string) => void, private pick: (k: string) => boolean = k => !/^[rl]_/.test(k)) {}
  private fil = new Map<Line, Promise<ArrayBuffer | null>>();
  private hamta(k: Line) { if (STUM.has(k)) return Promise.resolve(null); let p = this.fil.get(k); if (!p) this.fil.set(k, p = fetch(`${import.meta.env.BASE_URL}rost/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); return p; }
  /** Hämtar de första replikerna i förväg, så att hälsningen kommer direkt. */
  forbered(...k: Line[]) { for (const l of k) void this.hamta(l); }
  preload() {
    const A = this.audio(); if (!A || this.asked) return; this.asked = true;
    void (async () => { for (const k of (Object.keys(LINES) as Line[]).filter(this.pick)) try { const r = await this.hamta(k); this.fil.delete(k); if (r) this.buf.set(k, await A.c.decodeAudioData(r)); } catch { /* spelet går utan röst */ } })();
  }
  play(k: Line) {
    this.stop(); this.line = k; this.t = 0; this.sagd = false; this.say(LINES[k][1].map(p => p[1]).join(' '));
    this.sound();
  }
  /** Startar ljudet för repliken som pågår. Är ljudet låst eller filen på väg hoppar rösten in senare, på samma ställe som texten. */
  private sound() {
    const A = this.audio(), k = this.line, b = k && this.buf.get(k); if (!A || !b || A.c.state !== 'running' || this.t > b.duration - .4) return;
    this.an ??= A.c.createAnalyser(); this.an.fftSize = 512;
    const s = this.src = A.c.createBufferSource(), g = this.gain = A.c.createGain(), t = A.c.currentTime; s.buffer = b; g.gain.setValueAtTime(this.t ? 0 : .8, t); g.gain.linearRampToValueAtTime(.8, t + .08);
    s.connect(g).connect(this.an); g.connect(A.out); s.start(t, this.t); this.t0 = t - this.t;
  }
  stop() {
    this.line = null; const s = this.src, g = this.gain; this.src = undefined; if (!s || !g) return;
    const t = g.context.currentTime; g.gain.setTargetAtTime(0, t, .09); try { s.stop(t + .5); } catch { /* redan slut */ }
  }
  /** Näbben följer ljudstyrkan. Utan ljud rör den sig ändå, så att man ser att örnen pratar. */
  update(dt: number) {
    let m = 0;
    if (this.line) {
      if (!this.src) this.sound();
      const c = this.src?.context; this.t = c && c.state === 'running' ? Math.max(0, c.currentTime - this.t0 - ((c as AudioContext).outputLatency || 0)) : this.t + dt; // ljudets egen klocka, så att text och bild håller takten även när bilden hackar
      if (!this.sagd && this.t > LINES[this.line][0] * .7) { this.sagd = true; hort.nar(this.line); }
      if (this.t > LINES[this.line][0] + .1) { this.line = null; this.src = undefined; }
      else if (this.src && this.an) { this.an.getFloatTimeDomainData(this.a); let e = 0; for (const v of this.a) e += v * v; m = Math.min(1, Math.max(0, Math.sqrt(e / this.a.length) * 6.5 - .05)); }
      else m = Math.max(0, Math.sin(this.t * 17) * .5 + Math.sin(this.t * 7.3) * .5) * (Math.sin(this.t * 1.9) > -.75 ? .9 : 0);
    }
    this.mouth += (m - this.mouth) * (1 - Math.exp(-(m > this.mouth ? 32 : 18) * dt));
  }
}
