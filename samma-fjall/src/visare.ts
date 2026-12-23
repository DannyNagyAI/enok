import * as THREE from 'three';

export type Mal = { slag: 'bo' | 'topp' | 'ripa'; p: THREE.Vector3; /** så nära behövs den inte längre */ nog: number };
/** Vägvisaren: en liten bild som svävar över målet, och som pekar från kanten när målet är utanför bilden. */
export class Visare {
  private el = document.getElementById('mal')!; private pil = this.el.querySelector<SVGElement>('.pil')!; private q = new THREE.Vector3(); private x = 0; private y = 0; private a = 0; private pa = false;
  gom() { if (this.pa) { this.pa = false; this.el.classList.remove('syns'); } }
  /** lyft: hur högt över målet bilden svävar, i meter. */
  update(dt: number, m: Mal | null, c: THREE.PerspectiveCamera, lyft = 14) {
    if (!m || c.position.distanceTo(m.p) < m.nog) { this.gom(); return; }
    const w = innerWidth, h = innerHeight, q = this.q.copy(m.p); q.y += lyft; q.applyMatrix4(c.matrixWorldInverse); const bak = q.z > -1;
    let sx: number, sy: number; if (bak) { sx = q.x >= 0 ? 9 : -9; sy = -.1; } else { q.applyMatrix4(c.projectionMatrix); sx = q.x; sy = q.y; }
    // håll den borta från pausknappen upptill och texten nertill
    const X = w / 2 + sx * w / 2, Y = h / 2 - sy * h / 2 - 34, l = 40, t = Math.min(96, h * .24), b = h - Math.min(190, h * .36), x = Math.min(w - l, Math.max(l, X)), y = Math.min(b, Math.max(t, Y));
    const ute = Math.abs(X - x) + Math.abs(Y - y) > 6, a = ute ? Math.atan2(Y - y, X - x) : Math.PI / 2, k = this.pa ? 1 - Math.exp(-9 * dt) : 1;
    this.x += (x - this.x) * k; this.y += (y - this.y) * k; this.a += Math.atan2(Math.sin(a - this.a), Math.cos(a - this.a)) * k;
    this.el.style.transform = `translate(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px)`; this.pil.style.transform = `rotate(${this.a.toFixed(3)}rad)`;
    if (this.el.dataset.slag !== m.slag) this.el.dataset.slag = m.slag; this.el.classList.toggle('ute', ute); if (!this.pa) { this.pa = true; this.el.classList.add('syns'); }
  }
}
