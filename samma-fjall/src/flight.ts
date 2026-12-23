import * as THREE from 'three';
import type { Land } from './data';
import type { Pose } from './eagle';

const G = 9.81, damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export type Thermal = { x: number; z: number; r: number; top: number };

/** Energiflykt: höjd blir fart, fart blir höjd. Snäll nog för en sjuåring, tung nog att kännas. */
export class Flight {
  pos = new THREE.Vector3(); yaw = 0; pitch = 0; bank = 0; speed = 25; lift = 0; agl = 100; flapping = 0; load = 0;
  thermals: Thermal[] = [];
  private bankV = 0; private pitchV = 0; private flapPhase = 0; private amp = 0; private fold = 0; private lookY = 0; private lookP = 0; private tail = 0;
  private flapT = 0; private rest = 0; private turnS = 0; private loadV = 0; private jolt = 0;
  onFlap: (a: number) => void = () => {};
  dir = new THREE.Vector3(); quat = new THREE.Quaternion();
  pose: Pose = { flap: 0, amp: 0, fold: 0, turn: 0, lookYaw: 0, lookPitch: 0, tail: 0, load: 0, time: 0 };
  private e = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private land: Land, private wind: THREE.Vector2) {}

  uplift(x: number, y: number, z: number, h: number) {
    const L = this.land, e = 90, agl = y - h;
    const gx = (L.height(x + e, z) - L.height(x - e, z)) / (2 * e), gz = (L.height(x, z + e) - L.height(x, z - e)) / (2 * e);
    let w = clamp((this.wind.x * gx + this.wind.y * gz) * 2.1, -.8, 6.5) * Math.exp(-Math.max(agl - 30, 0) / 230);
    for (const t of this.thermals) {
      const d = Math.hypot(x - t.x, z - t.z) / t.r;
      if (d < 1.6) w += 8 * Math.exp(-d * d * 1.6) * ss(t.top + 60, t.top - 220, y);
    }
    return w;
  }

  update(dt: number, ix: number, iy: number, time: number) {
    const L = this.land, P = this.pos;
    // världens kant: vinden vänder dig mjukt hemåt
    const edge = Math.max(Math.abs(P.x), Math.abs(P.z)), out = ss(6700, 7700, edge);
    if (out > 0) {
      const want = Math.atan2(P.x, P.z), d = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      ix = ix * (1 - out) + clamp(-d * 1.4, -1, 1) * out;
    }
    // luta: kroppen rullar före svängen
    const bankT = clamp(ix, -1, 1) * 1.08, w = 4.1;
    this.bankV += ((bankT - this.bank) * w * w - this.bankV * 2 * w * .86) * dt; this.bank += this.bankV * dt;

    const h = L.height(P.x, P.z); this.agl = P.y - h;
    const up = this.uplift(P.x, P.y, P.z, h);
    const jolt = Math.sin(time * 2.3) * Math.sin(time * 3.7 + 1) * .5; this.jolt = damp(this.jolt, jolt * clamp(Math.abs(up) * .12 + .12, 0, .6), 4, dt);
    this.lift = damp(this.lift, up, 1.3, dt);

    // stigning och dykning
    let pt = iy >= 0 ? iy * .62 : iy * .84;
    pt -= .045 + Math.abs(this.bank) * .05;
    pt -= ss(17, 11.5, this.speed) * Math.max(0, pt + .18);          // för långsamt: nosen sjunker av sig själv
    const ceil = ss(2350, 2750, P.y); pt = pt * (1 - ceil) - .12 * ceil;
    // marken: titta framåt och lyft i tid
    const ch = Math.cos(this.pitch), dx = -Math.sin(this.yaw), dz = -Math.cos(this.yaw);
    let need = -9;
    for (const t of [.5, 1.1, 1.9, 3]) { const d = this.speed * ch * t; need = Math.max(need, Math.atan2(L.height(P.x + dx * d, P.z + dz * d) + 5.5 - P.y, d)); }
    const save = need > pt; if (save) pt = Math.min(need, 1.1);
    const wp = save ? 5 : 2.7;
    this.pitchV += ((pt - this.pitch) * wp * wp - this.pitchV * 2 * wp * .92) * dt; this.pitch += this.pitchV * dt;

    // vingslag: några tag i följd, sedan glid, som en riktig örn
    const want = Math.max(ss(.12, .6, iy) * ss(26, 17, this.speed), ss(19, 14, this.speed), save ? ss(24, 15, this.speed) : 0) * (1 - ss(1.5, 5, this.lift) * .8);
    this.rest -= dt;
    if (this.flapT <= 0 && this.rest <= 0 && want > .25) this.flapT = 3 + Math.floor(want * 3);
    const active = this.flapT > 0;
    this.amp = damp(this.amp, active ? .85 + .25 * want : 0, active ? 5 : 2.6, dt); this.flapping = this.amp;
    if (active || this.amp > .03) {
      const was = this.flapPhase; this.flapPhase += dt * Math.PI * 2 * (active ? 2.15 : 1.5);
      if (Math.floor((this.flapPhase - 1.57) / 6.2832) > Math.floor((was - 1.57) / 6.2832)) { if (active) { this.flapT--; this.onFlap(this.amp); if (this.flapT <= 0) this.rest = .9 + (1 - want) * 1.8; } }
    } else this.flapPhase = 0;
    const thrust = this.amp * 7.5 * (.4 + .6 * Math.max(0, -Math.cos(this.flapPhase)) * 1.6);

    // energi
    const sweep = this.fold, v = this.speed, cruise = 25;
    const drag = .42 * (v / cruise) ** 2 * (1 - .45 * sweep) + ss(cruise, 60, v) * 3.2 * (1 - sweep * .75) + Math.abs(this.bank) * .35;
    this.speed += (-G * Math.sin(this.pitch) * .86 - drag + thrust + ss(24, 15, v) * 1.2) * dt;
    this.speed = clamp(this.speed, 11, 56);

    const rate = G * Math.tan(clamp(this.bank, -1.2, 1.2)) / Math.max(this.speed, 18) * 1.35;
    this.yaw -= rate * dt;
    this.dir.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    P.addScaledVector(this.dir, this.speed * dt); P.y += (this.lift + this.jolt * 1.2) * dt;
    const floor = L.height(P.x, P.z) + 2.4; if (P.y < floor) { P.y = damp(P.y, floor + .2, 14, dt); this.pitch = Math.max(this.pitch, .05); this.pitchV = Math.max(0, this.pitchV); }

    // kroppsspråk
    const g = Math.abs(this.bank) * .55 + Math.max(0, this.pitchV) * .55 + Math.max(0, this.lift) * .07 + this.jolt * .35;
    this.loadV += ((g - this.load) * 60 - this.loadV * 9) * dt; this.load += this.loadV * dt;
    this.fold = damp(this.fold, clamp(ss(-.22, -.75, this.pitch) * .85 + ss(36, 54, v) * .35, 0, 1), 2.6, dt);
    this.lookY = damp(this.lookY, clamp(-ix * .62 + (Math.abs(ix) < .1 ? Math.sin(time * .37) * Math.sin(time * .83) * .30 : 0), -.8, .8), 5, dt);
    this.lookP = damp(this.lookP, clamp((iy >= 0 ? iy * .25 : iy * .30) - this.pitch * .25 - .10 - this.fold * .12, -.6, .4), 4, dt);
    this.turnS = damp(this.turnS, ix, 4, dt); this.tail = damp(this.tail, ix * .42 + this.jolt * .3, 4, dt);
    const p = this.pose; p.flap = this.flapPhase; p.amp = this.amp; p.fold = this.fold; p.turn = this.turnS; p.lookYaw = this.lookY; p.lookPitch = this.lookP; p.tail = -this.tail; p.load = clamp(this.load, -.3, 1.3); p.time = time;
    this.e.set(this.pitch + .03 + this.load * .05, this.yaw, -this.bank + this.jolt * .10); this.quat.setFromEuler(this.e);
  }
}
