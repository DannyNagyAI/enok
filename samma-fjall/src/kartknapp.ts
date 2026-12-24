import './kartknapp.css';
/* Vägen tillbaka till kartan, för platserna som har en egen sida. Mitt i spelet frågar den först, så att inget försvinner av misstag.
   Byggs en plats för sig finns ingen karta, och då syns inget av det här. */
declare const __KARTA__: boolean;
const IKON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.500 9 4.500l6 2.500 5-2v12.500l-5 2-6-2.500-5 2zM9 4.500V17M15 7v12.500"/></svg>';

/** bok: knappen till djurets sida i naturboken. plats: den som är vald när kartan öppnas. slut: rutan som visas när berättelsen är klar. */
export function kartknapp(plats: string, tyst: (v: boolean) => void, slut?: HTMLElement, bok = '') {
  if (!__KARTA__) return; const hem = () => { location.href = `./index.html#${plats}`; }, knapp = (k: string, t: string, inne = t) => { const b = document.createElement('button'); b.className = k; b.setAttribute('aria-label', t); b.innerHTML = inne; return b; };
  const b = knapp('tillkarta', 'Till kartan', IKON), d = document.createElement('dialog'); d.id = 'lamna'; d.setAttribute('aria-labelledby', 'lamnat'); d.innerHTML = '<h2 id="lamnat">Till kartan?</h2>';
  const kvar = knapp('gul', 'Spela vidare'), ut = knapp('ljus', 'Till kartan'); d.append(kvar, ut); document.body.append(b, d);
  b.onclick = () => { if (document.body.classList.contains('igang')) { tyst(true); d.showModal(); } else hem(); }; kvar.onclick = () => d.close(); ut.onclick = hem; d.addEventListener('close', () => tyst(false));
  if (slut) { const s = knapp('ljus', 'Till kartan'); s.onclick = hem; slut.querySelector('button')!.after(s); if (bok) { const n = knapp('ljus', bok); n.onclick = () => { location.href = `./index.html#${plats}-bok`; }; s.before(n); } }
}
/** Rutan är öppen: spelet väntar. */
export const vantar = () => !!document.querySelector('dialog[open]');
