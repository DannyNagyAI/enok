/** Laddningsbilden: Helags kam ritas och örnen flyger längs den, efter hur många byte som verkligen har kommit. */
declare const __BYTE__: number;
const el = (id: string) => document.getElementById(id) as unknown as SVGPathElement;
let got = 0, shown = 0, goal = .04, raf = 0;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function paint() {
  const p = el('kam'), g = el('vakt'); if (!p || !g) return;
  p.style.strokeDashoffset = String(1 - shown);
  const L = p.getTotalLength(), a = p.getPointAtLength(shown * L), b = p.getPointAtLength(Math.min(L, shown * L + 10)), w = Math.atan2(b.y - a.y, Math.max(1, b.x - a.x)) * 28;
  g.setAttribute('transform', `translate(${a.x.toFixed(1)} ${(a.y - 13).toFixed(1)}) rotate(${w.toFixed(1)})`);
}
function tick() { if (goal > .9 && goal < .985) goal += .0006; shown += (goal - shown) * (still ? 1 : .16); paint(); raf = goal - shown > .002 || goal > .9 && goal < .985 ? requestAnimationFrame(tick) : 0; }
const to = (v: number) => { goal = Math.max(goal, Math.min(1, v)); if (!raf) raf = requestAnimationFrame(tick); };

/** Släpper igenom strömmen och räknar byte på vägen. */
export function count(r: Response): Response {
  if (!r.ok || !r.body) return r;
  return new Response(r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, t) { got += c.byteLength; to(.04 + .88 * got / __BYTE__); t.enqueue(c); } })), { headers: r.headers });
}
/** Fjället syns: linjen blir hel, loggan stannar över den levande bilden tills man trycker. */
export function ready() {
  goal = shown = 1; paint(); const s = document.getElementById('start'); if (!s) return;
  s.classList.add('framme');
}
/** Resan börjar: loggan lättar. */
export function leave() { document.getElementById('start')?.classList.add('borta'); }
/** Loggan kommer tillbaka, när man har varit alla tre eller vill byta djur. */
export function tillbaka(klar: boolean) { const s = document.getElementById('start'); if (s) { s.classList.remove('borta'); s.querySelector('b')!.textContent = klar ? 'Du har varit alla tre!' : 'Samma fjäll'; } }
