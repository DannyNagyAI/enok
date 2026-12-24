/** En tumme var som helst på skärmen, eller tangentbord. */
export class Input {
  x = 0; y = 0; used = false; /** Före det första trycket styr man inte. */ open = false; onFirst: () => void = () => {};
  /** Ett kort tryck, eller mellanslag (då är platsen -1). */ onTap: (x?: number, y?: number) => void = () => {};
  /** Tummen eller en tangent är nere. */ get haller() { return this.id !== -1 && Math.hypot(this.tx, this.ty) > .1 || this.keys.size > (this.keys.has('Space') ? 1 : 0); }
  /** Fingret eller en tangent är nere, även utan att dra. */ get nere() { return this.id !== -1 || this.keys.size > 0; }
  private t0 = 0; private far = 0;
  private id = -1; private ox = 0; private oy = 0; private tx = 0; private ty = 0; private keys = new Set<string>();
  constructor(el: HTMLElement) {
    const first = () => { if (!this.used) { this.used = true; this.onFirst(); } };
    el.addEventListener('pointerdown', e => { if (this.id !== -1 || !this.open) return; this.id = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.tx = this.ty = 0; this.t0 = e.timeStamp; this.far = 0; try { el.setPointerCapture(e.pointerId); } catch { /* syntetiska tryck */ } first(); });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== this.id) return;
      const R = Math.min(110, Math.min(innerWidth, innerHeight) * .24);
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy); this.far = Math.max(this.far, d);
      if (d > R) { this.ox += dx * (1 - R / d); this.oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; } // navet följer med tummen
      const c = (v: number) => Math.sign(v) * Math.pow(Math.min(1, Math.max(0, Math.abs(v) / R - .05) / .95), 1.25);
      this.tx = c(dx); this.ty = -c(dy);
    });
    const end = (e: PointerEvent) => { if (e.pointerId === this.id) { this.id = -1; this.tx = this.ty = 0; if (e.type === 'pointerup' && this.far < 12 && e.timeStamp - this.t0 < 320) this.onTap(e.clientX, e.clientY); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
    const K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'];
    addEventListener('keydown', e => { if (K.includes(e.code)) { if (!this.open) return; e.preventDefault(); if (e.code === 'Space' && !e.repeat) this.onTap(-1, -1); this.keys.add(e.code); first(); } });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.id = -1; this.tx = this.ty = 0; });
  }
  /** Paus: släpp allt. */
  halt() { this.open = false; this.id = -1; this.tx = this.ty = 0; this.keys.clear(); }
  update(dt: number) {
    const k = (a: string, b: string) => (this.keys.has(a) || this.keys.has(b) ? 1 : 0);
    let x = this.tx + k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), y = this.ty + Math.max(k('ArrowUp', 'KeyW'), k('Space', 'Space')) - k('ArrowDown', 'KeyS');
    x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
    const f = 1 - Math.exp(-7 * dt); this.x += (x - this.x) * f; this.y += (y - this.y) * f;
  }
}
