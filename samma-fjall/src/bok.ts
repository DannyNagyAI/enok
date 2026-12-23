import { LINES, hort, type Line } from './voice';
import type { Djur } from './varld';

/* Naturboken: allt man har upptäckt som djur, sparat på den egna enheten. Boken fylls i tysthet medan man spelar.
   Texten är alltid djurets egna ord, så att bok, röst och FAKTA.md säger samma sak. */
type Upptackt = readonly [Line, string, string]; // replik, namn, ledtråd innan man har upptäckt den
export const DJUR: Record<Djur, { namn: string; allt: readonly Upptackt[] }> = {
  lammel: { namn: 'Lämmel', allt: [['l_mat', 'Mossa och gräs', 'Ät något gott'], ['l_ha', 'Liten men modig', 'Skrik åt räven'], ['l_skugga', 'Skuggan', 'Håll koll på himlen'], ['l_inne', 'Ungarna', 'Spring hem till boet'], ['l_vinter', 'Under snön', 'Lyssna hemma i boet'], ['l_is', 'När snön blir is', 'Stanna kvar i boet']] },
  rav: { namn: 'Fjällräv', allt: [['r_lyssna', 'Ljud under snön', 'Stå stilla på snön'], ['r_skugga', 'Örnen kommer', 'På vägen hem'], ['r_is', 'Snö och is', 'Ge valparna mat'], ['r_rod', 'Rödräven', 'Titta bort mot heden'], ['r_forr', 'Nästan borta', 'Sitt med valparna'], ['r_inne', 'Lyan', 'Kryp ner i lyan']] },
  orn: { namn: 'Kungsörn', allt: [['bo', 'Boet', 'Flyg hem till klippan'], ['agg', 'Två ägg', 'Stanna vid boet'], ['ungar', 'Ungarna', 'Lyssna vid boet'], ['ripa', 'Ripan', 'Titta ner på heden'], ['topp', 'Högst upp', 'Landa på Helags'], ['hopp', 'Fridlyst', 'Jaga och flyg hem']] },
};
/** Trådarna mellan djuren. De syns först när man har upptäckt dem själv. */
const TRADAR: readonly { kraver: readonly Line[]; mellan: string; sager: Line; vem: string; tips: string }[] = [
  { kraver: ['r_mat'], mellan: 'M50 50 L150 250', sager: 'r_mat', vem: 'Lämmel och fjällräv', tips: 'Var fjällräv och ge valparna mat' },
  { kraver: ['lammel'], mellan: 'M150 250 L250 50', sager: 'lammel', vem: 'Lämmel och kungsörn', tips: 'Var kungsörn och lyssna vid boet' },
  { kraver: ['r_skugga'], mellan: 'M50 50 L250 50', sager: 'r_skugga', vem: 'Kungsörn och fjällräv', tips: 'Var fjällräv och spring hem med maten' },
];
const ALLA = new Set<Line>([...Object.values(DJUR).flatMap(d => d.allt.map(u => u[0])), ...TRADAR.flatMap(t => t.kraver)]);
const NYCKEL = 'wilda-bok', $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, bas = import.meta.env.BASE_URL;
const el = <K extends keyof HTMLElementTagNameMap>(t: K, klass = '', text = '') => { const e = document.createElement(t); if (klass) e.className = klass; if (text) e.textContent = text; return e; };

export class Bok {
  oppen = false; private har = new Set<Line>(); private nya = new Set<Line>(); private flik: Djur | 'ihop' = 'lammel'; private ljud?: HTMLAudioElement; private raf = 0; private ruta = $<HTMLDialogElement>('bok');
  constructor(private tyst: () => boolean, private lage: (oppen: boolean) => void) {
    try { const s = JSON.parse(localStorage.getItem(NYCKEL) ?? '{}') as { har?: Line[]; nya?: Line[] }; for (const k of s.har ?? []) if (ALLA.has(k)) this.har.add(k); for (const k of s.nya ?? []) if (this.har.has(k)) this.nya.add(k); } catch { /* får inte sparas */ }
    hort.nar = k => { if (!ALLA.has(k) || this.har.has(k)) return; this.har.add(k); this.nya.add(k); this.spara(); };
    for (const b of document.querySelectorAll<HTMLButtonElement>('.tillbok')) b.onclick = () => this.visa();
    this.ruta.addEventListener('close', () => { this.tystna(); this.oppen = false; this.marke(); this.lage(false); });
    this.ruta.addEventListener('cancel', e => { if (!$('stort').hidden) { e.preventDefault(); this.ner(); } });
    $('stort').onclick = () => this.ner();
    const tom = $('tom'), fraga = 'Töm naturboken'; let saker = 0; tom.onclick = () => { clearTimeout(saker); if (tom.textContent === fraga) { tom.textContent = 'Säker? Tryck en gång till'; saker = window.setTimeout(() => { tom.textContent = fraga; }, 4000); return; } this.har.clear(); this.nya.clear(); this.spara(); tom.textContent = 'Boken är tom'; saker = window.setTimeout(() => { tom.textContent = fraga; }, 2500); };
    this.marke();
  }
  /** Hur många bilder man har av ett djur. */
  antal(d: Djur) { return DJUR[d].allt.filter(u => this.har.has(u[0])).length; }
  private spara() { try { localStorage.setItem(NYCKEL, JSON.stringify({ har: [...this.har], nya: [...this.nya] })); } catch { /* får inte sparas */ } this.marke(); }
  private marke() {
    const n = this.nya.size; for (const i of document.querySelectorAll<HTMLElement>('.tillbok i')) { i.hidden = !n; i.textContent = String(n); }
    for (const b of document.querySelectorAll('.rund.tillbok')) b.setAttribute('aria-label', n ? `Min naturbok, ${n} nya` : 'Min naturbok');
    const v = document.querySelector<HTMLElement>('.tillbok.nytt')!; v.hidden = !n; v.lastElementChild!.textContent = n === 1 ? 'En ny bild i din naturbok' : `${n} nya bilder i din naturbok`;
  }
  /** Öppnar på sidan där det har hänt något nytt. */
  visa() {
    if (this.oppen) return; const ny = (Object.keys(DJUR) as Djur[]).find(d => DJUR[d].allt.some(u => this.nya.has(u[0]))); if (ny) this.flik = ny; else if (this.nya.size) this.flik = 'ihop';
    this.oppen = true; this.lage(true); this.ner(); this.rita(); this.ruta.showModal();
  }
  private rita() {
    const nav = $('flikar'), sida = $('sida'); nav.replaceChildren(); sida.replaceChildren(); sida.scrollTop = 0; sida.className = this.flik;
    for (const d of [...Object.keys(DJUR), 'ihop'] as (Djur | 'ihop')[]) {
      const b = el('button', d); b.setAttribute('aria-current', String(d === this.flik)); if (d === 'ihop') { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17 6 7h12z"/><circle class="fyll" cx="12" cy="18" r="3"/><circle class="fyll" cx="6" cy="6.500" r="3"/><circle class="fyll" cx="18" cy="6.500" r="3"/></svg>'; b.setAttribute('aria-label', 'Så hänger vi ihop'); } else { const i = el('img'); i.src = `${bas}kort-${d}.webp`; i.alt = DJUR[d].namn; b.append(i); }
      const nytt = d === 'ihop' ? TRADAR.some(t => t.kraver.some(k => this.nya.has(k) && !Object.values(DJUR).some(x => x.allt.some(u => u[0] === k)))) : DJUR[d].allt.some(u => this.nya.has(u[0])); b.classList.toggle('ny', nytt && d !== this.flik);
      b.onclick = () => { this.flik = d; this.rita(); nav.querySelector<HTMLElement>('[aria-current=true]')?.focus({ preventScroll: true }); }; nav.append(b);
    }
    if (this.flik === 'ihop') return this.ihop(sida); const D = DJUR[this.flik], n = this.antal(this.flik);
    const h = el('h3', '', D.namn), r = el('span', 'raknat', n === D.allt.length ? 'Alla bilder!' : `${n} av ${D.allt.length} bilder`); h.append(r); const g = el('div', 'album');
    for (const [k, namn, tips] of D.allt) {
      if (!this.har.has(k)) { const t = el('div', 'foto tomt'); t.append(el('b', '', '?'), el('span', '', tips)); g.append(t); continue; }
      const b = el('button', 'foto'), i = el('img'); i.src = `${bas}bok/${k}.webp`; i.alt = ''; i.width = 480; i.height = 360; b.append(i, el('span', '', namn)); if (this.nya.delete(k)) b.classList.add('ny'); b.onclick = () => this.upp(k, i.src, namn); g.append(b);
    }
    sida.append(h, g); this.spara();
  }
  /** Så hänger djuren ihop: tre bilder och trådarna mellan dem. */
  private ihop(sida: HTMLElement) {
    const n = TRADAR.filter(t => t.kraver.every(k => this.har.has(k))), h = el('h3', '', 'Så hänger vi ihop'); h.append(el('span', 'raknat', n.length === 3 ? 'Alla trådar!' : `${n.length} av 3 trådar`));
    const v = el('div', 'vav'), alla = (Object.keys(DJUR) as Djur[]); v.innerHTML = `<svg viewBox="0 0 300 300" aria-hidden="true">${TRADAR.map(t => `<path class="${n.includes(t) ? 'hel' : ''}" pathLength="1" d="${t.mellan}"/>`).join('')}</svg>`;
    for (const d of alla) { const i = el('img', d); i.src = `${bas}kort-${d}.webp`; i.alt = DJUR[d].namn; v.append(i); }
    const l = el('div', 'tradar'); for (const t of TRADAR) { if (!n.includes(t)) { const p = el('div', 'trad tomt'); p.append(el('b', '', '?'), el('span', '', t.tips)); l.append(p); continue; } const b = el('button', 'trad'); b.append(el('b', '', t.vem), el('span', '', LINES[t.sager][1].map(x => x[1]).slice(t.sager === 'lammel' ? 1 : t.sager === 'r_mat' ? 2 : 1).join(' '))); for (const k of t.kraver) if (this.nya.delete(k)) b.classList.add('ny'); b.onclick = () => this.las(t.sager, b.lastElementChild as HTMLElement); l.append(b); }
    sida.append(h, v, l); this.spara();
  }
  /** Bilden kommer närmare och djuret berättar igen. */
  private upp(k: Line, src: string, namn: string) { const s = $('stort'), i = s.querySelector('img')!; i.src = src; i.alt = namn; s.hidden = false; s.querySelector('button')!.focus({ preventScroll: true }); this.las(k, s.querySelector('p')!, true); }
  private ner() { this.tystna(); $('stort').hidden = true; }
  private las(k: Line, ruta: HTMLElement, skriv = false) {
    this.tystna(); const [T, ord] = LINES[k]; let S: HTMLElement[] = []; if (skriv) { ruta.replaceChildren(); S = ord.map(([, t], i) => { const s = el('span', '', (i ? ' ' : '') + t); ruta.append(s); return s; }); }
    const tyst = this.tyst(), t0 = performance.now(), a = tyst ? null : new Audio(`${bas}rost/${k}.mp3`); this.ljud = a ?? undefined; let utan = !a; if (a) { a.play().catch(() => { utan = true; }); }
    const steg = () => { const t = utan ? (performance.now() - t0) / 1000 : a!.currentTime; S.forEach((s, i) => s.classList.toggle('sagt', t >= ord[i][0] - .05)); if (t < T && !(a?.ended)) this.raf = requestAnimationFrame(steg); else for (const s of S) s.classList.add('sagt'); }; steg();
  }
  private tystna() { cancelAnimationFrame(this.raf); this.ljud?.pause(); this.ljud = undefined; }
}
