import type * as THREE from 'three';
import type { Terrain } from './terrain';
import type { Flora } from './flora';

const STEPS = [ // [upplösning, terrängdetalj, gräs]
  [.62, 480, .15], [.75, 560, .25], [1, 620, .4], [1.25, 680, .6], [1.5, 760, .8], [1.8, 820, 1], [2, 900, 1]];

/** Mäter bildtiden och byter kvalitet i små steg. Snabbt ner, försiktigt upp. */
export class Quality {
  level: number; private t: number[] = []; private good = 0; private cap = STEPS.length - 1; private hold = 0;
  constructor(private r: THREE.WebGLRenderer, private ter: Terrain, private flo: Flora, private fixed: number) {
    const mobile = matchMedia('(pointer: coarse)').matches; this.level = mobile ? 4 : 5; this.apply();
  }
  private apply() {
    const [d, range, g] = STEPS[this.level]; this.ter.range = range; this.flo.density = g;
    this.r.setPixelRatio(this.fixed || Math.min(d, Math.max(1, devicePixelRatio) * Math.min(1, d))); this.resize();
  }
  resize() { this.r.setSize(innerWidth, innerHeight, false); }
  tick(dt: number) {
    this.hold -= dt; this.t.push(dt); if (this.t.length < 40) return;
    const s = this.t.sort((a, b) => a - b), med = s[20], p90 = s[36]; this.t = [];
    if (this.hold > 0) return;
    if (med > 1 / 52 || p90 > 1 / 34) {
      if (this.level > 0) { const jump = med > 1 / 33 ? 2 : 1; this.cap = Math.max(1, this.level - 1); this.level = Math.max(0, this.level - jump); this.apply(); this.hold = .8; } this.good = 0;
    } else if (med < 1 / 57 && ++this.good > 10 && this.level < this.cap) { this.level++; this.good = 0; this.apply(); this.hold = 1.5; }
  }
}
