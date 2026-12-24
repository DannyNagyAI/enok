/** Öppningsbilden: solen går upp över Helags medan allt hämtas, sedan flyger örnen in och knappen kommer. Själva soluppgången ligger i index.html. */
declare const __BYTE__: number;
declare global { interface Window { gryning?: { mal(v: number): void; klar: Promise<void> } } }
const el = (id: string) => document.getElementById(id);
let got = 0;

/** Släpper igenom strömmen och räknar byte på vägen. Solen följer med. */
export function count(r: Response): Response {
  if (!r.ok || !r.body) return r;
  return new Response(r.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, t) { got += c.byteLength; window.gryning?.mal(.95 * got / __BYTE__); t.enqueue(c); } })), { headers: r.headers });
}
/** Allt är hämtat och uppvärmt. Väntar tills det är dag. */
export async function dag() { window.gryning?.mal(1); await window.gryning?.klar; }
/** Fjället syns och örnen är på väg in: knappen vaknar. */
export function ready(upptack: () => void) {
  el('vant')?.remove(); document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#4a63a0'); setTimeout(() => el('gry')?.remove(), 2500);
  const b = el('upptack') as HTMLButtonElement | null; if (!b) return; b.disabled = false; b.classList.add('vaken'); b.onclick = upptack;
}
/** Menyn kommer tillbaka, när man har varit alla tre eller vill byta djur. */
export function tillbaka(klar: boolean) { el('rubrik')!.textContent = klar ? 'Du har varit alla tre!' : 'Vem vill du vara?'; }
