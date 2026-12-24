import * as THREE from 'three';
import { brus } from './sound';
import type { Pose } from './eagle';
import { ludd, pals, lemming, lit, shadow } from './props';
import { Voice, type Line } from './voice';
import { Fox, form } from './rav';
import { jamn } from './jamn';
import { Den } from './lya';
import { Hem } from './hem';
import { Prints, Puff, Trail, Under, Vagor } from './sno';
import { DEN_AT, SNOW_AT } from './glsl';
import type { Spel, Varld } from './varld';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(-(b.x - a.x), -(b.z - a.z)), away = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Det räven gör just nu. */
type Act = 'lya' | 'till' | 'lyssna' | 'smyg' | 'redo' | 'hopp' | 'dyk' | 'upp' | 'hem' | 'skugga' | 'mat' | 'fri' | 'inne';
type Cub = { f: Fox; sh: ReturnType<typeof shadow>; to: THREE.Vector3; wait: number; v: number; pip: number; seed: number };

/** Rävens berättelse. */
export async function rav(v: Varld): Promise<Spel> {
  const { r, land, shared, scene, camera, terrain, flora, eagle, sound, input, calm, quality, text, sun, test } = v, canvas = r.domElement, grupp = new THREE.Group();
  const den = await v.en('lya', async () => { const d = new Den(shared, land); await jamn(form()); await jamn(d.bygg()); return d; }), hem = await v.en('lyrum', async () => { const h = new Hem(shared, den); await jamn(h.bygg()); return h; }); await jamn(brus());
  const prints = new Prints(shared, land), under = new Under(shared, land), puff = new Puff(shared), trail = new Trail(shared), vagor = new Vagor(shared, land);
  const fox = new Fox(shared, land), foot = shadow(shared, land, .46), red = new Fox(shared, land, 'rod', 9), redS = shadow(shared, land);
  const catchM = new THREE.Mesh(await jamn(lemming()), lit(shared, { fur: 14 })), catchS = shadow(shared, land, .5); catchM.add(pals(ludd(shared))); catchM.frustumCulled = false; catchM.matrixAutoUpdate = false; catchM.visible = catchS.mesh.visible = false;
  grupp.visible = false; scene.add(grupp); grupp.add(den.group, prints.mesh, under.mesh, vagor.mesh, puff.mesh, trail.mesh, fox.group, foot.mesh, red.group, redS.mesh, catchM, catchS.mesh); const outdoors: THREE.Object3D[] = [...v.ute, den.group, prints.mesh];
  red.group.visible = redS.mesh.visible = false;
  const Z = den.front, P = fox.pos; let ute = land.extra; grupp.add(hem.group); hem.group.visible = false;

  // snön: de närmaste platserna runt lyan där det är snö åt alla håll
  const spots: THREE.Vector3[] = []; for (let d = 55; d < 230 && spots.length < 4; d += 6) for (let k = 0; k < 40 && spots.length < 4; k++) {
    const w = Math.atan2(sun.z, sun.x) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 20, x = DEN_AT[0] + Math.cos(w) * d, z = DEN_AT[1] + Math.sin(w) * d; let ok = !spots.some(s => Math.hypot(s.x - x, s.z - z) < 14);
    for (let a = 0; a < 12 && ok; a++) for (const R of [5, 10, 14]) if (land.snowAt(x + Math.cos(a * .524) * R, z + Math.sin(a * .524) * R) < .72) ok = false; if (ok) spots.push(new THREE.Vector3(x, land.ground(x, z), z));
  }
  if (!spots.length) spots.push(new THREE.Vector3(SNOW_AT[0], 0, SNOW_AT[1]));
  let spot = spots[0]; const clear = () => (flora.uPath.value as THREE.Vector4).set(DEN_AT[0], DEN_AT[1], spot.x, spot.z);
  const next = () => { rounds++; scared = misses = 0; spot = spots[rounds % spots.length]; clear(); };
  const onSnow = (x: number, z: number) => land.snowAt(x, z) > .5;

  // --- familjen
  const out = den.out, slot = (a: number, d: number, o = new THREE.Vector3()) => { const w = Math.atan2(out.y, out.x) + a; return o.set(Z.x + Math.cos(w) * d, 0, Z.z + Math.sin(w) * d); };
  slot(.55, .25, P); fox.yaw = toward(P, { x: P.x + out.x * 5 - out.y * 1.5, z: P.z + out.y * 5 + out.x * 1.5 });
  const cubs: Cub[] = [0, 1, 2].map(i => { const f = new Fox(shared, land, 'valp', 8), sh = shadow(shared, land, .5); slot(-1.1 - i * .7, .5 + i * .35, f.pos); f.yaw = i * 2; f.size = [.52, .49, .46][i]; f.floor = den.floor; grupp.add(f.group, sh.mesh); return { f, sh, to: f.pos.clone(), wait: i * .8, v: 0, pip: 2 + i * 1.3, seed: i * 7.3 }; });

  // --- berättelsen
  const sr = $('rost'), voice = new Voice(() => sound.voiceOut(), t => { sr.textContent = t; }, k => k.startsWith('r_')); let queue: Line[] = [], gap = 0;
  let act: Act = 'lya', tA = 0, time = 40, yv = 0, vel = 0, idle = 9, still = 0, noise = 0, scared = 0, misses = 0, carrying = false, met = false, rounds = 0, hit = false, slow = 1 , told = false, early = false, inne = false, resa: { ut: boolean; bytt: boolean; blinkar?: boolean } | null = null, armed = false, visits = 0, slept = false, hopp = false;
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), meal = new THREE.Vector3(), aim = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(); let mealOn = 0, chew = 0;
  const go = (a: Act) => { act = a; tA = 0; document.body.classList.toggle('lyfthjalp', a === 'redo'); };
  const say = (l: Line) => { voice.play(l); };
  const goal = (): THREE.Vector3 | null => act === 'inne' ? (rounds === 0 || slept ? (rounds === 0 || idle < .5 ? hem.exit : null) : hem.nest) : act === 'fri' && !visits ? den.mouth : act === 'till' || act === 'fri' ? spot : act === 'hem' ? Z : null;
  const start = () => { go('inne'); if (!told) { told = true; say('r_ut'); } };
  /** Lämmeln dyker upp framför räven, där det finns snö. */
  const hide = (d: number) => { for (let i = 0; i < 24; i++) { const a = cYaw + (i % 2 ? 1 : -1) * (.12 + i * .13), x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (land.snowAt(x, z) > .72 && land.snowAt(x - Math.sin(a) * 3, z - Math.cos(a) * 3) > .6) { tmp.set(x, 0, z); return tmp; } } return tmp.copy(spot); };
  /* Rävens öron. Lämmeln syns inte: man vrider sig dit där det krafsar mest, precis som räven gör. */
  let gomd = false, letar = false, ratt = 0, traff = 0, utan = 0, vridit = 0, knuff = 0;
  const lyssna = () => { go('lyssna'); gomd = letar = false; ratt = traff = utan = knuff = 0; under.on = under.rings = 0; still = 0; };
  /** Ett gömställe åt sidan, så att man måste vrida sig. */
  const gom = (d: number) => { const s = (rounds + misses) % 2 ? 1 : -1; for (let i = 0; i < 20; i++) { const a = yv + s * (1.55 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .14), x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (land.snowAt(x, z) > .72 && land.snowAt(P.x - Math.sin(a) * d * .5, P.z - Math.cos(a) * d * .5) > .5) return tmp.set(x, 0, z); } return hide(d); };
  const leap = (to: THREE.Vector3, good: boolean) => { // hoppet slutar så att nosen hamnar på lämmeln
    p0.copy(P); const a = away(P, to) > .3 ? toward(P, to) : fox.yaw; aim.set(-Math.sin(a), 0, -Math.cos(a)); yv = a; p1.set(to.x - aim.x * .20, 0, to.z - aim.z * .20); hit = good; go('hopp'); sound.flap(.45);
  };
  const tap = (x = -1) => {
    if (act === 'lyssna') { if (letar && x >= 0) knuff = (.5 - x / innerWidth) * 1.8; return; } // ett tryck åt sidan duger också
    if (act === 'redo') leap(under.pos, true);
    else if (act === 'smyg') { const d = away(P, under.pos); if (d < 3.6 + misses * 1.1) leap(under.pos, true); else { early = true; const a = toward(P, under.pos), l = Math.min(d - 1.4, 2.6); leap(tmp2.set(P.x - Math.sin(a) * l, 0, P.z - Math.cos(a) * l), false); } }
    else if (!inne && (act === 'till' || act === 'fri')) { early = false; leap(tmp2.set(P.x - Math.sin(fox.yaw) * 1.9, 0, P.z - Math.cos(fox.yaw) * 1.9), false); }
  };
  let back: Act | null = null; const onTap = (x?: number) => { const a = act; back = null; tap(x); if (act === 'hopp' && (a === 'till' || a === 'fri')) back = a; };

  // --- örnen drar förbi mellan räven och solen
  const EP: Pose = { flap: 0, amp: .04, fold: .06, turn: .12, lookYaw: 0, lookPitch: -.3, tail: 0, load: 1, time: 0, stand: 0, wing: 0, legs: 0, step: 0, walk: 0, crouch: 0, mouth: 0 }, eAt = new THREE.Vector3(), eDir = new THREE.Vector2(); let eT = 9;
  const eagleFly = (dt: number) => {
    eT += dt; const on = eT < 8.5, B = terrain.uni.uBird.value as THREE.Vector4; eagle.mesh.visible = on; if (!on) { B.w = 0; return; }
    const k = (eT - 2.6) * 10; if (eT < 2) eAt.copy(P); const X = eAt.x + eDir.x * k, Y = eAt.z + eDir.y * k, H = 6.5; B.set(X, Y, 1.75, .92); (terrain.uni.uBirdDir.value as THREE.Vector2).copy(eDir);
    eagle.mesh.position.set(X + sun.x / sun.y * H, land.ground(X, Y) + H, Y + sun.z / sun.y * H); const w = Math.atan2(-eDir.x, -eDir.y); eagle.mesh.rotation.set(0, w, Math.sin(eT * .8) * .12, 'YXZ'); eagle.mesh.scale.setScalar(1.25); EP.time = time; EP.flap = time * 4; EP.amp = eT > 3.4 && eT < 4.6 ? .35 : .04; eagle.pose(EP, 1);
  };

  /** Sista biten hem går räven själv, runt kullen till ingången. */
  const via = (g: { x: number; z: number }) => { // runt kullen, inte över den
    const dx = P.x - DEN_AT[0], dz = P.z - DEN_AT[1], l = Math.hypot(dx, dz), a = Math.atan2(dz, dx), w = turn(Math.atan2(g.z - DEN_AT[1], g.x - DEN_AT[0]) - a); if (inne || l > 9 || Math.abs(w) < .75) return g;
    const b = a + Math.sign(w) * .55; return tmp2.set(DEN_AT[0] + Math.cos(b) * 5.7, 0, DEN_AT[1] + Math.sin(b) * 5.7);
  };
  const nära = () => act === 'hem' && away(P, Z) < 11;
  const control = (dt: number) => {
    const locked = resa !== null || act === 'inne' && rounds > 0 && (slept || tA > 30) /* till slut blir räven sömnig och lägger sig själv */ || act === 'lya' || act === 'mat' && tA < 7.6 || act === 'hem' && nära() || act === 'hopp' || act === 'dyk' || act === 'upp' || !input.used && !input.open; let ix = locked ? 0 : input.x, iy = locked ? 0 : input.y, mag = Math.min(1, Math.hypot(ix, iy)); if (mag < .07) mag = 0;
    idle = mag ? 0 : idle + dt; still = mag < .16 && vel < .5 ? still + dt : 0; if (act === 'hopp' || act === 'dyk' || act === 'upp') return;
    let want = mag ? cYaw - Math.atan2(ix, iy) : yv, speed = mag ? (mag < .42 ? mix(.45, 1.5, mag / .42) : mix(1.5, carrying ? 6.2 : 7, (mag - .42) / .58)) : 0; const g = goal(), prey = act === 'smyg' || act === 'redo';
    // hjälp: räven drar åt rätt håll, mer ju längre tid det har gått
    if (g && mag) { const w = turn(toward(P, g === den.mouth ? g : via(g)) - want), late = ss(5, 20, tA); if (Math.abs(w) < 2 + late) want += w * mix(.42, .97, late) * ss(2, 9, away(P, g)); }
    if (inne) { speed = Math.min(speed, 1.5); if (act === 'inne' && rounds > 0 && !resa && idle > 1.2 && !vila() && (away(P, hem.nest) < 1 || idle > 7)) { want = toward(P, hem.nest); speed = Math.min(.8, .15 + away(P, hem.nest) * 1.5); mag = .5; } if (mag && rounds === 0) want += turn(toward(P, g ?? P) - want) * ss(1.5, 5, tA); }
    if (vila()) want = toward(P, camera.position) - .75;
    if (nära()) { want = toward(P, via(Z)); speed = Math.min(3.2, .7 + away(P, Z) * .5); mag = 1; }
    if (prey) { const d = away(P, under.pos), w = toward(P, under.pos); speed = Math.min(speed, d > 6 ? 1.7 : 1.05); if (tA > 9 && !mag) speed = .55; if (mag || tA > 9) want = yv + turn(w - yv) * 1; if (d < 2.5) speed = 0; if (act === 'redo') { speed = 0; want = w; } }
    if (act === 'lyssna' || act === 'skugga' && tA > (mag ? 1.1 : 0)) { speed = 0; if (act === 'lyssna') { // står kvar och vrider sig
      const fel = turn(toward(P, under.pos) - yv); let w = 0; vridit += Math.abs(input.x) > .25 ? dt : 0; if (letar) { w = tA > 22 ? 0 : -input.x * 1.9 * (1 - mix(.5, 1, ss(7, 15, tA)) * Math.exp(-((fel / .45) ** 2))); /* fastnar lättare ju längre man har letat */ utan = Math.abs(input.x) > .12 || knuff ? 0 : utan + dt; if (knuff) { const k = Math.sign(knuff) * Math.min(Math.abs(knuff), 1.6 * dt); knuff -= k; w += k / dt; }
        if (Math.abs(fel) < .6) w += fel * 2.4; else if (utan > 7 || tA > 22) w = Math.sign(fel) * .7; } want = yv + w / 5; mag = 1; } }
    if (act === 'mat' && !mag) speed = 0; if (act === 'mat' && tA < 1) speed = 0;
    if (resa) { // går själv genom gången
      const klar = resa.bytt, T = resa.ut ? (inne ? (hem.at(P.x, P.z)[0] < .8 && Math.abs(hem.at(P.x, P.z)[1]) > .12 ? hem.put(tmp2, .95, 0) : hem.exit) : tmp2.set(Z.x + out.x * .4, 0, Z.z + out.y * .4)) : inne ? hem.put(tmp2, .2, .1) : den.mouth; want = toward(P, T); speed = 1.15; mag = 1;
      if (inne && resa.ut && !resa.bytt && hem.at(P.x, P.z)[0] > 1.75) blink(true, () => { shift(false); }); if (!inne && !resa.ut && !resa.bytt && away(P, den.mouth) < .55) blink(false, () => { shift(true); });
      if (!klar && resa.blinkar) speed = .25; if (klar && away(P, T) < .3) { const ut = resa.ut; resa = null; armed = false; if (ut) { go(rounds ? 'fri' : 'till'); } else { go('inne'); visits++; if (visits === 1) say('r_inne'); } }
    }
    else if (inne) { const [l, k] = hem.at(P.x, P.z), f = -Math.sin(want) * out.x - Math.cos(want) * out.y; if (act === 'inne' && (mag > .1 && l > .62 && Math.abs(k) < .5 && f > .3 || rounds === 0 && !voice.line && idle > 9)) resa = { ut: true, bytt: false }; }
    else { const d = away(P, den.mouth); if (d > 3.2) armed = true; if (armed && (act === 'till' || act === 'fri' || act === 'mat' && tA > 9 && !queue.length && !voice.line) && (d < .95 && mag > .1 && Math.abs(turn(toward(P, den.mouth) - want)) < .7 || act === 'fri' && !visits && idle > 10 && tA > 10)) { if (act === 'mat') next(); resa = { ut: false, bytt: false }; } }
    // inte för långt bort
    const far = away(P, { x: (DEN_AT[0] + SNOW_AT[0]) / 2, z: (DEN_AT[1] + SNOW_AT[1]) / 2 }); if (!inne && far > 235 && mag) want += turn(toward(P, SNOW_MID) - want) * ss(235, 270, far);
    const dy = turn(want - yv); yv += Math.max(-5, Math.min(5, dy * (vel < .6 ? 5 : 6))) * dt * (vila() || mag || prey || act === 'mat' ? 1 : 0); const tight = 1 - .55 * ss(.7, 2.2, Math.abs(dy)); vel = damp(vel, speed * tight, speed > vel ? 2.6 : 5.5, dt); if (vel < .02) vel = 0;
    P.x -= Math.sin(yv) * vel * dt; P.z -= Math.cos(yv) * vel * dt; if (inne) hem.keep(P, .24); fox.yaw = yv; fox.v = vel;
    if (!inne) for (const c of cubs) { const d = away(P, c.f.pos), m = .34; if (d < m && d > .001 && act !== 'mat') { P.x += (P.x - c.f.pos.x) / d * (m - d) * .5; P.z += (P.z - c.f.pos.z) / d * (m - d) * .5; } }
    fox.crouch = act === 'redo' ? 1 : act === 'smyg' ? .75 : act === 'skugga' && still > .1 ? .6 : 0; fox.lay = act === 'skugga' && still > .25 && tA < 5.4 ? 1 : 0;
  };
  const SNOW_MID = { x: (DEN_AT[0] + SNOW_AT[0]) / 2, z: (DEN_AT[1] + SNOW_AT[1]) / 2 };

  let scratch = 0, shake = 0, redT = -1; const redAt = new THREE.Vector3();
  const story = (dt: number) => {
    voice.update(dt); text.update(dt, voice.line, voice.t); sound.duck(!!voice.line); const L = voice.line; tA += dt; fox.mouth = voice.mouth * (carrying ? .3 : 1); fox.look = null; fox.hear = null; fox.wag = 0; fox.sit = 0; fox.nod = 0; fox.wiggle = 0; fox.luta = 0; fox.lay = act === 'skugga' ? fox.lay : 0; fox.blund = 0;
    const hush = act === 'lyssna' || act === 'smyg' || act === 'redo' ? 1 : act === 'skugga' ? .8 : inne ? .85 : 0; sound.hush = damp(sound.hush, hush, 3, dt);
    if (!L && queue.length && (gap -= dt) <= 0) { say(queue.shift()!); gap = .7; }
    if (act === 'lya') {
      if (input.open && !told) { if (tA < 90) { if (!greeted) { greeted = true; tA = 0; say('r_hej'); } else if (!L && tA > 2) start(); } }
      const c = cubs[1].f; /* snett förbi kameran, så att nosen syns */ fox.look = L === 'r_hej' ? voice.t > 4.7 ? c.head(tmp) : tmp.set(P.x - Math.sin(fox.yaw + .10) * 2, P.y + .42, P.z - Math.cos(fox.yaw + .10) * 2) : camera.position; fox.sit = 1; fox.wag = L ? .3 : 0;
    } else if (act === 'inne') {
      const g = goal(); if (g && idle > 2 && !vila()) fox.look = tmp.copy(g).setY(P.y + .25);
      if (vila()) { fox.lay = 1; fox.wag = .05; if (!slept && !L && idle > 1.4) { slept = true; say('r_sov'); } fox.look = L ? cubs[0].f.head(tmp) : null; if (!L && slept && idle > 6) fox.blund = 1; }
    } else if (act === 'till' || act === 'fri') {
      const g = goal(); if (g && idle > 2.5) fox.look = tmp.copy(g).setY(P.y + .5); if (idle > 9 && act === 'till') fox.sit = 1;
      if (act === 'till' && away(P, spot) < 7 && onSnow(P.x, P.z)) { lyssna(); if (rounds === 0) say('r_lyssna'); }
      if (act === 'fri' && away(P, Z) > 14) { go('till'); }
    } else if (act === 'lyssna') {
      if (!gomd && tA > .3) { gomd = true; const h = gom(misses ? 4.8 : 6.8); under.place(h.x, h.z); }
      letar = gomd && tA > (rounds + misses ? .9 : 3.1); const fel = gomd ? turn(toward(P, under.pos) - yv) : 3; ratt = Math.exp(-((fel / .75) ** 2));
      if (letar) { fox.hear = under.pos; const a = yv - input.x * .8; fox.look = tmp.set(P.x - Math.sin(a) * 4, P.y + .15, P.z - Math.cos(a) * 4); fox.luta = Math.sin(time * 1.7) * .30 * (.35 + .65 * ratt); traff = Math.abs(fel) < .17 && !L ? traff + dt : Math.max(0, traff - dt * 2); } fox.nod = .08;
      if (traff > .75) { letar = false; under.on = 1; under.rings = 1; go('smyg'); if (rounds === 0 && !misses) say('r_smyg'); }
    } else if (act === 'smyg' || act === 'redo') {
      fox.hear = under.pos; fox.look = tmp.copy(under.pos).setY(under.pos.y + .05); const d = away(P, under.pos);
      if (act === 'smyg') {
        const loud = Math.min(1, Math.hypot(input.x, input.y)); noise = loud > .88 && d > 3.4 ? noise + dt : Math.max(0, noise - dt); if (noise > 1.3 && scared < 1 && rounds + misses === 0) { scared++; noise = 0; const h = hide(d + 2.2); under.flee(h.x, h.z); sound.krafs(0, .3); }
        if (d < 2.7 && under.dart <= 0) { go('redo'); say('r_hopp'); }
      } else { fox.wiggle = ss(.3, .9, tA); if (tA > 4.2) leap(under.pos, true); }
    } else if (act === 'hopp') {
      const T = .74, s = Math.min(1, tA / T), dist = p0.distanceTo(p1), top = .42 + Math.min(1, dist / 3) * .62; slow = calm.matches ? 1 : 1 - .55 * ss(.25, .5, s) * ss(.92, .7, s);
      P.x = mix(p0.x, p1.x, s); P.z = mix(p0.z, p1.z, s); fox.yaw = yv; fox.v = 0; const snow = onSnow(p1.x, p1.z), nose = snow && back === null; fox.air = ss(0, .12, s) * (nose ? 1 : ss(1, .84, s)); fox.lift = 4 * top * s * (1 - s) - (nose ? .13 * ss(.8, 1, s) : 0); fox.pitch = nose ? mix(.75 * ss(0, .12, s), -1.12, ss(.22, .95, s)) : .55 * Math.cos(s * Math.PI) * ss(0, .1, s) * ss(1, .9, s); fox.crouch = 0;
      if (s >= 1) { slow = 1; vel = 0; if (nose) { go('dyk'); fox.lift = -.13; sound.poff(); puff.burst(P.x - Math.sin(yv) * .26, P.y + .03, P.z - Math.cos(yv) * .26, 1); fox.snow = 1; under.on = 0; under.rings = 0; } else { fox.air = 0; fox.lift = fox.pitch = 0; sound.thud(); if (snow) puff.burst(P.x, P.y + .02, P.z, .4); go(back ?? 'till'); } }
    } else if (act === 'dyk') { // nosen under snön, svansen och bakbenen i vädret
      fox.kick = ss(0, .15, tA) * ss(1.5, 1.2, tA); fox.pitch = -1.12 + Math.sin(tA * 13) * .05 * fox.kick; if (tA > .5 && tA - dt <= .5) puff.burst(P.x - Math.sin(yv) * .26, P.y + .03, P.z - Math.cos(yv) * .26, .45); if (tA > 1.5) { go('upp'); if (hit) carrying = true; }
    } else if (act === 'upp') {
      const s = ss(0, .55, tA); fox.pitch = -1.12 * (1 - s); fox.lift = -.13 * (1 - s) + Math.sin(s * Math.PI) * .07; fox.air = 1 - s; fox.kick = 0; if (tA > .5 && tA - dt <= .5) { shake = 1; puff.burst(P.x, P.y + .3, P.z, .35); sound.tass(true, 1); }
      if (tA > .55) fox.look = camera.position;
      if (tA > 1.2) { fox.air = fox.lift = fox.pitch = 0; idle = 0; if (hit) { go('hem'); cYaw = toward(P, Z); say('r_fick'); } else { misses++; lyssna(); say('r_miss'); void early; } }
    } else if (act === 'hem') {
      if (L === 'r_fick' && voice.t < 2.5 && idle > .1) fox.look = camera.position; const d = away(P, Z), D = away(spot, Z);
      if (!met && d < D * .62 && d > 30) { met = true; eT = 0; eAt.copy(P); const w = toward(P, Z) + 1.75; eDir.set(-Math.sin(w), -Math.cos(w)); go('skugga'); say('r_skugga'); }
      if (d < .45 || tA > 40 && d < 4) { go('mat'); carrying = true; queue = []; meal.copy(P); meal.x -= Math.sin(yv) * .42; meal.z -= Math.cos(yv) * .42; }
    } else if (act === 'skugga') { fox.look = eagle.mesh.visible ? tmp.copy(eagle.mesh.position) : null; fox.hear = fox.look; if (tA > 6 && !L) { go('hem'); say('r_puh'); } }
    else if (act === 'mat') {
      fox.wag = tA < 8 ? .5 : .1; if (tA < 1.5) { fox.nod = ss(0, .7, tA) * ss(1.5, 1.1, tA); fox.look = tmp.copy(meal); if (tA > .8 && carrying) { carrying = false; mealOn = 1; meal.y = land.ground(meal.x, meal.z); if (rounds === 0) say('r_mat'); else gap = 2; } }
      else { fox.sit = 1; if (rounds === 0 && tA > 3 && tA - dt <= 3) { queue = ['r_is', 'r_rod', 'r_forr', 'r_slut']; gap = 1.1; } fox.look = L && L !== 'r_mat' ? tmp.set(P.x - Math.sin(fox.yaw - .20) * 2, camera.position.y, P.z - Math.cos(fox.yaw - .20) * 2) : cubs[0].f.head(tmp); if (L === 'r_is' && voice.t > 2) fox.look = tmp.copy(spot).setY(spot.y + 2); if (L === 'r_rod' && redT > 0) fox.look = tmp.copy(red.pos).setY(red.pos.y + .3); if (L === 'r_forr' && voice.t > 3 && voice.t < 7) fox.look = cubs[1].f.head(tmp); if (idle < .1) { fox.sit = 0; fox.look = null; } }
      if (!L && !queue.length && tA > (rounds ? 6 : 12)) { next(); go('fri'); }
    }
    // ljudet under snön
    if ((under.rings || act === 'lyssna' && gomd) && (scratch -= dt) < 0) { const k = act === 'lyssna' ? ratt : 1; scratch = mix(1.1, .55, k) + Math.random() * mix(.5, .5, k); const w = turn(toward(P, under.pos) - cYaw); vagor.puls = 1; sound.krafs(-Math.sin(w), (L ? .10 : .30) * mix(.45, 1, k), k); }
    vagor.on = act === 'lyssna' && gomd && tA > (rounds + misses ? .5 : 2.9) ? 1 : 0; vagor.ratt = ratt; vagor.update(dt, P, under.pos, calm.matches);
    document.body.classList.toggle('vridhjalp', letar && act === 'lyssna' && vridit < .5 && !L && !input.haller);
    under.update(dt * (slow < 1 ? slow : 1), act === 'redo' || act === 'hopp'); shake = Math.max(0, shake - dt * 1.5); fox.shake = calm.matches ? 0 : ss(0, .5, shake); if (fox.snow > 0) fox.snow = Math.max(0, fox.snow - dt * (shake > 0 ? .9 : .05));
    // rödräven visar sig på avstånd
    if (L === 'r_rod' && redT < 0) { redT = 0; const w = Math.atan2(out.y, out.x) + 1.05; redAt.set(Z.x + Math.cos(w) * 21, 0, Z.z + Math.sin(w) * 21); red.pos.copy(redAt); red.yaw = w * -1 + Math.PI / 2 + 1.2; }
    if (redT >= 0) { redT += dt; const on = redT < 13; red.group.visible = redS.mesh.visible = on; if (on) { red.v = redT < 1.6 ? 1.1 : redT < 6.4 ? 0 : 2.4; if (redT > 6.4) red.yaw = damp(red.yaw, red.yaw + turn(toward(red.pos, { x: redAt.x + out.x * 60 - out.y * 60, z: redAt.z + out.y * 60 + out.x * 60 }) - red.yaw), 2.5, dt); red.look = redT > 1.4 && redT < 6.4 ? P : null; red.pos.x -= Math.sin(red.yaw) * red.v * dt; red.pos.z -= Math.cos(red.yaw) * red.v * dt; red.update(dt); redS.set(red.pos.x, red.pos.z, .13, 2.2); } }
  };
  let greeted = false;
  // --- in och ut ur lyan: en kort blinkning medan ögonen vänjer sig
  const vila = () => inne && act === 'inne' && rounds > 0 && !resa && away(P, hem.nest) < .16 && idle > .8;
  const ridå = document.createElement('div'); ridå.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .32s'; canvas.after(ridå);
  const blink = (ljus: boolean, g: () => void) => { if (!resa || resa.blinkar) return; resa.blinkar = true; const f = () => { g(); if (resa) resa.bytt = true; }; if (test) return f(); ridå.style.background = ljus ? '#f6cf9c' : '#120a07'; ridå.style.opacity = '1'; setTimeout(() => { f(); ridå.style.transitionDuration = '.8s'; ridå.style.opacity = '0'; setTimeout(() => { ridå.style.transitionDuration = '.32s'; }, 820); }, 330); };
  const shift = (v: boolean) => {
    inne = v; land.extra = v ? (x, z) => hem.floor(x, z) : ute; hem.group.visible = v; for (const o of outdoors) o.visible = !v; trail.mesh.visible = false; fox.inne = v ? 1 : 0; if (!v) fox.lit = 1; r.setClearColor(v ? 0x0d0705 : 0xc99a82);
    cubs.forEach((c, i) => { c.f.floor = v ? null : den.floor; c.f.inne = v ? 1 : 0; c.wait = i; c.v = 0; if (v) hem.put(c.f.pos, [-.25, .02, -.5][i], [.42, -.02, -.25][i]); else { slot(-1.0 - i * .45, .6 + i * .3, c.f.pos); c.f.lit = 1; } c.to.copy(c.f.pos); });
    if (resa) { if (v) { hem.put(P, 2.2, 0); yv = Math.atan2(out.x, out.y); } else { P.set(den.mouth.x + out.x * .1, 0, den.mouth.z + out.y * .1); yv = Math.atan2(-out.x, -out.y); fox.lit = 1; } fox.yaw = yv; }
    base.copy(P); cYaw = yv; hopp = true;
  };

  /** Valparna hemma: leker på golvet, eller kryper tätt intill när räven vilar. */
  const inside = (dt: number) => {
    const rest = vila(); fox.lit = hem.sun(P.x, P.z);
    cubs.forEach((c, i) => {
      const f = c.f; f.group.visible = c.sh.mesh.visible = true; let speed = 0; f.look = null; f.nod = f.crouch = f.sit = f.lay = f.mouth = 0; f.wag = .2; c.wait -= dt;
      if (rest) { const w = yv + [1.5, -1.5, 2.6][i], d = [.22, .22, .20][i]; c.to.set(P.x - Math.sin(w) * d, 0, P.z - Math.cos(w) * d); }
      else if (act === 'lya') { c.to.copy(f.pos); f.sit = i === 1 ? 1 : 0; f.lay = i === 2 ? 1 : 0; f.look = voice.line ? fox.head(tmp2) : camera.position; f.wag = .7; }
      else if (resa || i < 2 && c.wait < 0) { const a = Math.sin(time * 1.9 + c.seed) * 3; hem.put(c.to, .05 + Math.cos(a) * .55, .05 + Math.sin(a) * .7); c.wait = i ? 2.2 : 2.6; if (i === 1 && Math.sin(time * .6) > 0) c.to.copy(cubs[0].f.pos); }
      const l = away(f.pos, c.to); if (l > .13) speed = rest ? .8 : i === 2 ? .5 : 1.15; else if (rest) { f.lay = 1; f.blund = tA > 3 ? 1 : 0; } else if (i === 2) f.lay = 1; else if (act !== 'lya') { f.look = Math.sin(time * .7 + c.seed) > 0 ? fox.head(tmp2) : cubs[1 - i].f.head(tmp2); f.sit = Math.sin(time * .5 + c.seed) > .3 ? 1 : 0; f.crouch = f.sit ? 0 : .6; f.wag = .9; }
      if (!rest) f.blund = 0; if (speed) f.yaw += Math.max(-7, Math.min(7, turn(toward(f.pos, c.to) - f.yaw) * 7)) * dt; else if (rest) /* längs kanten, så att svansen ligger kvar i bädden */ f.yaw += turn(toward(f.pos, P) + (i === 1 ? -1.5 : 1.5) - f.yaw) * Math.min(1, 2 * dt);
      c.v = damp(c.v, speed, 6, dt); if (c.v < .03) c.v = 0; f.v = c.v; f.pos.x -= Math.sin(f.yaw) * c.v * dt; f.pos.z -= Math.cos(f.yaw) * c.v * dt;
      for (const o of [fox, ...cubs.map(k => k.f)]) if (o !== f) { const m = o === fox ? .21 : .15, d = away(o.pos, f.pos); if (d < m && d > .001) { f.pos.x += (f.pos.x - o.pos.x) / d * (m - d) * .4; f.pos.z += (f.pos.z - o.pos.z) / d * (m - d) * .4; } }
      hem.keep(f.pos, .13); f.lit = hem.sun(f.pos.x, f.pos.z); f.update(dt); c.sh.set(f.pos.x, f.pos.z, .06, .3); if ((c.pip -= dt) < 0) { c.pip = rest ? 9 : 2 + Math.random() * 4; sound.pip(voice.line ? .3 : rest ? .4 : .9); }
    });
    catchM.visible = catchS.mesh.visible = false;
  };
  const family = (dt: number) => {
    if (inne) return inside(dt);
    const near = away(camera.position, Z) < 90, eat = act === 'mat' && mealOn > 0 && tA < 7.4, dm = away(P, Z);
    cubs.forEach((c, i) => {
      const f = c.f; f.group.visible = c.sh.mesh.visible = near; if (!near) return; let speed = 0; f.look = null; f.nod = 0; f.sit = 0; f.wag = .15; f.lay = 0; f.crouch = 0; c.wait -= dt;
      if (eat) { const a = yv + Math.PI + [.9, 0, -.9][i] * 1.15 + Math.PI, d = .30; c.to.set(meal.x - Math.sin(a) * d, 0, meal.z - Math.cos(a) * d); const l = away(f.pos, c.to); if (l > .07) speed = Math.min(1.9, .4 + l * 1.6); else { f.yaw += turn(toward(f.pos, meal) - f.yaw) * (1 - Math.exp(-8 * dt)); f.nod = .75 + .18 * Math.sin(time * 9 + i * 2); f.look = tmp2.copy(meal); f.mouth = .3 + .3 * Math.sin(time * 14 + i); f.wag = .9; } }
      else if (act === 'hem' && dm < 13 || act === 'mat' && tA < 1.2) { const a = i * 2.1 + .8, w = yv + a; c.to.set(P.x - Math.sin(w) * .62, 0, P.z - Math.cos(w) * .62); const l = away(f.pos, c.to); if (l > .16) speed = Math.min(2.6, .5 + l * 1.4); f.look = fox.head(tmp2); f.wag = 1; }
      else if (act === 'mat' && i === 2 && tA > 9 && tA < 40) { c.to.set(P.x - Math.sin(yv + 1.25) * .36, 0, P.z - Math.cos(yv + 1.25) * .36); const l = away(f.pos, c.to); if (l > .08) speed = Math.min(1.4, .3 + l); else { f.sit = 1; f.look = fox.head(tmp2); } } // den minsta sitter hos mamma
      else {
        const pal = cubs[(i + 1) % 2], chase = i < 2 && Math.sin(time * .35 + 1) > -.2;
        if (chase && i === 0) { if (c.wait < 0 || away(f.pos, c.to) < .3) { const a = Math.sin(time * 1.9 + 3) * 1.5; slot(a, 1.1 + .8 * Math.abs(Math.sin(time * 2.7)), c.to); c.wait = 1.6; } speed = 1.9; }
        else if (chase) { c.to.copy(pal.f.pos); speed = away(f.pos, c.to) > .55 ? 2.0 : .7; f.look = pal.f.head(tmp2); f.crouch = Math.sin(time * 2.1) > .5 ? .8 : 0; f.wag = 1; }
        else { if (c.wait < 0) { slot(Math.sin(time * 3.1 + c.seed) * 1.7, .5 + 1.4 * Math.abs(Math.sin(time * 1.3 + c.seed)), c.to); c.wait = 3.5 + 2.5 * Math.abs(Math.sin(time + c.seed)); } if (away(f.pos, c.to) > .15 && c.wait > 1) speed = .75; else { f.sit = i === 2 || Math.sin(time * .4 + c.seed) > 0 ? 1 : 0; f.look = dm < 6 ? fox.head(tmp2) : null; } }
      }
      const w = toward(f.pos, c.to), dy = turn(w - f.yaw); if (speed) f.yaw += Math.max(-7, Math.min(7, dy * 7)) * dt; c.v = damp(c.v, speed * (1 - .6 * ss(.8, 2.4, Math.abs(dy))), 6, dt); if (c.v < .03) c.v = 0; f.v = c.v;
      const px = f.pos.x, pz = f.pos.z; f.pos.x -= Math.sin(f.yaw) * c.v * dt; f.pos.z -= Math.cos(f.yaw) * c.v * dt;
      for (const o of [fox, ...cubs.map(k => k.f)]) if (o !== f) { const m = o === fox ? .30 : .17, d = away(o.pos, f.pos); if (d < m && d > .001) { f.pos.x += (f.pos.x - o.pos.x) / d * (m - d) * .4; f.pos.z += (f.pos.z - o.pos.z) / d * (m - d) * .4; } }
      if (land.ground(f.pos.x, f.pos.z) - land.ground(px, pz) > .06) { f.pos.x = px; f.pos.z = pz; c.wait = -1; } // kryper inte upp på kullen
      f.update(dt); c.sh.set(f.pos.x, f.pos.z, .06, .85);
      if ((c.pip -= dt) < 0) { c.pip = act === 'hem' || eat ? .5 + Math.random() * 1.1 : 3 + Math.random() * 5; const d = away(P, f.pos); if (d < 16 && !(voice.line && !eat)) sound.pip((1 - d / 18) * (voice.line ? .35 : 1)); }
      if (!eat) f.mouth = 0;
    });
    // maten: bärs i munnen, läggs ner framför valparna
    chew = damp(chew, mealOn && tA > 6.6 ? 1 : 0, 3, dt); if (mealOn && (act !== 'mat' || chew > .97)) { mealOn = 0; chew = 0; }
    catchM.visible = carrying && act !== 'dyk' || mealOn > 0; catchS.mesh.visible = mealOn > 0;
    if (carrying) { catchM.matrix.copy(fox.carry).multiply(M1.makeRotationFromEuler(E1.set(0, Math.PI / 2, .25 + Math.sin(time * 7) * .06 * Math.min(1, vel)))).multiply(M2.makeTranslation(0, -.046, -.004)); catchM.matrixWorldNeedsUpdate = true; }
    else if (mealOn) { const k = 1.05 * (1 - chew * .98); catchM.matrix.makeRotationFromEuler(E1.set(0, yv + 1.3, 1.25)).scale(tmp2.set(k, k, k)); catchM.matrix.setPosition(meal.x, meal.y + .030, meal.z); catchM.matrixWorldNeedsUpdate = true; catchS.set(meal.x, meal.z, .04, .22); }
  };
  const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), E1 = new THREE.Euler();
  fox.onStep = (x, z, yaw) => { const s = !inne && onSnow(x, z); if (s) prints.add(x, z, yaw); sound.tass(s, Math.min(1, vel / 6)); }; for (const c of cubs) c.f.onStep = (x, z, yaw) => { if (!inne && onSnow(x, z)) prints.add(x, z, yaw, .6); };

  // --- kameran: lågt, tätt bakom, i rävens höjd
  let cYaw = fox.yaw, cd = 2.4, ch = .7, fov = 50, key0 = '', ground = 0, orbit = 0; const cp = new THREE.Vector3(), lk = new THREE.Vector3(), sp = new THREE.Vector3(), sl = new THREE.Vector3(), base = new THREE.Vector3(); let sf = 40, wS = 0;
  const room = (tall: boolean): string => {
    const L = voice.line, gang = resa || hem.at(P.x, P.z)[0] > .85;
    if (act === 'lya' && L === 'r_hej' && voice.t < 2.65) { const a = fox.yaw - .5, w = tall ? 1.25 : .9; sp.set(P.x - Math.sin(a) * .72 * w, P.y + .33, P.z - Math.cos(a) * .72 * w); hem.keep(sp, .1); sp.y = P.y + .33; sl.copy(fox.head(tmp2)); sl.y -= tall ? .02 : .05; sf = 48; return 'hej'; }
    if (gang) { hem.put(sp, -.72, .10); sp.y += .40; hem.put(sl, 1.4, 0); sl.y = hem.y - .22; sf = tall ? 62 : 50; return 'gang'; }
    const rest = vila(); hem.put(sp, rest ? .10 : tall ? .50 : .42, rest ? (tall ? .95 : .62) : tall ? 1.20 : 1.12); sp.y = hem.y - .66 + (rest ? .44 : tall ? .54 : .50); sl.copy(hem.nest).lerp(P, act === 'lya' ? .35 : rest ? .5 : .75); sl.y = hem.y - .66 + (rest ? .10 : !input.open ? (tall ? .30 : .40) : .16); sf = rest ? 44 : tall ? 64 : 56; return 'rum';
  };
  const shot = (tall: boolean): string => {
    if (inne) return room(tall);
    const w = tall ? 1.55 : 1, L = voice.line, a0 = Math.atan2(out.y, out.x), pt = (o: THREE.Vector3, c: THREE.Vector3, a: number, d: number, h: number) => { o.set(c.x + Math.cos(a) * d, 0, c.z + Math.sin(a) * d); o.y = land.ground(c.x, c.z) + h; };
    if (act === 'lya') { if (L === 'r_hej' && voice.t > .2 && voice.t < 2.6) { const a = fox.yaw - .55; sp.set(P.x - Math.sin(a) * .95 * w, P.y + .36, P.z - Math.cos(a) * .95 * w); sl.set(P.x - Math.sin(fox.yaw) * .10, P.y + (tall ? .28 : .27), P.z - Math.cos(fox.yaw) * .10); sf = 42; return 'hej'; }
      pt(sp, Z, a0 + .10 + orbit, 2.75 * w, .62); sl.copy(Z); sl.x -= out.x * .9; sl.z -= out.y * .9; sl.y = land.ground(Z.x, Z.z) + (tall ? .42 : .34); sf = 46; return 'lya'; }
    if (act === 'lyssna' && rounds + misses === 0 && tA > .5 && tA < 3) { const a = yv - .75; sp.set(P.x - Math.sin(a) * 1.15 * w, P.y + .40, P.z - Math.cos(a) * 1.15 * w); sl.set(P.x - Math.sin(yv) * .12, P.y + (tall ? .33 : .30), P.z - Math.cos(yv) * .12); sf = 40; return 'lyssna'; }
    if (act === 'skugga' && tA > .5) { const f = 1 / Math.hypot(sun.x, sun.z), x = sun.x * f, z = sun.z * f, up = tall ? 1.35 : .95; sp.set(P.x - x * 1.7 * w - z * .45, P.y + .34, P.z - z * 1.7 * w + x * .45); sl.set(P.x + x * 6, P.y + up, P.z + z * 6); sf = tall ? 50 : 42; return 'orn'; }
    if (act === 'dyk' || act === 'upp') { const a = yv + 1.35; sp.set(P.x - Math.sin(a) * 1.5 * w, P.y + .34, P.z - Math.cos(a) * 1.5 * w); sl.set(P.x - Math.sin(yv) * .1, P.y + (tall ? .22 : .25), P.z - Math.cos(yv) * .1); sf = 44; return 'dyk'; }
    if (act !== 'mat' || idle < .15) return '';
    if (tA < 7.6 || L === 'r_mat') { const a = yv + .95; sp.set(meal.x - Math.sin(a) * 1.35 * w, P.y + .42, meal.z - Math.cos(a) * 1.35 * w); sl.set(mix(meal.x, P.x, .25), P.y + .16, mix(meal.z, P.z, .25)); sf = 44; return 'mat'; }
    if (L === 'r_rod' && voice.t > .4 && voice.t < 6.5) { const x = red.pos.x - P.x, z = red.pos.z - P.z, l = Math.hypot(x, z), fx = x / l, fz = z / l; sp.set(P.x + fx * l * .45, 0, P.z + fz * l * .45); sp.y = Math.max(land.ground(sp.x, sp.z), red.pos.y - .2) + .75; sl.copy(red.pos).setY(red.pos.y + (tall ? .1 : .2)); sf = tall ? 30 : 24; return 'rod'; }
    if (L === 'r_is' && voice.t > 2.1) { const x = spot.x - P.x, z = spot.z - P.z, l = Math.hypot(x, z), fx = x / l, fz = z / l; sp.set(P.x - fx * 1.5 * w - fz * .5, P.y + .62, P.z - fz * 1.5 * w + fx * .5); sl.set(P.x + fx * 12, P.y + (tall ? .6 : 1.1), P.z + fz * 12); sf = 50; return 'vy'; }
    if (L === 'r_forr') { pt(sp, P, a0 + .35 + Math.sin(tA * .05) * .3, (2.0 + voice.t * .12) * w, .55 + voice.t * .04); sl.copy(P); sl.y += tall ? .32 : .25; sf = 46; return 'alla'; }
    /* snett framifrån, som på kortet: då syns den spetsiga nosen */ const a = fox.yaw - .98; sp.set(P.x - Math.sin(a) * .98 * w, P.y + .40, P.z - Math.cos(a) * .98 * w); sl.set(P.x - Math.sin(fox.yaw) * .08, P.y + .29, P.z - Math.cos(fox.yaw) * .08); sf = 40; return 'ansikte';
  };
  const cam = (dt: number, snap0 = false) => { const snap = snap0 || hopp; hopp = false;
    const tall = camera.aspect < 1, soft = calm.matches, hunt = act === 'smyg' || act === 'redo' || act === 'lyssna', air = act === 'hopp', K = snap ? 1e6 : 1; orbit = soft ? 0 : Math.sin(time * .12) * .22;
    const back = Math.abs(turn(fox.yaw - cYaw)), G = vel < .4 && !resa ? goal() : null, letas = act === 'lyssna', aimY = hunt && under.on ? toward(P, under.pos) : G ? toward(P, G) : fox.yaw, cr = (letas ? 4 : hunt ? 1.6 : vel > .2 ? mix(.7, 1.9, Math.min(1, vel / 4)) * (back > 2.2 ? .35 : 1) : G && tA > 1.2 ? 1 : .25) * K; if (!air) cYaw += turn(aimY - cYaw) * (1 - Math.exp(-cr * dt));
    cd = damp(cd, (letas ? 2.5 : hunt ? 1.75 : 2.15 + Math.min(1, vel / 7) * .65) * (tall ? 1.08 : 1), 2 * K, dt); ch = damp(ch, letas ? 1.15 : hunt ? .62 : .72 + Math.min(1, vel / 7) * .12, 2 * K, dt); ground = damp(ground, land.ground(P.x, P.z) + fox.lift * .35, 9 * K, dt);
    cp.set(P.x + Math.sin(cYaw) * cd, 0, P.z + Math.cos(cYaw) * cd); cp.y = Math.max(ground + ch, land.ground(cp.x, cp.z) + .30); const ah = hunt ? 2.4 : 1.6; lk.set(P.x - Math.sin(cYaw) * ah, ground + (tall ? .22 : .30), P.z - Math.cos(cYaw) * ah); if (hunt && under.on) { tmp.copy(under.pos); lk.lerp(tmp, .35); }
    let F = (tall ? 58 : 50) + (soft ? 0 : Math.min(1, Math.max(0, vel - 2) / 5) * 8) - (hunt ? 5 : 0); lk.y -= voice.line && !tall ? .16 : 0;
    const key = shot(tall); wS = key ? 1 : 0; if (wS) { cp.copy(sp); lk.copy(sl); F = sf * (tall ? 1.12 : 1); cp.y = Math.max(cp.y, land.ground(cp.x, cp.z) + .22); }
    if (key !== key0 || snap) { const jump = snap || soft || key === 'dyk' || camera.position.distanceTo(cp) > 7; if (jump) { eye.copy(cp); at.copy(lk); fov = F; } key0 = key; ease = jump ? 1 : .0; }
    ease = Math.min(1, ease + dt * .9); const k = snap ? 1 : 1 - Math.exp(-(key === 'dyk' ? 9 : key ? mix(2.2, 5, ease) : mix(2.4, 16, ease * ease)) * dt); eye.add(tmp.copy(P).sub(base).multiplyScalar(key ? 0 : 1)); at.add(tmp.multiplyScalar(key ? 0 : 1)); base.copy(P); eye.lerp(cp, k); at.lerp(lk, k); fov = damp(fov, F, 3 * K, dt);
    const f = land.ground(eye.x, eye.z) + .2; if (eye.y < f) eye.y = f; camera.position.copy(eye); camera.lookAt(at); if (!soft && !key) camera.rotateZ(Math.max(-.04, Math.min(.04, turn(fox.yaw - cYaw) * -.03 * Math.min(1, vel / 5)))); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (inne) cYaw = Math.atan2(-(at.x - eye.x), -(at.z - eye.z));
  };
  const eye = new THREE.Vector3(), at = new THREE.Vector3(); let ease = 1;

  let level = -1, slutT = 0;

  const step = (dt: number, real = dt) => { time += dt; slutT = slept && !voice.line && inne && !resa ? slutT + real : 0; input.update(dt); control(dt); story(act === 'hopp' ? dt : real); fox.update(dt); family(dt); eagleFly(dt); };
  const draw = (dt: number, snap = false) => {
    v.ram(dt); cam(dt, snap); v.efter?.(dt); shared.uTime.value = time; (shared.uCam.value as THREE.Vector3).copy(camera.position); const px = 2 * Math.tan(camera.fov / 114.6) / (innerHeight * r.getPixelRatio()), pr = innerHeight * r.getPixelRatio() / (2 * Math.tan(camera.fov / 114.6));
    if (level !== quality.level) { level = quality.level; fox.detail([6, 7, 9, 11, 13, 15, 16][level]); for (const c of cubs) c.f.detail([4, 4, 5, 6, 8, 9, 10][level]); den.detail(level / 6); }
    fox.fit(camera.position.distanceTo(P), px); for (const c of cubs) { const d = camera.position.distanceTo(c.f.pos); c.f.fit(d, px); c.f.detail(d > 12 ? 3 : [4, 4, 5, 6, 8, 9, 10][level]); } if (red.group.visible) red.fit(camera.position.distanceTo(red.pos), px);
    foot.set(P.x, P.z, inne ? .10 : .15, inne ? .5 : 1.6); foot.mesh.visible = act !== 'hopp' || fox.lift < .3; puff.update(dt * slow, pr); const g = goal(); trail.update(dt, P, g && !resa && (inne ? away(P, g) > .7 : away(P, g) > (act === 'fri' && !visits ? .8 : 5) && !shot(false)) ? g : null, pr, inne ? hem.floor(P.x, P.z) : 0);
    if (inne) hem.update(pr); else { terrain.update(camera); flora.update(camera.position.y - land.height(camera.position.x, camera.position.z), 1); } r.render(scene, camera);
  };
  const in_ = () => {
    ute = land.extra; grupp.visible = fox.group.visible = true; canvas.setAttribute('aria-label', 'Du är en fjällräv vid Helags. Dra med tummen, eller använd piltangenterna, åt det håll du vill gå. Dra lite för att smyga och långt för att springa. Tryck till, eller tryck mellanslag, för att hoppa.');
    camera.near = .12; input.onTap = onTap; clear(); voice.forbered('r_hej', 'r_ut'); shift(true); hem.put(P, -.30, -.18); hem.put(tmp, .30, .98); yv = fox.yaw = toward(P, tmp) + .25; base.copy(P); level = -1;
  };
  if (test) {
    Object.assign(window, { prov: { r, v, scen: scene, fox, input, land, terrain, camera, quality, voice, den, hem, under, cubs, red, spots, draw, sound, get act() { return act; }, set act(v: Act) { go(v); }, get ta() { return tA; }, get lage() { return { act, inne, resa: !!resa, visits, slept, tA, misses, scared, rounds, carrying, vel, spot: away(P, spot), hem: away(P, Z), rop: r.info.render.calls, tri: r.info.render.triangles }; }, say, tap: () => input.onTap(), get goal() { return act === 'smyg' || act === 'redo' ? under.pos : goal(); }, get camYaw() { return cYaw; }, get sok() { return { gomd, letar, ratt, traff, utan, fel: turn(toward(P, under.pos) - yv) }; }, begin() { input.open = true; tA = 0; },
      /** hoppa fram i berättelsen */ till(a: string) { told = greeted = true; voice.stop(); resa = null; visits = 0; shift(a === 'inne'); if (a === 'inne') { rounds = 1; hem.put(P, .3, .3); go('inne'); } queue = []; if (a === 'sno') { P.set(spot.x - 12 * Math.sin(1), 0, spot.z); go('till'); } if (a === 'hem') { P.copy(spot); carrying = true; met = false; go('hem'); } if (a === 'mat') { slot(.1, 3.6, P); yv = toward(P, Z); carrying = true; met = true; go('hem'); } base.copy(P); vel = 0; if (!inne) cYaw = yv = a === 'mat' ? yv : toward(P, goal() ?? Z); fox.yaw = yv; draw(1, true); },
      sim(s: number, x = 0, y = 0, rita = true) { input.open = input.used = true; for (let i = 0; i < s * 60; i++) { input.x = x; input.y = y; const u = input.update; input.update = () => {}; step(1 / 60 * slow, 1 / 60); input.update = u; cam(1 / 60); } if (rita) draw(1 / 60); } } });
  }
  const dorr = () => { const a = Math.atan2(out.y, out.x) + .10, d = camera.aspect < 1 ? 4.2 : 3, c = new THREE.Object3D(); c.position.set(Z.x + Math.cos(a) * d, 0, Z.z + Math.sin(a) * d); c.position.y = land.ground(c.position.x, c.position.z) + .62; const m = new THREE.Matrix4().lookAt(c.position, tmp.set(Z.x - out.x * .9, land.ground(Z.x, Z.z) + .42, Z.z - out.y * .9), c.up); return { p: c.position, q: c.quaternion.setFromRotationMatrix(m), fov: 50 }; };
  return {
    djur: 'rav', grupp, in: in_, step, draw, ljud: dt => sound.update(dt, 4 + vel * 1.6, 60, 0, P.y), takt: () => slow, klar: () => slutT > 3.2, under: () => inne,
    begin() { tA = 0; voice.preload(); },
    mer() { slept = false; slutT = 0; fox.blund = 0; resa = { ut: true, bytt: false }; },
    dorr,
    ut() { voice.stop(); if (inne) { shift(false); const d = dorr(); camera.position.copy(d.p); camera.quaternion.copy(d.q); camera.fov = d.fov; } document.body.classList.remove('vridhjalp'); vagor.mesh.visible = fox.group.visible = foot.mesh.visible = red.group.visible = redS.mesh.visible = under.mesh.visible = trail.mesh.visible = puff.mesh.visible = catchM.visible = catchS.mesh.visible = false; for (const c of cubs) c.f.group.visible = c.sh.mesh.visible = false; },
  };
}
