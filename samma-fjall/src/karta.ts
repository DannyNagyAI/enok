import type { Bok } from './bok';
import { DJUR } from './bok';
import type { Djur } from './varld';

const PLATSER: Record<string, { namn: string; text: string; till?: string; sida?: string; farg?: string; djur?: string }> = {
  fjall: { namn: 'Samma fjäll', text: 'Helags, i kvällssol', till: 'Till fjället' },
  ekorre: { namn: 'Samma skog', text: 'Ljungdalen, nedanför Helags', till: 'Till skogen', sida: 'ekorre.html', farg: '#8d8a62', djur: 'Ekorren' },
  bjorn: { namn: 'Samma berg', text: 'Sonfjället, när hösten kommer', till: 'Till Sonfjället', sida: 'bjorn.html', farg: '#c99a82', djur: 'Björnen' },
  hav: { namn: 'Samma hav', text: 'Havet sover än. Det vaknar senare.' },
  ang: { namn: 'Samma äng', text: 'Ängen sover än. Den vaknar senare.' },
  natt: { namn: 'Samma natt', text: 'Natten sover än. Den vaknar senare.' },
};

/** Kartan över Sverige: Wildas värld. Platser som finns lyser, resten ligger i dis. */
export class Karta {
  oppen = false; private rot = document.getElementById('karta')!; private vald = 'fjall'; private sett = false;
  constructor(private bok: Bok, private still: boolean) {
    for (const b of this.rot.querySelectorAll<HTMLButtonElement>('.plats')) b.onclick = () => { if (PLATSER[b.dataset.plats!].till && this.vald === b.dataset.plats) this.in(); else this.valj(b.dataset.plats!); };
    this.rot.querySelector<HTMLElement>('.stor')!.onclick = () => this.in(); document.querySelector<HTMLElement>('.tillkarta')!.onclick = () => this.visa();
    this.valj('fjall'); addEventListener('pageshow', e => { if (e.persisted) this.visa(); });
  }
  private valj(p: string) {
    this.vald = p; const s = document.getElementById('skylt')!, P = PLATSER[p], v = s.querySelector('.vart')!; s.querySelector('h2')!.textContent = P.namn; s.querySelector('p')!.textContent = P.text; s.classList.toggle('sover', !P.till); for (const b of this.rot.querySelectorAll<HTMLElement>('.plats')) b.setAttribute('aria-pressed', String(b.dataset.plats === p));
    v.replaceChildren(); if (p === 'fjall') for (const d of Object.keys(DJUR) as Djur[]) { const n = this.bok.antal(d), i = document.createElement('img'); i.src = `${import.meta.env.BASE_URL}kort-${d}.webp`; i.width = i.height = 200; i.alt = `${DJUR[d].namn}, ${n} av ${DJUR[d].allt.length} bilder`; const h = document.createElement('span'); h.style.setProperty('--n', String(n / DJUR[d].allt.length)); h.append(i); v.append(h); }
    if (P.sida) { const i = document.createElement('img'), h = document.createElement('span'); i.src = `${import.meta.env.BASE_URL}kort-${p}.webp`; i.width = i.height = 200; i.alt = P.djur!; h.className = 'ensam'; h.append(i); v.append(h); }
    (s.querySelector('.stor') as HTMLElement).textContent = P.till ?? 'Välj fjället';
  }
  visa() { const i = this.rot.querySelector('img')!; if (!i.src) i.src = `${import.meta.env.BASE_URL}karta.webp`; const h = location.hash.slice(1); this.valj(!this.sett && PLATSER[h]?.sida ? h : 'fjall'); this.sett = true; this.oppen = true; this.rot.inert = false; this.rot.classList.remove('zoom', 'bort'); document.body.classList.add('karta'); }
  /** Kartan kommer närmare, tills man är framme på fjället. */
  in() {
    const P = PLATSER[this.vald]; if (!P.till) return this.valj('fjall'); if (!this.oppen) return; const o = this.rot.querySelector<HTMLElement>(`[data-plats=${this.vald}]`)!.style; this.rot.querySelector<HTMLElement>('#blad')!.style.transformOrigin = `${o.left} ${o.top}`; this.rot.inert = true;
    // platser med egen sida: kartan zoomar in, färgen tonar över, och sidan öppnas. Kartan räknas som öppen hela vägen, så att fjället inte ritas
    if (P.sida) { this.rot.style.setProperty('--till', P.farg!); this.rot.classList.add('bort'); if (!this.still) this.rot.classList.add('zoom'); setTimeout(() => { location.href = `${import.meta.env.BASE_URL}${P.sida}`; }, this.still ? 0 : 1250); return; }
    this.oppen = false; if (!this.still) this.rot.classList.add('zoom'); document.body.classList.remove('karta'); document.getElementById('spela')!.focus({ preventScroll: true });
  }
}
