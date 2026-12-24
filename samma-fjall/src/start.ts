/** Öppningsbilden: Wilda, sloganen och knappen, som fylls efter hur många byte som verkligen har kommit. Bakom den flyger örnen. */
declare const __BYTE__: number;
const el = (id: string) => document.getElementById(id);
let got = 0, shown = 0, goal = .04, raf = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function tick() { if (goal > .9 && goal < .985) goal += .0006; shown += (goal - shown) * (still ? 1 : .16); el('upptack')?.style.setProperty('--fyllt', shown.toFixed(3)); raf = goal - shown > .002 || goal > .9 && goal < .985 ? requestAnimationFrame(tick) : 0; }
const to = (v: number) => { goal = Math.max(goal, Math.min(1, v)); if (!raf) raf = requestAnimationFrame(tick); };

/** Släpper igenom strömmen och räknar byte på vägen. */
export function count(r: Response): Response {
  if (!r.ok || !r.body) return r;
  return new Response(r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, t) { got += c.byteLength; to(.04 + .88 * got / __BYTE__); t.enqueue(c); } })), { headers: r.headers });
}
/** Fjället syns och örnen flyger: knappen vaknar. */
export function ready(upptack: () => void) {
  goal = shown = 1; const b = el('upptack') as HTMLButtonElement | null; if (!b) return;
  b.style.setProperty('--fyllt', '1'); b.disabled = false; b.querySelector('span')!.textContent = 'Upptäck'; b.classList.add('vaken'); b.onclick = upptack;
}
/** Menyn kommer tillbaka, när man har varit alla tre eller vill byta djur. */
export function tillbaka(klar: boolean) { el('rubrik')!.textContent = klar ? 'Du har varit alla tre!' : 'Vem vill du vara?'; }
