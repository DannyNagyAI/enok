import { LINES, type Line } from './voice';

/** Texten kommer i samma takt som rösten. Orden som sägs lyser upp, ett i taget. */
export class Text {
  private key = ''; private words: { el: HTMLElement; t: number }[] = []; private now?: HTMLElement; private hold = 0;
  constructor(private box: HTMLElement) {}
  update(dt: number, line: Line | null, t: number) {
    if (!line) { if (this.now && (this.hold -= dt) < 0) this.drop(); return; }
    this.hold = .9; const [len, ph] = LINES[line]; let i = 0; while (i + 1 < ph.length && t >= ph[i + 1][0] - .12) i++;
    const k = line + i; if (k !== this.key || !this.now) { this.drop(); this.key = k; this.make(ph[i][0], (ph[i + 1]?.[0] ?? len) - .3, ph[i][1]); }
    for (const w of this.words) if (t >= w.t) { w.el.classList.add('sagt'); }
  }
  private make(a: number, b: number, s: string) {
    const p = document.createElement('p'), ws = s.split(' '); let n = 0; this.words = [];
    ws.forEach((w, i) => { const e = document.createElement('span'); e.textContent = w; this.words.push({ el: e, t: a + (b - a) * n / s.length - .06 }); n += w.length + 1; if (i) p.append(' '); p.append(e); });
    this.box.append(p); void p.offsetWidth; p.classList.add('syns'); this.now = p;
  }
  private drop() { const p = this.now; this.now = undefined; this.words = []; this.key = ''; if (p) { p.classList.remove('syns'); p.classList.add('ut'); setTimeout(() => p.remove(), 500); } }
}
