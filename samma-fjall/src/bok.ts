import { LINES, STUM, hort, type Line } from './voice';
import type { Djur } from './varld';
import { lasBok, lasUte, skrivBok, tomUte } from './spara';
import { UTE, UTEDJUR, marke, uppdrag } from './ute';
import { BJORN, EKORRE, LAX, UPPSLAG, UTTER, rader, type BjornBild, type EkorrBild, type LaxBild, type UtterBild } from './uppslag';
import { ARTER, ORT } from './arter';

/* Naturboken: allt man har upptäckt som djur, sparat på den egna enheten. Boken fylls i tysthet medan man spelar.
   Texten är alltid djurets egna ord, så att bok, röst och FAKTA.md säger samma sak. */
type Upptackt = readonly [Line, string, string]; // replik, namn, ledtråd innan man har upptäckt den
export const DJUR: Record<Djur, { namn: string; allt: readonly Upptackt[] }> = {
  lammel: { namn: 'Lämmel', allt: [['l_hor', 'Lämmelns öron', 'Lyssna när gräset prasslar'], ['l_mat', 'Mossa och gräs', 'Ät något gott'], ['l_ha', 'Liten men modig', 'Skrik åt räven'], ['l_skugga', 'Skuggan', 'Håll koll på himlen'], ['l_inne', 'Ungarna', 'Spring hem till boet'], ['l_vinter', 'Under snön', 'Lyssna hemma i boet'], ['l_is', 'När snön blir is', 'Stanna kvar i boet']] },
  rav: { namn: 'Fjällräv', allt: [['r_lyssna', 'Ljud under snön', 'Stå stilla på snön'], ['r_skugga', 'Örnen kommer', 'På vägen hem'], ['r_is', 'Snö och is', 'Ge valparna mat'], ['r_rod', 'Rödräven', 'Titta bort mot heden'], ['r_forr', 'Nästan borta', 'Sitt med valparna'], ['r_inne', 'Lyan', 'Kryp ner i lyan']] },
  orn: { namn: 'Kungsörn', allt: [['syn', 'Örnblicken', 'Glid lugnt mot heden'], ['bo', 'Boet', 'Flyg hem till klippan'], ['agg', 'Två ägg', 'Stanna vid boet'], ['ungar', 'Ungarna', 'Lyssna vid boet'], ['ripa', 'Ripan', 'Titta ner på heden'], ['topp', 'Högst upp', 'Landa på Helags'], ['hopp', 'Fridlyst', 'Jaga och flyg hem']] },
};
/** Trådarna mellan djuren. De syns först när man har upptäckt dem själv. */
const TRADAR: readonly { kraver: readonly Line[]; mellan: string; sager: Line; vem: string; tips: string }[] = [
  { kraver: ['r_mat'], mellan: 'M50 50 L150 250', sager: 'r_mat', vem: 'Lämmel och fjällräv', tips: 'Var fjällräv och ge valparna mat' },
  { kraver: ['lammel'], mellan: 'M150 250 L250 50', sager: 'lammel', vem: 'Lämmel och kungsörn', tips: 'Var kungsörn och lyssna vid boet' },
  { kraver: ['r_skugga'], mellan: 'M50 50 L250 50', sager: 'r_skugga', vem: 'Kungsörn och fjällräv', tips: 'Var fjällräv och spring hem med maten' },
];
type Bild = Line | BjornBild | EkorrBild | UtterBild | LaxBild; export type Sida = Djur | 'ekorre' | 'bjorn' | 'utter' | 'lax'; const SIDOR: Record<Sida, { namn: string; allt: readonly (readonly [Bild, string, string])[] }> = { ...DJUR, ekorre: EKORRE, bjorn: BJORN, utter: UTTER, lax: LAX };
const ALLA = new Set<Bild>([...BJORN.allt.map(u => u[0]), ...EKORRE.allt.map(u => u[0]), ...UTTER.allt.map(u => u[0]), ...LAX.allt.map(u => u[0]), ...Object.values(DJUR).flatMap(d => d.allt.map(u => u[0])), ...TRADAR.flatMap(t => t.kraver)]);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, bas = import.meta.env.BASE_URL;
const el = <K extends keyof HTMLElementTagNameMap>(t: K, klass = '', text = '') => { const e = document.createElement(t); if (klass) e.className = klass; if (text) e.textContent = text; return e; };

export class Bok {
  oppen = false; private har = new Set<Bild>(); private nya = new Set<Bild>(); private ovriga: string[] = []; private flik: Sida | 'ihop' = 'lammel'; private ljud?: HTMLAudioElement; private raf = 0; private ruta = $<HTMLDialogElement>('bok');
  constructor(private tyst: () => boolean, private lage: (oppen: boolean) => void) {
    this.hamta();
    hort.nar = k => { if (!ALLA.has(k) || this.har.has(k)) return; this.har.add(k); this.nya.add(k); this.spara(); };
    for (const b of document.querySelectorAll<HTMLButtonElement>('.tillbok')) b.onclick = () => this.visa();
    addEventListener('pageshow', e => { if (e.persisted) this.hamta(); });
    this.ruta.addEventListener('close', () => { this.tystna(); this.oppen = false; this.marke(); this.lage(false); });
    this.ruta.addEventListener('cancel', e => { if (!$('stort').hidden) { e.preventDefault(); this.ner(); } });
    $('stort').onclick = () => this.ner();
    const rulle = $('sida'); rulle.addEventListener('scroll', () => this.ruta.classList.toggle('rullad', rulle.scrollTop > 40), { passive: true });
    const tom = $('tom'), fraga = 'Töm naturboken'; let saker = 0; tom.onclick = () => { clearTimeout(saker); if (tom.textContent === fraga) { tom.textContent = 'Säker? Tryck en gång till'; saker = window.setTimeout(() => { tom.textContent = fraga; }, 4000); return; } this.har.clear(); this.nya.clear(); this.ovriga = []; tomUte(); this.spara(); tom.textContent = 'Boken är tom'; saker = window.setTimeout(() => { tom.textContent = fraga; }, 2500); };
  }
  /** Hur många bilder man har av ett djur. */
  antal(d: Sida) { return SIDOR[d].allt.filter(u => this.har.has(u[0])).length; }
  private spara() { skrivBok([...this.ovriga, ...this.har], this.nya); this.marke(); }
  /** Platserna med egen sida kan ha skrivit i boken sedan sist. */
  hamta() { const { har, nya } = lasBok(), kand = (k: string): k is Bild => ALLA.has(k as Bild); this.har = new Set(har.filter(kand)); this.ovriga = har.filter(k => !kand(k)); this.nya = new Set(nya.filter(kand).filter(k => this.har.has(k))); this.marke(); }
  private marke() {
    const n = this.nya.size; for (const i of document.querySelectorAll<HTMLElement>('.tillbok i')) { i.hidden = !n; i.textContent = String(n); }
    for (const b of document.querySelectorAll('.rund.tillbok')) b.setAttribute('aria-label', n ? `Min naturbok, ${n} nya` : 'Min naturbok');
    const v = document.querySelector<HTMLElement>('.tillbok.nytt')!; v.hidden = !n; v.lastElementChild!.textContent = n === 1 ? 'En ny bild i din naturbok' : `${n} nya bilder i din naturbok`;
  }
  /** Öppnar på sidan där det har hänt något nytt. ute: rakt till uppdraget. */
  visa(sida?: Sida, ute = false) {
    if (this.oppen) return; this.hamta(); const ny = (Object.keys(SIDOR) as Sida[]).find(d => SIDOR[d].allt.some(u => this.nya.has(u[0]))); if (sida) this.flik = sida; else if (ny) this.flik = ny; else if (this.nya.size) this.flik = 'ihop';
    this.oppen = true; this.lage(true); this.ner(); this.rita(); this.ruta.showModal(); if (ute) this.tillUte();
  }
  private tillUte() { const u = $('sida').querySelector<HTMLElement>('.ute'); if (!u) return; const rulla = () => u.scrollIntoView({ block: 'center' }); rulla(); requestAnimationFrame(rulla); u.focus({ preventScroll: true }); }
  private flikmarken() { const u = lasUte(); for (const b of $('flikar').children) { const d = b.classList[0] as Sida; b.classList.toggle('ute-klar', !!u[d]); } }
  private rita() {
    const nav = $('flikar'), sida = $('sida'); nav.replaceChildren(); sida.replaceChildren(); sida.scrollTop = 0; sida.className = this.flik;
    for (const d of [...Object.keys(SIDOR), 'ihop'] as (Sida | 'ihop')[]) {
      const b = el('button', d); b.setAttribute('aria-current', String(d === this.flik)); if (d === 'ihop') { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17 6 7h12z"/><circle class="fyll" cx="12" cy="18" r="3"/><circle class="fyll" cx="6" cy="6.500" r="3"/><circle class="fyll" cx="18" cy="6.500" r="3"/></svg>'; b.setAttribute('aria-label', 'Så hänger vi ihop'); } else { const i = el('img'); i.src = `${bas}kort-${d}.webp`; i.alt = SIDOR[d].namn; b.append(i); }
      const nytt = d === 'ihop' ? TRADAR.some(t => t.kraver.some(k => this.nya.has(k) && !Object.values(DJUR).some(x => x.allt.some(u => u[0] === k)))) : SIDOR[d].allt.some(u => this.nya.has(u[0])); b.classList.toggle('ny', nytt && d !== this.flik);
      b.onclick = () => { this.flik = d; this.rita(); nav.querySelector<HTMLElement>('[aria-current=true]')?.focus({ preventScroll: true }); }; nav.append(b);
    }
    this.flikmarken(); nav.querySelector<HTMLElement>('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (this.flik === 'ihop') return this.ihop(sida); const D = SIDOR[this.flik], n = this.antal(this.flik);
    const A = ARTER[this.flik], h = el('header', 'blick'), f = el('img', 'vy'), i = el('img', 'art'), o = el('div'), pr = el('span', 'prickar'), r = el('p', 'raknat'), g = el('div', 'album');
    /* uppslaget öppnar med platsen, djuret och namnet, som första sidan i ett reportage */ f.src = `${bas}plats-${A.plats}.webp`; f.width = 720; f.height = 446; i.src = `${bas}kort-${this.flik}.webp`; i.width = i.height = 200; f.alt = i.alt = '';
    const lat = el('i', '', A.latin); lat.lang = 'la'; o.append(el('h3', '', D.namn), lat); for (let q = 0; q < D.allt.length; q++) pr.append(el('b', q < n ? 'har' : '')); r.append(pr, n === D.allt.length ? 'Du har hittat alla bilder!' : `${n} av ${D.allt.length} bilder`); const po = el('div', 'portratt'), D0 = this.flik, fast = () => { po.querySelector('.marke')?.remove(); if (lasUte()[D0]) po.append(marke(D0, true)); }; po.append(i); fast(); h.append(f, el('p', 'ort', ORT[A.plats]), po, o, r);
    if (D.allt.length % 2) g.classList.add('sinne'); // djurets eget sinne får en bred bild överst
    for (const [k, namn, tips] of D.allt) {
      if (!this.har.has(k)) { const t = el('div', 'foto tomt'); t.append(el('b', '', '?'), el('span', '', tips)); g.append(t); continue; }
      const b = el('button', 'foto'), i = el('img'); i.src = `${bas}bok/${k}.webp`; i.alt = ''; i.width = 480; i.height = 360; b.append(i, el('span', '', namn)); if (this.nya.delete(k)) b.classList.add('ny'); b.onclick = () => this.upp(k, i.src, namn); g.append(b);
    }
    sida.append(h, g, uppdrag(D0, f.src, () => { fast(); this.flikmarken(); })); this.uppslag(sida, this.flik); this.spara();
  }
  /** Något att prova på riktigt, och delen för vuxna. Den är stängd tills någon öppnar den, så att barnets sida förblir barnets. */
  private uppslag(sida: HTMLElement, d0: keyof typeof UPPSLAG) {
    const { prova, vuxen: V, plats } = UPPSLAG[d0], lank = (t: string, u: string) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
    const p = el('section', 'prova'), pi = el('img'); pi.src = `${bas}kort-${d0}.webp`; pi.alt = ''; p.append(pi); const pt = el('div'); pt.append(el('p', 'overrad', 'Prova inne'), el('h4', '', prova.namn), ...prova.text.map(t => el('p', '', t))); p.append(pt);
    const d = el('details', 'vuxen'), f = el('ol'); for (const [q, s] of V.fragor) { const l = el('li'); l.append(el('b', '', q), el('p', '', s)); f.append(l); } const k = el('ul'); for (const [t, u] of V.kallor) { const l = el('li'); l.append(lank(t, u)); k.append(l); }
    const sk = el('p', '', V.skola[0] + ' '); sk.append(lank(V.skola[1], V.skola[2])); d.append(el('summary', '', 'För dig som är vuxen'), el('p', '', `${V.kort} ${plats}`), el('h4', '', 'Uppdraget ute'), el('p', '', 'Det går att göra nära hemma eller på skolgården, på vilken årstid som helst. Barnet trycker själv när det är klart. Märket sparas bara på den här enheten.'), el('h4', '', 'Prata om efteråt'), f, el('h4', '', 'Det här har vi förenklat'), el('p', '', V.enkelt), el('h4', '', 'I skolan'), sk, el('h4', '', 'Härifrån kommer fakta'), k);
    d.addEventListener('toggle', () => { if (d.open) d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); sida.append(p, d);
  }
  /** Så hänger djuren ihop: tre bilder och trådarna mellan dem. */
  private ihop(sida: HTMLElement) {
    const n = TRADAR.filter(t => t.kraver.every(k => this.har.has(k))), h = el('h3', 'ensam', 'Så hänger vi ihop'); h.append(el('span', 'raknat', n.length === 3 ? 'Alla trådar!' : `${n.length} av 3 trådar`));
    const v = el('div', 'vav'), alla = (Object.keys(DJUR) as Djur[]); v.innerHTML = `<svg viewBox="0 0 300 300" aria-hidden="true">${TRADAR.map(t => `<path class="${n.includes(t) ? 'hel' : ''}" pathLength="1" d="${t.mellan}"/>`).join('')}</svg>`;
    for (const d of alla) { const i = el('img', d); i.src = `${bas}kort-${d}.webp`; i.alt = DJUR[d].namn; v.append(i); }
    const l = el('div', 'tradar'); for (const t of TRADAR) { if (!n.includes(t)) { const p = el('div', 'trad tomt'); p.append(el('b', '', '?'), el('span', '', t.tips)); l.append(p); continue; } const b = el('button', 'trad'); b.append(el('b', '', t.vem), el('span', '', LINES[t.sager][1].map(x => x[1]).slice(t.sager === 'lammel' ? 1 : t.sager === 'r_mat' ? 2 : 1).join(' '))); for (const k of t.kraver) if (this.nya.delete(k)) b.classList.add('ny'); b.onclick = () => this.las(t.sager, b.lastElementChild as HTMLElement); l.append(b); }
    const u = lasUte(), m = UTEDJUR.filter(d => u[d]).length, s = el('section', 'samling'), sh = el('h4', '', 'Mina märken'), sg = el('div'); sh.append(el('span', 'raknat', m === UTEDJUR.length ? 'Du har alla märken!' : m ? `${m} av ${UTEDJUR.length} märken` : 'Gör ett uppdrag ute, så får du ditt första märke'));
    for (const d of UTEDJUR) { const b = el('button'); b.append(marke(d, !!u[d]), el('span', '', SIDOR[d].namn)); b.setAttribute('aria-label', `${SIDOR[d].namn}: ${UTE[d].namn}. ${u[d] ? 'Du har märket' : 'Inte gjort än'}`); b.onclick = () => { this.flik = d; this.rita(); this.tillUte(); }; sg.append(b); }
    s.append(sh, sg); sida.append(h, v, l, s); this.spara();
  }
  /** Bilden kommer närmare och djuret berättar igen. */
  private upp(k: Bild, src: string, namn: string) { const s = $('stort'), i = s.querySelector('img')!; i.src = src; i.alt = namn; s.hidden = false; s.querySelector('button')!.focus({ preventScroll: true }); this.las(k, s.querySelector('p')!, true); }
  private ner() { this.tystna(); $('stort').hidden = true; }
  private las(k: Bild, ruta: HTMLElement, skriv = false) {
    this.tystna(); const egen = k in LINES, [T, ord] = egen ? LINES[k as Line] : rader(k as BjornBild | EkorrBild | UtterBild | LaxBild); let S: HTMLElement[] = []; if (skriv) { ruta.replaceChildren(); S = ord.map(([, t], i) => { const s = el('span', '', (i ? ' ' : '') + t); ruta.append(s); return s; }); }
    const tyst = this.tyst() || !egen || STUM.has(k), t0 = performance.now(), a = tyst ? null : new Audio(`${bas}rost/${k}.mp3`); this.ljud = a ?? undefined; let utan = !a; if (a) { a.play().catch(() => { utan = true; }); }
    const steg = () => { const t = utan ? (performance.now() - t0) / 1000 : a!.currentTime; S.forEach((s, i) => s.classList.toggle('sagt', t >= ord[i][0] - .05)); if (t < T && !(a?.ended)) this.raf = requestAnimationFrame(steg); else for (const s of S) s.classList.add('sagt'); }; steg();
  }
  private tystna() { cancelAnimationFrame(this.raf); this.ljud?.pause(); this.ljud = undefined; }
}
