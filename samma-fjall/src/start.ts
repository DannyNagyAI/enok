/** Öppningsbilden: Wilda, sloganen och knappen, som fylls efter hur många byte som verkligen har kommit. Bakom den flyger örnen. */
declare const __BYTE__: number;
const el = (id: string) => document.getElementById(id);
let got = 0, goal = .04, slut = false;
/** Fyllningen glider med en CSS-övergång, som webbläsaren sköter vid sidan av. Därför flyter den även när spelet räknar som mest. */
function to(v: number) { v = Math.min(1, v); if (v <= goal || slut) return; goal = v; const f = el('fyll'); if (!f) return; if (v > .9) { slut = true; f.style.transitionDuration = '5s'; f.style.transform = 'scaleX(.97)'; } else f.style.transform = `scaleX(${v.toFixed(3)})`; }

/** Släpper igenom strömmen och räknar byte på vägen. */
export function count(r: Response): Response {
  if (!r.ok || !r.body) return r;
  return new Response(r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, t) { got += c.byteLength; to(.04 + .88 * got / __BYTE__); t.enqueue(c); } })), { headers: r.headers });
}
/** Fjället syns och örnen flyger: knappen vaknar. */
export function ready(upptack: () => void) {
  const f = el('fyll'); if (f) { f.style.transitionDuration = '.35s'; f.style.transform = 'none'; }
  const b = el('upptack') as HTMLButtonElement | null; if (!b) return;
  b.disabled = false; b.querySelector('span')!.textContent = 'Upptäck'; b.classList.add('vaken'); b.onclick = upptack;
}
/** Menyn kommer tillbaka, när man har varit alla tre eller vill byta djur. */
export function tillbaka(klar: boolean) { el('rubrik')!.textContent = klar ? 'Du har varit alla tre!' : 'Vem vill du vara?'; }
