import type { PerspectiveCamera } from 'three';
import './sida.css';
import { lasBok } from './spara';
import { UTE, utvag, type UteDjur } from './ute';
/* Vägen tillbaka till kartan, för platserna som har en egen sida. Mitt i spelet frågar den först, så att inget försvinner av misstag.
   Byggs en plats för sig finns ingen karta, och då syns inget av det här. */
declare const __KARTA__: boolean;
const PIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13.500M13 6.500 18.500 12 13 17.500"/></svg>';
const IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.500 9 4.500l6 2.500 5-2v12.500l-5 2-6-2.500-5 2zM9 4.500V17M15 7v12.500"/></svg>';

/** plats: den som är vald när kartan öppnas. slut: rutan som visas när berättelsen är klar. allt: djurets bilder i naturboken, som visas där. */
export function kartknapp(plats: string, tyst: (v: boolean) => void, slut?: HTMLElement, allt: readonly (readonly [string, string, string])[] = []) {
  if (!__KARTA__) return; const hem = () => { location.href = `./index.html#${plats}`; }, knapp = (k: string, t: string, inne = t) => { const b = document.createElement('button'); b.className = k; b.setAttribute('aria-label', t); b.innerHTML = inne; return b; };
  const b = knapp('tillkarta', 'Till kartan', IKON), d = document.createElement('dialog'); d.id = 'lamna'; d.setAttribute('aria-labelledby', 'lamnat'); d.innerHTML = '<h2 id="lamnat">Till kartan?</h2>';
  const kvar = knapp('gul', 'Spela vidare'), ut = knapp('ljus', 'Till kartan'); d.append(kvar, ut); document.body.append(b, d);
  b.onclick = () => { if (document.body.classList.contains('igang')) { tyst(true); d.showModal(); } else hem(); }; kvar.onclick = () => d.close(); ut.onclick = hem; d.addEventListener('close', () => tyst(false));
  if (!slut) return; const s = knapp('ljus', 'Till kartan'), igen = slut.querySelector('button')!; s.onclick = hem; igen.after(s); if (!allt.length) return; const u = plats in UTE ? utvag(plats as UteDjur, () => { location.href = `./index.html#${plats}-ute`; }) : null; if (u) igen.before(u);
  const n = knapp('fynd', 'Se vad du upptäckte'); n.onclick = () => { location.href = `./index.html#${plats}-bok`; }; (u ?? igen).before(n);
  /* bilderna hämtas när slutet visas, så att de aldrig stör spelet */ const visa = () => { if (slut.hidden) return; const { har, nya } = lasBok(), m = allt.filter(a => har.includes(a[0])).length; n.innerHTML = `<span>${allt.map(([k, namn], i) => `<i class="${har.includes(k) ? 'har' : ''}${nya.includes(k) ? ' ny' : ''}" style="--n:${i}${har.includes(k) ? `;background-image:url(./bok/${k}.webp)` : ''}" title="${har.includes(k) ? namn : ''}"></i>`).join('')}</span><span>${m === allt.length ? 'Du hittade alla bilder' : `${m} av ${allt.length} bilder i din naturbok`}</span>${PIL}`; n.setAttribute('aria-label', `${m} av ${allt.length} bilder. Öppna naturboken`); };
  new MutationObserver(visa).observe(slut, { attributes: true, attributeFilter: ['hidden'] });
}
/** För platsen utan slutruta: uppdraget ute glider fram en stund när berättelsen är slut. */
export function dintur(plats: UteDjur) {
  if (!__KARTA__ || document.getElementById('dintur')) return; const b = utvag(plats, () => { location.href = `./index.html#${plats}-ute`; }); if (!b) return; b.id = 'dintur'; document.body.append(b); setTimeout(() => { b.classList.add('bort'); setTimeout(() => b.remove(), 600); }, 14000);
}
/** Rutan är öppen: spelet väntar. */
export const vantar = () => !!document.querySelector('dialog[open]');
/* Hjälptexten får en ruta som är precis så bred som raderna, även när texten bryts */
const hj = document.getElementById('hjalp');
if (hj) new MutationObserver(() => { hj.style.width = ''; const r = document.createRange(); r.selectNodeContents(hj); const skala = hj.getBoundingClientRect().width / hj.offsetWidth || 1; let v = 0, h = 0; for (const q of r.getClientRects()) { v = Math.min(v || q.left, q.left); h = Math.max(h, q.right); } if (h > v) hj.style.width = `${Math.ceil((h - v) / skala) + 46}px`; }).observe(hj, { childList: true, characterData: true, subtree: true });
/** När slutrutan kommer glider bilden undan, så att djuret syns fritt: uppåt på höga skärmar, åt höger på breda. Anropas varje bild. */
let fri = 0; const stilla = matchMedia('(prefers-reduced-motion: reduce)');
export function rum(cam: PerspectiveCamera, slut: HTMLElement, dt: number, upp = .24) {
  const mal = slut.hidden ? 0 : 1; if (fri === mal && (!mal || cam.view?.fullWidth === innerWidth && cam.view.fullHeight === innerHeight)) return; fri = !mal || stilla.matches ? mal : fri + (1 - fri) * (1 - Math.exp(-1.5 * dt)); if (mal && fri > .999) fri = 1;
  const W = innerWidth, H = innerHeight, bred = W > H; if (!fri) cam.clearViewOffset(); else cam.setViewOffset(W, H, bred ? -.13 * fri * W : 0, bred ? 0 : upp * fri * H, W, H);
}
