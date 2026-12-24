import './ute.css';
import { gjortUte, lasUte } from './spara';
/* Nu är det din tur: ett uppdrag ute på riktigt för varje djur, och ett broderat märke när det är gjort.
   Barnet trycker själv. Inget foto, ingen plats, ingen inloggning. Påståenden om djur och säkerhet finns i FAKTA.md. */
export type UteDjur = 'lammel' | 'rav' | 'orn' | 'ekorre' | 'bjorn' | 'utter' | 'lax';
type Uppdrag = { namn: string; text: readonly string[]; vuxen?: string; svar: string; farg: string; bild: string };
export const UTE: Record<UteDjur, Uppdrag> = {
  lammel: { namn: 'Bli liten som en lämmel', text: ['Lägg dig på mage i gräset. Är det vinter går det lika bra i snön.', 'Vad ser du nu som du inte såg när du stod upp?'], svar: 'Nu vet du hur stor världen är för mig!', farg: '#64862f',
    bild: '<path d="M28 74c2-18 0-30-6-40 11 8 15 22 14 40zM42 74c1-24 1-36-3-50 11 12 14 30 12 50zM57 74c0-20 4-34 14-44-3 13-4 28-5 44zM71 74c1-12 4-19 10-25-1 9-2 16-3 25z"/>' },
  rav: { namn: 'Stå still som en räv', text: ['Ställ dig ute och blunda. Stå alldeles stilla medan du räknar till sextio.', 'Hur många olika ljud hörde du? Vilket kom längst bortifrån?'], svar: 'Bra lyssnat! Nu har du öron som en räv.', farg: '#4f7694',
    bild: '<path d="M27 26c9 4 15 10 18 17h10c3-7 9-13 18-17 2 13 1 23-3 31-3 8-11 15-20 22-9-7-17-14-20-22-4-8-5-18-3-31z"/><path class="m" d="M33 35c4 3 7 7 8 11M67 35c-4 3-7 7-8 11"/><circle class="h" cx="41" cy="56" r="3"/><circle class="h" cx="59" cy="56" r="3"/><ellipse class="h" cx="50" cy="73" rx="4.500" ry="3.400"/>' },
  orn: { namn: 'Se långt som en örn', text: ['Gå till en plats där du ser långt, till exempel en kulle.', 'Vad är det minsta du kan se där borta? Rör det sig?'], svar: 'Skarpt! Vi håller utkik tillsammans.', farg: '#c17c12',
    bild: '<path d="M18 52c10-16 21-23 33-23s22 7 31 21c-10 15-20 22-32 22S28 66 18 52zM50 36a14.500 14.500 0 1 0 .1 0z" fill-rule="evenodd"/><circle cx="50" cy="50.500" r="7.500"/><path class="s" d="M20 33c18-13 40-15 60-5"/>' },
  ekorre: { namn: 'Hitta en gnagd kotte', text: ['Leta under en gran eller en tall. Där ekorren har ätit ligger ruffsiga kottar med bara toppen kvar.', 'Titta upp! Var tror du att ekorren satt?'], svar: 'Den kotten var god! Tack för att du tittade upp.', farg: '#bd5522',
    bild: '<path d="M50 16c13 5 21 15 21 28 0 4-3 6-6 5-2 4-6 4-8 1l5 6-5 1 4 6-5 1 3 6-5 2c0 5-1 9-4 11-3-2-4-6-4-11l-5-2 3-6-5-1 4-6-5-1 5-6c-2 3-6 3-8-1-3 1-6-1-6-5 0-13 8-23 21-28z"/><path class="m" d="M32 38c4 5 10 5 13 0 3 5 7 5 10 0 3 5 9 5 13 0M38 28c3 4 9 4 12 0 3 4 9 4 12 0"/>' },
  bjorn: { namn: 'Gå ut med nosen först', text: ['Hitta tre saker ute som luktar olika, kanske barr, jord och bark.', 'Blunda och lukta igen. Vilken känner du tydligast?'], svar: 'Snus, snus! Du har en riktig björnnos.', farg: '#855330',
    bild: '<path d="M31 24a10.500 10.500 0 0 1 10 6c6-2 12-2 18 0a10.500 10.500 0 1 1 14 14c2 4 3 8 3 12 0 14-12 23-26 23S24 70 24 56c0-4 1-8 3-12a10.500 10.500 0 0 1 4-20z"/><ellipse class="h" cx="50" cy="59" rx="9.500" ry="6.500"/><path class="m" d="M50 65v5M43 71c4 3 10 3 14 0"/><circle class="h" cx="38" cy="47" r="3"/><circle class="h" cx="62" cy="47" r="3"/>' },
  utter: { namn: 'Hitta ett spår', text: ['Leta i snö, lera eller sand. Vem har gått där?', 'Följ spåret en bit. Åt vilket håll var den på väg?'], vuxen: 'Nära vatten och is ska en vuxen vara med.', svar: 'Fint spårat! Kanske går vi samma väg.', farg: '#22747c',
    bild: '<path d="M50 48c10 0 18 8 18 16 0 7-6 8-10 8-3 0-5-2-8-2s-5 2-8 2c-4 0-10-1-10-8 0-8 8-16 18-16z"/><ellipse cx="25" cy="49" rx="5.500" ry="7.500" transform="rotate(-38 25 49)"/><ellipse cx="36" cy="35" rx="5.800" ry="8.200" transform="rotate(-18 36 35)"/><ellipse cx="50" cy="30" rx="5.800" ry="8.500"/><ellipse cx="64" cy="35" rx="5.800" ry="8.200" transform="rotate(18 64 35)"/><ellipse cx="75" cy="49" rx="5.500" ry="7.500" transform="rotate(38 75 49)"/>' },
  lax: { namn: 'Hitta vatten som rinner', text: ['Leta upp en bäck eller en å. När det regnar duger ett dike.', 'Släpp i ett löv. Åt vilket håll åker det, och åt vilket håll skulle laxen simma hem?'], vuxen: 'Ta med en vuxen till vattnet.', svar: 'Just det, mot strömmen! Vi ses i älven.', farg: '#ab4436',
    bild: '<path d="M30 40c10-14 26-18 42-15-3 15-15 25-32 22l-9 6-3-4z"/><path class="m" d="M36 44c9-4 17-9 25-14"/><path class="s" d="M20 62c7-6 13-6 20 0s13 6 20 0 13-6 20 0M26 75c6-5 11-5 17 0s11 5 17 0 9-4 14-1"/>' },
};
export const UTEDJUR = Object.keys(UTE) as UteDjur[];
const NS = 'http://www.w3.org/2000/svg';
/** Märket: ett runt tygmärke med stygn. Innan uppdraget är gjort syns bara stygnen som visar var det ska sitta. */
export function marke(d: UteDjur, har: boolean) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', har ? 'marke har' : 'marke'); s.style.setProperty('--f', UTE[d].farg);
  s.innerHTML = `<circle class="tyg" cx="50" cy="50" r="48"/><circle class="inre" cx="50" cy="50" r="40"/><circle class="stygn" cx="50" cy="50" r="44"/><g>${UTE[d].bild}</g>`; return s;
}
const el = <K extends keyof HTMLElementTagNameMap>(t: K, klass = '', text = '') => { const e = document.createElement(t); if (klass) e.className = klass; if (text) e.textContent = text; return e; };
const dag = (iso: string) => { const t = new Date(iso); return isNaN(+t) ? '' : t.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' }); };
/** Uppdraget som det ser ut i naturboken. nar: ropas när märket har kommit eller gått. */
export function uppdrag(d: UteDjur, bild: string, nar: () => void) {
  const U = UTE[d], s = el('section', 'ute'); s.tabIndex = -1; s.setAttribute('aria-label', 'Nu är det din tur'); s.style.setProperty('--plats', `url("${bild}")`);
  const rita = (nyss = false) => {
    const nar_ = lasUte()[d], har = !!nar_; s.replaceChildren(); s.classList.toggle('gjort', har); s.classList.toggle('nyss', nyss);
    const m = el('div', 'fast'), t = el('div', 'om'), hd = el('div', 'huvud'); m.append(marke(d, har)); if (nyss) for (let i = 0; i < 9; i++) { const l = el('i'); l.style.setProperty('--n', String(i)); m.append(l); }
    hd.append(el('p', 'overrad', har ? 'Du gjorde det!' : 'Nu är det din tur'), el('h4', '', U.namn));
    if (har) { const v = el('p', 'svar', `”${U.svar}”`); v.setAttribute('role', 'status'); const g = dag(nar_), a = el('button', 'angra', 'Ta bort märket'); a.onclick = () => { gjortUte(d, false); rita(); s.focus({ preventScroll: true }); nar(); }; const f = el('p', 'nar', g ? `${g[0].toUpperCase()}${g.slice(1)}` : ''); f.append(a); t.append(v, f); }
    else { for (const x of U.text) t.append(el('p', '', x)); if (U.vuxen) t.append(el('p', 'med', U.vuxen)); const b = el('button', 'klart', 'Jag gjorde det!'); b.onclick = () => { gjortUte(d, true); rita(true); s.focus({ preventScroll: true }); navigator.vibrate?.(35); nar(); }; t.append(b); }
    s.append(m, hd, t);
  };
  rita(); return s;
}
/** Vägen till uppdraget när djurets berättelse är slut. Finns inte om uppdraget redan är gjort. */
export function utvag(d: UteDjur, ga: () => void) {
  if (lasUte()[d]) return null; const b = el('button', 'utvag'), t = el('span'); t.append(el('small', '', 'Nu är det din tur'), el('b', '', UTE[d].namn)); b.append(marke(d, true), t); b.insertAdjacentHTML('beforeend', '<svg class="pilen" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13.500M13 6.500 18.500 12 13 17.500"/></svg>'); b.onclick = ga; return b;
}
