import { ORD, type Replik } from './bjorn/ord';

/* Ett uppslag i naturboken för ett djur med egen sida: det barnet har upptäckt, något att prova på riktigt, och en del för vuxna med källor.
   Samma sida hemma och i skolan. Nya djur följer samma mall. Varje påstående finns i FAKTA.md. */
export type BjornBild = Extract<Replik, 'b_hink' | 'b_res' | 'b_myra' | 'b_annan' | 'b_skygg' | 'b_ide'>;
export const BJORN = {
  namn: 'Brunbjörn', plats: 'Björnen i spelet bor på Sonfjället i Härjedalen.',
  allt: [['b_hink', 'Sex hinkar bär', 'Ät upp ett helt bärställe'], ['b_res', 'Nosen', 'Tryck och vädra'], ['b_myra', 'Myrstacken', 'Följ doften som sticker'], ['b_annan', 'En annan björn', 'Följ den rosa doften'], ['b_skygg', 'Skygg', 'Ät vid fyra bärställen'], ['b_ide', 'Idet', 'Ät dig mätt och gå hem']] as const satisfies readonly (readonly [BjornBild, string, string])[],
  prova: { namn: 'Var björnens nos!', text: ['En blundar. En annan håller fram något som luktar, kanske en citron, en kvist eller en bit bröd.', 'Vad är det? Byt sedan plats!'] },
  vuxen: {
    kort: 'Barnet är en björn om hösten: väljer vilken doft den vill följa, äter sig rund och går i ide. Spela ensam, två vid samma skärm eller hela klassen framför en stor. Turas om att välja doft.',
    fragor: [
      ['Vilket sinne använder du mest? Vilket använder björnen?', 'Nosen är björnens viktigaste sinne. Den hör också bra, men ser troligen lite sämre än vi.'],
      ['Varför äter björnen så mycket på hösten?', 'I idet varken äter eller dricker den. Den lever på sitt fett tills våren kommer.'],
      ['Varför tror du att björnar gnider sig mot träd?', 'Det kan vara ett sätt att markera. I spelet gissar björnen att det är en hälsning.'],
    ] as const,
    enkelt: 'Dofter syns inte på riktigt, färgerna är vårt sätt att visa dem. Och björnen äter sig rund under många veckor, inte på en dag.',
    skola: ['Passar biologin i årskurs 1–3: årstider, djurs anpassningar och enkla näringskedjor.', 'Läroplanen, Lgr22', 'https://www.skolverket.se/download/18.11f7c7851925054d8c642/1727947566208/pdf13074.pdf'] as const,
    kallor: [
      ['De 5 stora: björnens biologi', 'https://www.de5stora.com/om-rovdjuren/artfakta/brunbjorn/bjornens-biologi/'],
      ['De 5 stora: varför björnar gnider sig mot träd', 'https://www.de5stora.com/fragor-svar/bjorn/jag-gor-ett-skolarbete-om-brunbjornar-och-hoppas-att-ni-k/'],
      ['Naturhistoriska riksmuseet: brunbjörn', 'https://www.nrm.se/fakta-om-naturen/djur/daggdjur/rovdjur/brunbjorn'],
      ['Länsstyrelsen: Sonfjället, björnens hemvist', 'https://www.lansstyrelsen.se/download/18.2e0f9f621636c8440271a859/1527766651086/Sonfjallet-folder-SE.pdf'],
      ['Naturskyddsföreningen: studera myror', 'https://www.naturskyddsforeningen.se/inspiration-tips-och-verktyg/studera-myror-och-upptack-myrstackens-hemligheter/'],
    ] as const,
  },
};
/** Orden med starttider, i samma takt som när björnen pratar. När rösten är inläst följer de den i stället. */
export function rader(k: BjornBild): [number, (readonly [number, string])[]] { const [T, ph] = ORD[k] as readonly [number, readonly (readonly [number, string])[]]; if (T) return [T, [...ph]]; let t = .1; const u = ph.map(([, s]) => { const f = [t, s] as const; t += s.length * .066 + .55; return f; }); return [t, u]; }
