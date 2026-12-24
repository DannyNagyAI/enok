import type { Bok } from './bok';
import { DJUR } from './bok';
import type { Djur } from './varld';
import { ORT } from './arter';

/* namn och text: kortet. bild: nålens porträtt. at: platsen på kartbilden i procent. nal: hur långt från platsen nålen sitter, i bildpunkter.
   Platser med en egen sida öppnas dit, och färgen är den som tonar över på vägen. */
type Plats = { namn: string; text: string; at: [number, number]; nal: [number, number]; bild?: string; sida?: string; farg?: string; ikon?: string };
const PLATSER: Record<string, Plats> = {
  fjall: { namn: 'Helags', text: 'Samma fjäll, tre djur', at: [37.36, 42.5], nal: [-62, -66], bild: 'orn' },
  ekorre: { namn: 'Ljungdalen', text: 'Var en ekorre i skogen', at: [38.5, 43.45], nal: [74, -34], bild: 'ekorre', sida: 'ekorre.html', farg: '#8d8a62' },
  bjorn: { namn: 'Sonfjället', text: 'Var en björn om hösten', at: [40.91, 46.35], nal: [44, 66], bild: 'bjorn', sida: 'bjorn.html', farg: '#c99a82' },
  utter: { namn: 'Skuleskogen', text: 'Var en utter på vintern', at: [57.77, 42.2], nal: [30, 62], bild: 'utter', sida: 'utter.html', farg: '#a9b6cf' },
  lax: { namn: 'Kalix älv', text: 'Var en lax på väg hem', at: [68.7, 21.23], nal: [-66, 16], bild: 'lax', sida: 'lax.html', farg: '#8fa07c' },
  hav: { namn: 'Havet', text: 'Havet sover än', at: [62.2, 63.49], nal: [0, 0], ikon: '<path d="M3 8.500c2.300-2.200 4.200-2.200 6.300 0s4 2.200 6 0 3.700-2.200 5.700-.2M3 15c2.300-2.200 4.200-2.200 6.300 0s4 2.200 6 0 3.700-2.200 5.700-.2"/>' },
  natt: { namn: 'Natten', text: 'Natten sover än', at: [45.6, 74.8], nal: [0, 0], ikon: '<path d="M19.500 14.200A8 8 0 1 1 9.800 4.500a6.300 6.300 0 0 0 9.700 9.700zM17 4v3.400M15.300 5.700h3.400"/>' },
  ang: { namn: 'Ängen', text: 'Ängen sover än', at: [39.92, 84.3], nal: [0, 0], ikon: '<circle cx="12" cy="8.500" r="1.900"/><path d="M12 6.600c-2.200-4.300 2.200-4.300 0 0zM13.800 7.900c3.400-3.400 4.700.8 0 0zM13.100 10c4.700 1.200 1.200 3.900 0 0zM10.900 10c-1.200 3.900-4.700 1.200 0 0zM10.200 7.900c-4.700.8-3.400-3.400 0 0zM12 10.600V21M12 17.500c2.800 0 4.200-1 4.800-3"/>' },
};
/* Atlasen: breddgrader, längdgrader, polcirkeln och havens namn. Linjerna är räknade i samma projektion som kartbilden (tools/baka_karta.py) */
const ATLAS = `<svg viewBox="0 0 1500 1960" aria-hidden="true"><path d="M6 1569L207 1597 409 1615 612 1623 815 1622 1017 1611 1219 1591 1421 1561M42 1348L233 1375 424 1392 616 1401 808 1400 1000 1389 1192 1370 1382 1341M78 1128L258 1153 439 1170 620 1178 802 1177 983 1167 1163 1148 1343 1120M116 907L285 932 454 948 625 955 795 954 965 945 1134 927 1303 900M154 687L312 710 470 725 629 732 788 731 947 722 1105 705 1262 680M193 466L339 488 486 503 633 510 781 509 928 500 1075 484 1221 460M232 246L367 267 502 280 638 287 774 286 909 278 1044 263 1179 240M362 1835L388 1479 415 1124 442 768 470 412 499 56M624 1846L630 1490 635 1134 640 777 646 421 652 64M887 1842L871 1486 855 1130 839 774 822 418 804 61M1148 1824L1113 1469 1075 1114 1037 759 997 404 957 49M1410 1790L1353 1437 1294 1083 1234 731 1172 378 1108 26"/><path class="pol" id="pol" d="M204 404L292 418 380 430 468 438 557 444 646 447 734 447 823 444 912 438 1000 430 1088 418 1176 404 1264 387 1351 367"/>
<text class="polnamn" dy="-10"><textPath href="#pol" startOffset="82%">Polcirkeln</textPath></text><g class="hav"><text x="1064" y="606" transform="rotate(-62 1064 606)">Bottenviken</text><text x="950" y="1160">Bottenhavet</text><text x="990" y="1640">Östersjön</text><text x="395" y="590" transform="rotate(-32 395 590)">Norska havet</text></g></svg>`;
const bas = import.meta.env.BASE_URL, PIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13.500M13 6.500 18.500 12 13 17.500"/></svg>';
const el = <K extends keyof HTMLElementTagNameMap>(t: K, k = '', inne = '') => { const e = document.createElement(t); if (k) e.className = k; if (inne) e.innerHTML = inne; return e; };
const foto = (namn: string, w: number, h: number) => { const i = el('img'); i.src = `${bas}${namn}.webp`; i.width = w; i.height = h; i.alt = ''; i.decoding = 'async'; i.draggable = false; return i; };

/** Kartan över Sverige: Wildas värld. Platser som finns har djur på sina nålar och ett kort att svepa till, resten sover. */
export class Karta {
  oppen = false; private rot = document.getElementById('karta')!; private blad = document.getElementById('blad')!; private kort = document.getElementById('korten')!; private vald = 'fjall'; private sett = false; private byggd = false; private pan = [0, 0]; private rullar = 0;
  constructor(private bok: Bok, private still: boolean) {
    document.querySelector<HTMLElement>('.tillkarta')!.onclick = () => this.visa();
    addEventListener('pageshow', e => { if (e.persisted) this.visa(); }); addEventListener('resize', () => { if (this.oppen) { this.kamera(undefined, true); this.till(this.vald, true); } });
    // svep mellan korten: det som stannar i mitten är valt
    this.kort.addEventListener('scroll', () => { if (this.lista || !this.oppen) return; clearTimeout(this.rullar); this.rullar = window.setTimeout(() => { const m = this.kort.scrollLeft + this.kort.clientWidth / 2, k = [...this.kort.children] as HTMLElement[], n = k.reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - m) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - m) ? b : a); const p = n.dataset.kort!; if (p === 'sover' ? !PLATSER[this.vald].ikon : p !== this.vald) this.valj(p === 'sover' ? 'hav' : p, false); }, 90); });
    // kartan går att dra i
    let ner: number[] | null = null; const ut = () => { ner = null; this.blad.classList.remove('dras'); };
    this.rot.addEventListener('pointerdown', e => { if (!(e.target as Element).closest('button, #korten')) ner = [e.clientX - this.pan[0], e.clientY - this.pan[1]]; });
    this.rot.addEventListener('pointermove', e => { if (!ner || !this.oppen) return; const g = (v: number, m: number) => Math.max(-m, Math.min(m, v)); this.pan = [g(e.clientX - ner[0], innerWidth * .4), g(e.clientY - ner[1], innerHeight * .4)]; this.blad.classList.add('dras'); this.kamera(); });
    this.rot.addEventListener('pointerup', ut); this.rot.addEventListener('pointercancel', ut);
  }
  /** Korten ligger i en lista bredvid kartan på breda skärmar, och i en rad att svepa på höga. */
  private get lista() { return innerWidth > innerHeight; }
  /** Bilderna hämtas först när fjället är klart, så att de aldrig fördröjer den första bilden. */
  bygg() {
    if (this.byggd) return; this.byggd = true; (this.blad.querySelector('img') as HTMLImageElement).src = `${bas}karta.webp`; this.blad.append(el('div', 'atlas', ATLAS));
    for (const [p, P] of Object.entries(PLATSER)) {
      const [x, y] = P.nal, b = el('button', P.ikon ? 'plats sover' : 'plats'); b.dataset.plats = p; b.style.cssText = `left:${P.at[0]}%;top:${P.at[1]}%;--x:${x}px;--y:${y}px;--l:${Math.hypot(x, y).toFixed(1)}px;--v:${Math.atan2(-y, -x).toFixed(3)}rad`; b.setAttribute('aria-label', P.ikon ? P.text : `${P.namn}. ${P.text}`);
      if (P.ikon) b.innerHTML = `<span class="boll glas"><svg viewBox="0 0 24 24" aria-hidden="true">${P.ikon}</svg></span>`; else { const s = el('span', 'boll'); s.append(foto(`kort-${P.bild}`, 200, 200)); b.append(el('i', 'skaft'), s, el('b', '', P.namn)); }
      b.onclick = () => { if (!P.ikon && this.vald === p) this.in(); else this.valj(p); }; this.blad.append(b);
      if (P.ikon) continue;
      const k = el('button', 'kort'); k.dataset.kort = p; k.setAttribute('aria-label', `${P.namn}. ${P.text}`); const r = el('span', 'remsa'); r.append(el('span', 'ord', `<b>${P.namn}</b><span>${P.text}</span>`), el('span', 'ga', PIL)); k.append(foto(`plats-${p}`, 720, 446)); r.prepend(el('span', 'ort', ORT[p as keyof typeof ORT].replace(/^.*, /, ''))); if (p === 'fjall') k.append(el('span', 'vart')); k.append(r);
      k.onclick = () => { if (this.vald === p || this.lista) { this.vald = p; this.in(); } else this.valj(p); }; if (matchMedia('(hover: hover)').matches) k.onmouseenter = () => { if (this.lista && this.oppen) this.valj(p); }; k.onfocus = () => { if (this.oppen && k.matches(':focus-visible')) this.valj(p); }; this.kort.append(k);
    }
    const s = el('div', 'kort sover glas'); s.dataset.kort = 'sover'; s.innerHTML = `<span class="tre">${['hav', 'natt', 'ang'].map(p => `<svg viewBox="0 0 24 24" aria-hidden="true">${PLATSER[p].ikon}</svg>`).join('')}</span><b></b><span>Fler platser vaknar senare</span>`; this.kort.append(s); this.valj('fjall', false);
  }
  /** Ställer kartan så att platsen hamnar rätt på skärmen. z är hur nära man är. */
  private kamera(z?: number, genast = false) {
    const P = PLATSER[this.vald], b = this.blad, bred = this.lista, n = z ?? (P.ikon ? 1.02 : 1.22), x = innerWidth * (bred ? .66 : P.ikon ? .6 : .42), y = innerHeight * (bred ? P.ikon ? .55 : .43 : P.ikon ? .5 : .37); if (genast) b.classList.add('genast');
    b.style.setProperty('--z', String(n)); b.style.transform = `translate(${(x + this.pan[0] - P.at[0] / 100 * b.offsetWidth * n).toFixed(1)}px, ${(y + this.pan[1] - P.at[1] / 100 * b.offsetHeight * n).toFixed(1)}px) scale(${n})`; if (genast) { void b.offsetWidth; b.classList.remove('genast'); }
  }
  private till(p: string, genast = false) { const k = this.kort.querySelector<HTMLElement>(`[data-kort=${PLATSER[p].ikon ? 'sover' : p}]`); if (k && !this.lista) this.kort.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - this.kort.clientWidth / 2, behavior: genast || this.still ? 'instant' : 'smooth' }); }
  private valj(p: string, rulla = true) {
    this.vald = p; this.pan = [0, 0]; for (const b of this.rot.querySelectorAll<HTMLElement>('.plats')) b.setAttribute('aria-pressed', String(b.dataset.plats === p)); for (const k of this.kort.children as Iterable<HTMLElement>) k.classList.toggle('vald', k.dataset.kort === (PLATSER[p].ikon ? 'sover' : p));
    this.kort.querySelector('.sover b')!.textContent = PLATSER[p].ikon ? PLATSER[p].text : 'Resten sover än'; if (rulla) this.till(p); if (this.oppen) this.kamera();
  }
  /** Hur mycket av boken man har fyllt på fjället. */
  private framsteg() { const v = this.kort.querySelector('.vart')!; v.replaceChildren(); for (const d of Object.keys(DJUR) as Djur[]) { const n = this.bok.antal(d), i = foto(`kort-${d}`, 200, 200), h = el('span'); i.alt = `${DJUR[d].namn}, ${n} av ${DJUR[d].allt.length} bilder`; h.style.setProperty('--n', String(n / DJUR[d].allt.length)); h.append(i); v.append(h); } }
  /** Kartan öppnas genom att blicken stiger rakt upp från platsen, tills man ser hela landet. */
  visa() {
    this.bygg(); this.framsteg(); const h = location.hash.slice(1).replace(/-(bok|ute)$/, ''), forsta = !this.sett; this.sett = true; this.oppen = true; this.rot.inert = false; this.rot.classList.remove('bort', 'in'); this.valj(forsta && PLATSER[h]?.sida ? h : 'fjall', false);
    if (!this.still) this.kamera(7, true); document.body.classList.remove('hero'); document.body.classList.add('karta'); this.kamera(undefined, this.still); this.till(this.vald, true);
  }
  /** Kartan kommer närmare, tills man är framme på platsen. */
  in() {
    const P = PLATSER[this.vald]; if (P.ikon) return this.valj('fjall'); if (!this.oppen || this.rot.inert) return; this.rot.inert = true; this.pan = [0, 0]; this.rot.classList.add('in'); if (!this.still) this.kamera(9);
    // platser med egen sida: färgen tonar över, och sidan öppnas. Kartan räknas som öppen hela vägen, så att fjället inte ritas
    if (P.sida) { this.rot.style.setProperty('--till', `${P.farg} url("${new URL(`${bas}plats-${this.vald}.webp`, document.baseURI).href}") center/cover`); this.rot.classList.add('bort'); setTimeout(() => { location.href = `${bas}${P.sida}`; }, this.still ? 0 : 1250); return; }
    this.oppen = false; document.body.classList.remove('karta'); document.getElementById('spela')!.focus({ preventScroll: true });
  }
  /** Tillbaka till örnen och namnet. */
  hem() { if (!this.oppen || this.rot.inert) return; this.oppen = false; this.rot.inert = true; this.rot.classList.add('in'); if (!this.still) this.kamera(5); document.body.classList.remove('karta'); document.body.classList.add('hero'); document.getElementById('upptack')!.focus({ preventScroll: true }); }
}
