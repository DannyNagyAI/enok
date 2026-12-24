import * as THREE from 'three';
import type { Land } from './data';
import { STAND, type Pose } from './eagle';

const G = 9.81, damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export type Thermal = { x: number; z: number; r: number; top: number; /** bara synligt, lyfter inte */ still?: boolean };
export type Spot = { x: number; z: number; r: number };

/** Energiflykt: höjd blir fart, fart blir höjd. Snäll nog för en sjuåring, tung nog att kännas. */
export class Flight {
  pos = new THREE.Vector3(); yaw = 0; pitch = 0; bank = 0; speed = 25; lift = 0; agl = 100; flapping = 0; load = 0;
  thermals: Thermal[] = [];
  private bankV = 0; private pitchV = 0; private flapPhase = 0; private amp = 0; private fold = 0; private lookY = 0; private lookP = 0; private tail = 0;
  private flapT = 0; private rest = 0; private turnS = 0; private loadV = 0; private jolt = 0;
  mode: 'luft' | 'landar' | 'mark' | 'lyft' = 'luft'; idle = 0; walk = 0;
  /** Örnens landningsplats hemma: dit hittar den själv när man flyger nära. */
  home: THREE.Vector3 | null = null; homeYaw = 0; beenHome = false; atHome = false; block: Spot | null = null;
  onLand: () => void = () => {}; onLift: () => void = () => {}; onStep: () => void = () => {};
  /** Dit bär vinden: ett långt mål som luften hjälper till med, om man flyger ditåt. */ guide: THREE.Vector3 | null = null;
  /** Bytet man är på väg mot. Örnen siktar själv de sista metrarna. */ prey: THREE.Vector3 | null = null; preyPull = 1; private chase = 0;
  /** Flocken man smyger mot: dit sjunker örnen lågt över marken, utan att landa. */ stalk: THREE.Vector3 | null = null;
  /** Under jakten landar man inte av misstag. */ noLand = false; carry = false; /** medvindens styrka */ tailwind = 9;
  mouth = 0; gaze: THREE.Vector3 | null = null;
  private T = 1; private tt = 0; private p0 = new THREE.Vector3(); private v0 = new THREE.Vector3(); private p1 = new THREE.Vector3(); private y0 = 0; private y1 = 0; private pit0 = 0;
  /** Tid i närheten av ett mål man inte har landat vid än. */ private round = 0;
  private push = 0; private clear = 1; private cool = 0; private low = 0; private edge = 0; private step = 0; private wing = 0; private legs = 0; private stand = 0; private crouch = 0; private gy = 0; private gp = 0; private gt = 0; private tiltP = 0; private tiltR = 0;
  /** Så många vingslag tar örnen nu, även om den inte behöver dem. */ tag = 0;
  onFlap: (a: number) => void = () => {};
  dir = new THREE.Vector3(); quat = new THREE.Quaternion();
  pose: Pose = { flap: 0, amp: 0, fold: 0, turn: 0, lookYaw: 0, lookPitch: 0, tail: 0, load: 0, time: 0, stand: 0, wing: 0, legs: 0, step: 0, walk: 0, crouch: 0, mouth: 0 };
  private e = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private land: Land, private wind: THREE.Vector2) {}

  uplift(x: number, y: number, z: number, h: number) {
    const L = this.land, e = 90, agl = y - h;
    const gx = (L.height(x + e, z) - L.height(x - e, z)) / (2 * e), gz = (L.height(x, z + e) - L.height(x, z - e)) / (2 * e);
    let w = clamp((this.wind.x * gx + this.wind.y * gz) * 2.1, -.8, 6.5) * Math.exp(-Math.max(agl - 30, 0) / 230);
    for (const t of this.thermals) if (!t.still) {
      const d = Math.hypot(x - t.x, z - t.z) / t.r;
      if (d < 1.6) w += 8 * Math.exp(-d * d * 1.6) * ss(t.top + 60, t.top - 220, y);
    }
    return w;
  }

  /** Går det att landa här? Inte i vatten och inte i branter. */
  private flat(x: number, z: number) {
    const L = this.land, h = L.ground(x, z); if (L.isWater(x, z) || Math.max(Math.abs(x), Math.abs(z)) > 7600) return false;
    for (const [a, b] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (Math.abs(L.ground(x + a, z + b) - h) > 1.1) return false;
    return true;
  }
  private begin(x: number, z: number, yaw: number) {
    this.mode = 'landar'; this.tt = 0; this.p0.copy(this.pos); this.v0.copy(this.dir).multiplyScalar(this.speed); this.p1.set(x, this.land.ground(x, z) + STAND, z);
    this.T = clamp(2.1 * this.p0.distanceTo(this.p1) / Math.max(this.speed, 14), 1.7, 7); this.y0 = this.yaw; this.y1 = this.y0 + Math.atan2(Math.sin(yaw - this.y0), Math.cos(yaw - this.y0)); this.pit0 = this.pitch;
  }
  private seek(dt: number, iy: number) {
    this.cool -= dt; if (this.cool > 0 || this.noLand) { this.low = 0; return; } const P = this.pos, H = this.home;
    if (H) {
      const dx = H.x - P.x, dz = H.z - P.z, d = Math.hypot(dx, dz), dy = P.y - H.y, to = Math.atan2(-dx, -dz), off = Math.abs(Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw)));
      const n = this.beenHome ? 0 : this.round, wide = this.beenHome ? 0 : 1; // ett nytt mål fångar in från nästan alla håll och höjder
      if (d < 135 + wide * 25 && d > 22 && dy > -22 - wide * 8 && dy < 85 + wide * 60 && off < .95 + n * .25 && (wide || iy < -.12)) { this.atHome = true; this.begin(H.x, H.z, this.homeYaw); return; }
    }
    this.low = iy < -.28 && this.agl < 22 ? this.low + dt : 0;
    // på väg mot ett obesökt bo: landa inte i sluttningen dit man ändå inte vill
    if (this.home && !this.beenHome) { const H = this.home, w = Math.atan2(-(H.x - P.x), -(H.z - P.z)) - this.yaw; if (Math.hypot(H.x - P.x, H.z - P.z) < 320 && Math.cos(w) > .75) return; }
    if (this.low > .22) { const f = Math.hypot(this.dir.x, this.dir.z) || 1; for (const k of [1, 1.35, .75]) { const d = clamp(this.speed * .95, 17, 42) * k, x = P.x + this.dir.x / f * d, z = P.z + this.dir.z / f * d; if (this.flat(x, z)) { this.atHome = false; this.begin(x, z, this.yaw); return; } } }
  }
  private landing(dt: number, iy: number) {
    const P = this.pos, t = this.tt = Math.min(1, this.tt + dt / this.T), T = this.T, a = t * t, b = a * t;
    if (iy > .45 && t < .5 && (this.beenHome || !this.atHome)) { this.mode = 'luft'; this.cool = 1.6; this.clear = .5; this.speed = Math.max(this.speed, 15); this.atHome = false; return; }
    const h00 = 2 * b - 3 * a + 1, h10 = b - 2 * a + t, h01 = 3 * a - 2 * b, h11 = b - a, X = P.x, Y = P.y, Z = P.z;
    const ex = -Math.sin(this.y1) * 2.2, ez = -Math.cos(this.y1) * 2.2;
    P.set(h00 * this.p0.x + h10 * T * this.v0.x + h01 * this.p1.x + h11 * T * ex, h00 * this.p0.y + h10 * T * this.v0.y * .6 + h01 * this.p1.y + h11 * T * -1.1, h00 * this.p0.z + h10 * T * this.v0.z + h01 * this.p1.z + h11 * T * ez);
    const low = this.land.ground(P.x, P.z) + mix(2.2, STAND, ss(.75, 1, t)); if (P.y < low) P.y = mix(P.y, low, ss(0, .15, t) * .999 + .001);
    this.dir.set(P.x - X, P.y - Y, P.z - Z).divideScalar(dt); this.speed = damp(this.speed, this.dir.length(), 12, dt); this.dir.normalize();
    // nosen följer banan; mot slutet reser örnen sig och bromsar med hela vingen
    const head = Math.atan2(-this.dir.x, -this.dir.z), mixY = ss(.55, .95, t), path = this.yaw + Math.atan2(Math.sin(head - this.yaw), Math.cos(head - this.yaw)) * (1 - Math.exp(-5 * dt)), was = this.yaw;
    this.yaw = path + Math.atan2(Math.sin(this.y1 - path), Math.cos(this.y1 - path)) * mixY * (1 - Math.exp(-9 * dt)); if (t >= 1) this.yaw = this.y1;
    const flare = ss(.45, .82, t) * (1 - ss(.90, 1, t)); this.pitch = mix(mix(this.pit0, Math.asin(clamp(this.dir.y, -1, 1)) * .8, ss(0, .3, t)), .85, flare) * (1 - ss(.93, 1, t));
    this.bank = damp(this.bank, clamp((was - this.yaw) / dt * 1.1, -.8, .8) * (1 - ss(.6, .9, t)), 5, dt); this.bankV = this.pitchV = 0;
    this.amp = damp(this.amp, ss(.42, .60, t) * 1.05, 6, dt); const f = this.flapPhase; this.flapPhase += dt * 6.283 * 2.7; if (this.amp > .4 && Math.floor((this.flapPhase - 1.57) / 6.2832) > Math.floor((f - 1.57) / 6.2832)) this.onFlap(this.amp * .8);
    this.fold = damp(this.fold, 0, 5, dt); this.legs = ss(.30, .62, t); this.stand = ss(.86, 1, t); this.lift = damp(this.lift, 0, 2, dt); this.load = damp(this.load, .3 + flare, 6, dt); this.agl = P.y - this.land.ground(P.x, P.z);
    this.gy = damp(this.gy, 0, 5, dt); this.gp = damp(this.gp, -.35 * (1 - flare), 5, dt); this.crouch = ss(.95, 1, t) * .8;
    if (t >= 1) { this.mode = 'mark'; this.idle = 0; this.edge = 0; this.speed = 0; this.pitch = this.bank = 0; if (this.atHome) this.beenHome = true; this.onLand(); }
  }
  /** Tryck till för att lyfta. */
  jump() { if (this.mode === 'mark' && this.stand > .5) { this.mode = 'lyft'; this.tt = 0; } }
  private onGround(dt: number, ix: number, iy: number, time: number) {
    const L = this.land, P = this.pos, lyft = this.mode === 'lyft';
    if (lyft) {
      this.tt += dt; this.crouch = damp(this.crouch, 1, 16, dt); this.wing = damp(this.wing, 0, 14, dt); this.walk = damp(this.walk, 0, 12, dt); this.amp = damp(this.amp, .9, 8, dt); this.flapPhase = 1.2;
      if (this.tt > .34) { this.mode = 'luft'; this.clear = 0; this.cool = 4; this.speed = 13; this.pitch = .42; this.pitchV = 0; this.flapT = 9; this.rest = 0; this.flapPhase = 1.6; this.lift = 2.2; this.atHome = false; this.low = 0; this.onLift(); return; }
    } else {
      const go = clamp(iy, 0, 1), want = go > .06 ? mix(.45, 1.9, go) : Math.abs(ix) > .2 ? .22 : 0; let v = want;
      this.yaw -= ix * mix(2.1, 1.5, go) * dt; const dx = -Math.sin(this.yaw), dz = -Math.cos(this.yaw), here = L.ground(P.x, P.z), next = L.ground(P.x + dx * .45, P.z + dz * .45), B = this.block;
      if (next < here - .9) { v = 0; this.edge = go > .3 ? this.edge + dt : 0; if (this.edge > .45) { this.jump(); this.edge = 0; } } else this.edge = 0;
      if (next > here + .75 || L.isWater(P.x + dx * .6, P.z + dz * .6)) v = 0;
      this.walk = damp(this.walk, v, 7, dt); P.x += dx * this.walk * dt; P.z += dz * this.walk * dt;
      if (B) { const bx = P.x - B.x, bz = P.z - B.z, d = Math.hypot(bx, bz); if (d < B.r && d > .01) { P.x = B.x + bx / d * B.r; P.z = B.z + bz / d * B.r; } }
      const s0 = this.step; this.step += this.walk * 11.4 * dt; if (Math.floor(s0 / Math.PI) !== Math.floor(this.step / Math.PI)) this.onStep();
      this.idle = go > .06 || Math.abs(ix) > .1 ? 0 : this.idle + dt; this.crouch = damp(this.crouch, 0, 7, dt); this.wing = damp(this.wing, 1, 4.2, dt); this.amp = damp(this.amp, 0, 8, dt); this.stand = damp(this.stand, 1, 9, dt); this.legs = 1;
    }
    const e = .4, sx = Math.sin(this.yaw), cz = Math.cos(this.yaw), h = L.ground(P.x, P.z); P.y = damp(P.y, h + STAND, 22, dt); this.agl = STAND; this.speed = this.walk; this.lift = damp(this.lift, 0, 3, dt); this.load = damp(this.load, 0, 5, dt); this.fold = damp(this.fold, 0, 5, dt);
    const near = (a: number, b: number) => clamp(L.ground(P.x + a, P.z + b) - h, -.25, .25) / e;
    this.tiltP = damp(this.tiltP, Math.atan((near(-sx * e, -cz * e) - near(sx * e, cz * e)) / 2) * .6, 8, dt); this.tiltR = damp(this.tiltR, Math.atan((near(cz * e, -sx * e) - near(-cz * e, sx * e)) / 2) * .6, 8, dt);
    // fåglar flyttar blicken i ryck och håller sedan huvudet stilla
    if (this.gaze) { const g = this.gaze, w = Math.atan2(-(g.x - P.x), -(g.z - P.z)) - this.yaw; this.gy = damp(this.gy, clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1.5, 1.5), 9, dt); this.gp = damp(this.gp, clamp(Math.atan2(g.y - P.y - .35, Math.hypot(g.x - P.x, g.z - P.z)), -.9, .6), 9, dt); this.lookY = this.gy; this.lookP = this.gp; }
    else {
      if ((this.gt -= dt) < 0) { const n = Math.sin(time * 91.7) * 43758.5; const q = n - Math.floor(n); this.gt = .7 + q * 2.1; this.gy = this.walk > .3 ? (q - .5) * .5 : (q - .5) * 2.1; this.gp = (Math.floor(q * 97) % 10) / 10 * .4 - .28; }
      this.lookY = damp(this.lookY, clamp(this.gy - ix * .4, -1.4, 1.4), 15, dt); this.lookP = damp(this.lookP, this.gp + Math.sin(this.step * 2) * .05 * Math.min(1, this.walk), 15, dt);
    }
    this.turnS = damp(this.turnS, 0, 5, dt); this.tail = damp(this.tail, 0, 5, dt); this.dir.set(-sx, 0, -cz);
  }
  private body(time: number) {
    const p = this.pose; p.flap = this.flapPhase; p.amp = this.amp; p.fold = this.fold; p.turn = this.turnS; p.lookYaw = this.mode === 'landar' ? this.gy : this.lookY; p.lookPitch = this.mode === 'landar' ? this.gp : this.lookP; p.tail = -this.tail; p.load = clamp(this.load, -.3, 1.3); p.time = time;
    p.stand = this.stand; p.wing = this.wing; p.legs = this.legs; p.step = this.step; p.walk = Math.min(1, this.walk * 1.4); p.crouch = this.crouch; p.mouth = this.mouth;
  }

  update(dt: number, ix: number, iy: number, time: number) {
    const L = this.land, P = this.pos;
    if (this.mode === 'luft') this.seek(dt, iy);
    if (this.mode === 'landar') this.landing(dt, iy); else if (this.mode !== 'luft') this.onGround(dt, ix, iy, time);
    if (this.mode !== 'luft') { this.body(time); this.e.set(this.pitch + this.tiltP * this.stand, this.yaw, -this.bank + this.tiltR * this.stand); this.quat.setFromEuler(this.e); return; }
    this.clear = Math.min(1, this.clear + dt / 2.2); this.stand = damp(this.stand, 0, 7, dt); const claw = this.prey && this.prey.distanceTo(P) < 22 ? 1 : this.carry ? .72 : 0; this.legs = damp(this.legs, claw, claw ? 5 : 3.2, dt); if (this.legs < .02) this.legs = 0; this.wing = damp(this.wing, 0, 12, dt); this.crouch = damp(this.crouch, 0, 14, dt); this.walk = 0; this.tiltP = damp(this.tiltP, 0, 5, dt); this.tiltR = damp(this.tiltR, 0, 5, dt);
    // världens kant: vinden vänder dig mjukt hemåt
    const edge = Math.max(Math.abs(P.x), Math.abs(P.z)), out = ss(6700, 7700, edge);
    if (out > 0) {
      const want = Math.atan2(P.x, P.z), d = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      ix = ix * (1 - out) + clamp(-d * 1.4, -1, 1) * out;
    }
    if (this.prey) {
      const q = this.prey, dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz), o = Math.atan2(-dx, -dz) - this.yaw, off = Math.atan2(Math.sin(o), Math.cos(o));
      this.chase += dt; const T = this.chase, k = Math.min(1, ss(190, 60, d) * mix(ss(1.6, .9, Math.abs(off)), 1, ss(1.5, 4, T)) * mix(.5, 1, ss(0, 3, T)) * this.preyPull); if (k > 0) { ix = mix(ix, clamp(-off * 2.6, -1, 1), k); const e = Math.atan2(q.y + .5 - P.y, d); iy = mix(iy, clamp((e + .05) / (e > 0 ? .62 : .84), -1, .8), k); }
    } else this.chase = 0;
    // nära ett nytt mål hittar örnen själv fram, mer och mer ju längre man har kretsat där
    let calmDown = 0; const S = this.stalk, H = S ?? (this.beenHome || this.noLand ? null : this.home), over = S ? 13 : 28;
    if (H && !this.prey) {
      const dx = H.x - P.x, dz = H.z - P.z, d = Math.hypot(dx, dz), far = this.guide ? 2 : 1; this.round = clamp(this.round + (d < 460 * far ? dt : -dt), 0, 12);
      const k = ss(620 * far, 380 * far, d) * ss(1, 6, this.round), o = Math.atan2(-dx, -dz) - this.yaw, off = Math.atan2(Math.sin(o), Math.cos(o)), e = Math.atan2(H.y + over - P.y, Math.max(d - 60, 40)); calmDown = k;
      ix = mix(ix, clamp(-off * 1.8, -1, 1), k); iy = mix(iy, clamp((e + .05) / (e > 0 ? .62 : .84), -.8, .8), k);
    } else if (!this.prey) this.round = 0;
    // luta: kroppen rullar före svängen
    const bankT = clamp(ix, -1, 1) * 1.08, w = 4.1;
    this.bankV += ((bankT - this.bank) * w * w - this.bankV * 2 * w * .86) * dt; this.bank += this.bankV * dt;

    const h = L.ground(P.x, P.z); this.agl = P.y - h;
    let up = this.uplift(P.x, P.y, P.z, h), push = 0;
    if (this.guide) { // luften längs berget bär den som flyger åt rätt håll
      const g = this.guide, gx = g.x - P.x, gz = g.z - P.z, d = Math.hypot(gx, gz), f = ss(.35, .85, -(gx * Math.sin(this.yaw) + gz * Math.cos(this.yaw)) / (d || 1)) * ss(60, 260, d);
      push = this.tailwind * f * ss(8, 40, this.agl); up = Math.max(up, clamp((g.y + 34 - P.y) / Math.max(d - 160, 60) * (this.speed + push), 0, 11) * f * ss(-.55, -.1, iy));
    }
    if (calmDown > 0 && H) up = mix(up, clamp((H.y + over - P.y) * .12, -4, 7), calmDown); // luften bär upp till toppen, men inte förbi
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
    for (const t of [.5, 1.1, 1.9, 3]) { const d = this.speed * ch * t; need = Math.max(need, Math.atan2(L.ground(P.x + dx * d, P.z + dz * d) + mix(.8, iy < -.25 ? 4 : 5.5, this.clear) - P.y, d)); }
    const save = need > pt; if (save) pt = Math.min(need, 1.1);
    const wp = save ? 5 : 2.7;
    this.pitchV += ((pt - this.pitch) * wp * wp - this.pitchV * 2 * wp * .92) * dt; this.pitch += this.pitchV * dt;

    // vingslag: några tag i följd, sedan glid, som en riktig örn
    const want = Math.max(ss(.12, .6, iy) * ss(26, 17, this.speed), ss(19, 14, this.speed), save ? ss(24, 15, this.speed) : 0) * (1 - ss(1.5, 5, this.lift) * .8);
    this.rest -= dt;
    if (this.flapT <= 0 && this.rest <= 0 && want > .25) this.flapT = 3 + Math.floor(want * 3);
    if (this.tag && this.flapT <= 0) { this.flapT = this.tag; this.tag = 0; }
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
    this.speed = clamp(this.speed - Math.max(0, this.speed - 21) * calmDown * .9 * dt, 11, 56);

    const rate = G * Math.tan(clamp(this.bank, -1.2, 1.2)) / Math.max(this.speed, 18) * 1.35;
    this.yaw -= rate * dt;
    this.dir.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    P.addScaledVector(this.dir, this.speed * dt); this.push = damp(this.push, push, .8, dt); P.x += this.dir.x * this.push * dt; P.z += this.dir.z * this.push * dt; P.y += (this.lift + this.jolt * 1.2) * dt;
    const floor = L.ground(P.x, P.z) + mix(STAND, 2.4, this.clear); if (P.y < floor) { P.y = damp(P.y, floor + .2, 14, dt); this.pitch = Math.max(this.pitch, .05); this.pitchV = Math.max(0, this.pitchV); }

    // kroppsspråk
    const g = Math.abs(this.bank) * .55 + Math.max(0, this.pitchV) * .55 + Math.max(0, this.lift) * .07 + this.jolt * .35;
    this.loadV += ((g - this.load) * 60 - this.loadV * 9) * dt; this.load += this.loadV * dt;
    this.fold = damp(this.fold, clamp(ss(-.22, -.75, this.pitch) * .85 + ss(36, 54, v) * .35, 0, 1), 2.6, dt);
    this.lookY = damp(this.lookY, clamp(-ix * .62 + (Math.abs(ix) < .1 ? Math.sin(time * .37) * Math.sin(time * .83) * .30 : 0), -.8, .8), 5, dt);
    this.lookP = damp(this.lookP, clamp((iy >= 0 ? iy * .25 : iy * .30) - this.pitch * .25 - .10 - this.fold * .12, -.6, .4), 4, dt);
    this.turnS = damp(this.turnS, ix, 4, dt); this.tail = damp(this.tail, ix * .42 + this.jolt * .3, 4, dt);
    if (this.gaze) { const g = this.gaze, w = Math.atan2(-(g.x - P.x), -(g.z - P.z)) - this.yaw; this.lookY = damp(this.lookY, clamp(Math.atan2(Math.sin(w), Math.cos(w)), -1.1, 1.1), 5, dt); }
    this.body(time);
    this.e.set(this.pitch + .03 + this.load * .05, this.yaw, -this.bank + this.jolt * .10); this.quat.setFromEuler(this.e);
  }
}
