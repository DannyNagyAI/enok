import type { Bok } from './bok';
import { DJUR } from './bok';
import type { Djur } from './varld';

const PLATSER: Record<string, { namn: string; text: string }> = {
  fjall: { namn: 'Samma fjäll', text: 'Helags, i kvällssol' },
  skog: { namn: 'Samma skog', text: 'Skogen sover än. Den vaknar senare.' },
  hav: { namn: 'Samma hav', text: 'Havet sover än. Det vaknar senare.' },
  ang: { namn: 'Samma äng', text: 'Ängen sover än. Den vaknar senare.' },
  natt: { namn: 'Samma natt', text: 'Natten sover än. Den vaknar senare.' },
};

/** Kartan över Sverige: Wildas värld. Platser som finns lyser, resten ligger i dis. */
export class Karta {
  oppen = false; private rot = document.getElementById('karta')!; private vald = 'fjall';
  constructor(private bok: Bok, private still: boolean) {
    for (const b of this.rot.querySelectorAll<HTMLButtonElement>('.plats')) b.onclick = () => { if (b.dataset.plats === 'fjall' && this.vald === 'fjall') this.in(); else this.valj(b.dataset.plats!); };
    this.rot.querySelector<HTMLElement>('.stor')!.onclick = () => this.in(); document.querySelector<HTMLElement>('.tillkarta')!.onclick = () => this.visa();
    this.valj('fjall');
  }
  private valj(p: string) {
    this.vald = p; const s = document.getElementById('skylt')!, P = PLATSER[p], v = s.querySelector('.vart')!; s.querySelector('h2')!.textContent = P.namn; s.querySelector('p')!.textContent = P.text; s.classList.toggle('sover', p !== 'fjall'); for (const b of this.rot.querySelectorAll<HTMLElement>('.plats')) b.setAttribute('aria-pressed', String(b.dataset.plats === p));
    v.replaceChildren(); if (p === 'fjall') for (const d of Object.keys(DJUR) as Djur[]) { const n = this.bok.antal(d), i = document.createElement('img'); i.src = `${import.meta.env.BASE_URL}kort-${d}.webp`; i.width = i.height = 200; i.alt = `${DJUR[d].namn}, ${n} av ${DJUR[d].allt.length} bilder`; const h = document.createElement('span'); h.style.setProperty('--n', String(n / DJUR[d].allt.length)); h.append(i); v.append(h); }
    (s.querySelector('.stor') as HTMLElement).textContent = p === 'fjall' ? 'Till fjället' : 'Välj fjället';
  }
  visa() { const i = this.rot.querySelector('img')!; if (!i.src) i.src = `${import.meta.env.BASE_URL}karta.webp`; this.valj('fjall'); this.oppen = true; this.rot.inert = false; this.rot.classList.remove('zoom'); document.body.classList.add('karta'); }
  /** Kartan kommer närmare, tills man är framme på fjället. */
  in() {
    if (this.vald !== 'fjall') return this.valj('fjall'); if (!this.oppen) return; this.oppen = false; this.rot.inert = true; if (!this.still) this.rot.classList.add('zoom'); document.body.classList.remove('karta'); document.getElementById('spela')!.focus({ preventScroll: true });
  }
}
