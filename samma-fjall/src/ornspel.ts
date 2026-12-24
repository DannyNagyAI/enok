import * as THREE from 'three';
import { Flight, type Thermal } from './flight';
import { brus } from './sound';
import { Motes } from './motes';
import { Home, NEST, shadow } from './props';
import { Voice, type Line } from './voice';
import { Hunt } from './jakt';
import { Thoughts } from './tankar';
import { Lins } from './lins';
import { Visare, type Mal } from './visare';
import { jamn } from './jamn';
import type { Spel, Varld } from './varld';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** Örnens berättelse. */
export async function orn(v: Varld): Promise<Spel> {
  const { r, land, shared, scene, camera, terrain, flora, eagle, sound, input, calm, quality, text, sun, test } = v, canvas = r.domElement, EL = Math.asin(sun.y);
  const ljud = jamn(brus()), home = await v.en('hem', async () => { const h = new Home(shared, land); await jamn(h.bygg()); return h; }); await ljud;
  const motes = new Motes(shared), foot = shadow(shared, land), grupp = new THREE.Group(); grupp.add(motes.mesh, home.group, foot.mesh); scene.add(grupp);
  const hunt = await v.en('jakt', () => new Hunt(shared, land, home)), mind = await v.en('tankar', () => new Thoughts()); hunt.om(); home.memory = 0; grupp.add(hunt.group, mind.group);

  const wind = shared.uWind.value as THREE.Vector2, fl = new Flight(land, wind);
  // termik: över solvarma sluttningar runt massivet
  fl.thermals = ([[2700, 2500], [-1750, 2900], [-2500, -300], [900, -1500], [3600, -900], [-3900, -3600], [4900, 4300], [-600, 5200], [1800, -4600]] as const)
    .map(([x, z]): Thermal => ({ x, z, r: 135, top: land.height(x, z) + 900 }));
  fl.thermals.push({ x: NEST.x, z: NEST.z, r: 13, top: NEST.y + 330, still: true }); const beacon = fl.thermals[fl.thermals.length - 1];
  fl.home = home.perch; fl.homeYaw = 2.35; fl.block = { x: home.nest.x, z: home.nest.z, r: 1.12 };
  fl.pos.set(3150, 0, 3050); fl.pos.y = land.height(3150, 3050) + 210; fl.yaw = 1.12;
  fl.onFlap = a => sound.flap(a);

  // --- berättelsen: örnen talar bara när den har något att visa
  const sr = $('rost'), voice = new Voice(() => sound.voiceOut(), t => { sr.textContent = t; });
  // Resan: 0 hem till boet, 1 upp mot Helags, 2 på toppen, 3 jakten, 4 hem med maten, 5 det som hotar, 6 fri
  let act = 0, air = 0, start = new THREE.Vector3(), leg = 0, gates = 0, dive = 0, slow = 1, slowT = 0; const goal = new THREE.Vector3(), THREAT: Line[] = ['hot', 'tag', 'ledning', 'bly', 'forr', 'hopp'], HED: [number, number] = [1300, 4400]; let feared = 0, halfway = false;
  const HOME: Line[] = ['bo', 'agg', 'ungar', 'lammel', 'ripa']; let queue: Line[] = [], gap = 0, told = 0, called = false, topT = -99, chat = 0, flown = 0, spot = '' as '' | 'bo' | 'topp' | 'mark', helped = false;
  const peak = new THREE.Vector3(184, 0, 1544); { let b = 0; for (let x = 90; x < 290; x += 6) for (let z = 1450; z < 1640; z += 6) { const h = land.ground(x, z); if (h > b) { b = h; peak.set(x, h, z); } } }
  const nestYaw = fl.homeYaw;
  /** Nytt mål: vinden bär ditåt och gyllene frön visar vägen, 420 meter i taget. */
  const travel = (x: number, y: number, z: number, wind = 10) => { fl.tailwind = wind; start.copy(fl.pos); goal.set(x, y, z); fl.guide = goal; leg = 0; };
  const tell = (l: Line) => {
    voice.play(l);
    if (l === 'upp') { act = 1; halfway = false; travel(peak.x, peak.y, peak.z); fl.home = peak; fl.homeYaw = Math.atan2(-(peak.x - NEST.x), -(peak.z - NEST.z)); fl.beenHome = false; }
    if (l === 'jakt') { act = 3; hunt.start(...HED); travel(HED[0], land.ground(...HED) + 40, HED[1], 17); fl.home = null; }
    if (l === 'fick') { act = 4; travel(NEST.x, NEST.y, NEST.z); fl.home = home.perch; fl.homeYaw = nestYaw; fl.beenHome = false; }
    if (l === 'hot') hunt.done(); if (l === 'hopp') act = 6;
  };
  hunt.onFlush = () => { sound.burst(); document.body.classList.remove('dykhjalp'); }; hunt.onCatch = () => { sound.grab(); slowT = calm.matches ? 0 : .75; tell('fick'); }; hunt.onMiss = () => tell('miss');
  fl.onLand = () => {
    const N = home.nest, atNest = Math.hypot(fl.pos.x - N.x, fl.pos.z - N.z) < 4; air = 0; if (fl.guide && fl.beenHome) fl.guide = null;
    sound.thud(); spot = atNest ? 'bo' : Math.hypot(fl.pos.x - peak.x, fl.pos.z - peak.z) < 90 && fl.pos.y > peak.y - 22 ? 'topp' : 'mark'; gap = spot === 'bo' ? 1.5 : 2; document.body.classList.add('landat');
    if (spot === 'bo' && (act === 4 || act === 5 && feared < THREAT.length)) { if (act === 4) { gap = 5; hunt.serve(fl, gz.set(N.x - .02, N.y + .19, N.z + .04)); feared = 0; } act = 5; queue = THREAT.slice(feared); }
    else if (spot === 'topp' && act === 1) { queue = ['fint', 'topp', 'jakt']; topT = time; act = 2; }
    else if (spot === 'bo') { queue = HOME.slice(told); if (act === 0) queue.push('upp'); if (home.far(home.food.x, home.food.z) > 1) home.settle(home.food.x, home.food.z); }
    else { if (spot === 'topp') { if (time - topT > 60) { queue = ['fint', 'topp']; topT = time; } } else if (chat < 2) queue = [(['gang', 'dyk'] as const)[chat++]];
      if (home.far(fl.pos.x, fl.pos.z) > 60 && land.height(fl.pos.x, fl.pos.z) < 1320) home.settle(fl.pos.x - Math.sin(fl.yaw) * 9, fl.pos.z - Math.cos(fl.yaw) * 9); }
    canvas.setAttribute('aria-label', 'Örnen står på marken. Dra uppåt för att gå. Tryck till, eller tryck mellanslag, för att lyfta.');
  };
  fl.onLift = () => { air = 0; if (fl.home && fl.beenHome) { fl.home = home.perch; fl.homeYaw = nestYaw; } sound.flap(1); queue = []; voice.stop(); home.memory = 0; document.body.classList.remove('landat', 'lyfthjalp'); helped = true; canvas.setAttribute('aria-label', 'Du är en kungsörn ovanför Helags. Dra för att svänga, stiga och dyka. Dyk nära marken för att landa.'); };
  fl.onStep = () => sound.tramp();
  /** Vilken sida av ansiktet som visas när örnen berättar: den som solen lyser på. */
  let sida = .62; const ljusast = () => { const m = (a: number) => -Math.sin(fl.yaw + a) * sun.x - Math.cos(fl.yaw + a) * sun.z; sida = m(-.62) > m(.62) ? -.62 : .62; };
  // --- att hitta fram: en bild som visar vart, och en örn som drar åt rätt håll om man länge har flugit fel
  const visare = new Visare(), malP = new THREE.Vector3(), mal: Mal = { slag: 'bo', p: malP, nog: 70 }; let vilse = 0, sist = 0, malAct = -1, paminn = 0;
  const vart = (): Mal | null => {
    if (fl.mode !== 'luft') return null;
    if (act === 1) { mal.slag = 'topp'; mal.nog = 200; malP.copy(peak); return mal; }
    if (act === 3) { mal.slag = 'ripa'; mal.nog = 430; malP.copy(hunt.center); return mal; }
    if (act === 0 && !fl.beenHome || act === 4 || act === 5 || act === 7 && fri > 30) { mal.slag = 'bo'; mal.nog = 70; malP.copy(home.nest); return mal; }
    return null;
  };
  /** Hur mycket örnen själv svänger mot målet, 0 till 1. Växer sakta när man inte kommer närmare. */
  const hjalp = (dt: number, ix: number) => {
    const m = act < 5 ? vart() : null; if (malAct !== act) { malAct = act; vilse = paminn = 0; sist = 0; } if (!m || !input.used) return ix;
    const dx = m.p.x - fl.pos.x, dz = m.p.z - fl.pos.z, d = Math.hypot(dx, dz), fart = sist ? (sist - d) / dt : 0; sist = d; if (d < m.nog * 2) return ix;
    vilse = Math.max(0, Math.min(45, vilse + dt * (fart < 5 ? 1 : -.4))); paminn += vilse > 14 ? dt : 0;
    if (act === 0 && paminn > 30 && !voice.line && !queue.length) { paminn = 0; voice.play('hem'); }
    const t = Math.max(0, Math.min(1, (vilse - 8) / 20)), k = t * t * (3 - 2 * t) * .85, off = turn(Math.atan2(-dx, -dz) - fl.yaw); return ix + (Math.max(-.9, Math.min(.9, -off * 1.6)) - ix) * k;
  };
  const gz = new THREE.Vector3(); let slutT = 0, fri = 0;
  const story = (dt: number) => {
    if (fl.mode === 'landar' || fl.idle < .1) ljusast(); voice.update(dt); text.update(dt, voice.line, voice.t); trail(dt); fl.mouth = voice.mouth; sound.duck(!!voice.line); const L = voice.line;
    if (!L && queue.length && fl.mode === 'mark' && (gap -= dt) <= 0) { const n = queue.shift()!; tell(n); gap = n === 'hot' ? .9 : .75; if (THREAT.includes(n)) feared = THREAT.indexOf(n) + 1; else if (spot === 'bo' && HOME.includes(n)) told = (HOME.indexOf(n) + 1) % HOME.length; }
    if (input.used) flown += dt;
    if (!called && act === 0 && fl.mode === 'luft' && !fl.beenHome && flown > (sound.live ? 5 : 14)) { called = true; if (Math.hypot(fl.pos.x - NEST.x, fl.pos.z - NEST.z) > 190) voice.play('hem'); }
    // lyfter man innan örnen har pratat klart fortsätter den i luften
    if (fl.mode === 'luft') { air += dt; if (!L && air > 2.4) { if (act === 0 && told + (fl.beenHome ? 1 : 0) > 0) tell('upp'); else if (act === 2) tell('jakt'); } }
    if (act === 1 && !halfway && !L && fl.mode === 'luft' && Math.hypot(fl.pos.x - goal.x, fl.pos.z - goal.z) < 1750) { halfway = true; tell('luft'); }
    home.memory = L === 'agg' && voice.t > 1.6 ? 1 : L === 'ungar' ? (voice.t < 8.3 ? 2 : 0) : !L && queue[0] === 'ungar' ? 1 : 0;
    home.show = fl.mode === 'mark' && spot === 'bo' && (L === 'lammel' || L === 'ripa' || queue[0] === 'lammel');
    fl.gaze = null;
    if (L === 'hem') fl.gaze = home.nest;
    else if (L === 'agg' || L === 'ungar') fl.gaze = voice.t > 1.4 && voice.t < 8.3 ? home.nest : camera.position;
    else if (L === 'lammel' && voice.t < 4) fl.gaze = home.lemmings[0].mesh.position;
    else if (L === 'ripa' && voice.t < 2.4) fl.gaze = home.grouse[0].mesh.position;
    else if (view(L)) fl.gaze = gz.copy(viewAt);
    else if (spot === 'bo' && act === 5 && !L && queue[0] === 'hot') { gz.copy(home.nest); gz.x -= .62; gz.z -= .28; gz.y += Math.sin(time * 5.2) > 0 ? .1 : .75; fl.gaze = gz; } // äter
    else if (L && fl.mode === 'mark') { const a = fl.yaw + sida; gz.copy(camera.position); const q = .55 * Math.sign(sida); gz.x -= Math.cos(a) * q; gz.z += Math.sin(a) * q; fl.gaze = gz; } // snett förbi kameran, så att ögat syns
    else if (fl.mode === 'luft' && hunt.target && gz.copy(hunt.target).distanceTo(fl.pos) < 420) fl.gaze = gz;
    if (fl.mode === 'mark' && (!helped || act < 2 || act === 3 || act === 4 || act === 7) && !voice.line && !queue.length && fl.idle > 5) document.body.classList.add('lyfthjalp'); else if (fl.idle < 1 || voice.line) document.body.classList.remove('lyfthjalp');
  };

  /** Fröna flyttar sig framåt längs vägen, en ring i taget. */
  const trail = (dt: number) => {
    const P = fl.pos; fl.noLand = act === 3 && Math.hypot(P.x - hunt.center.x, P.z - hunt.center.z) < 900;
    if (slowT > 0) slowT -= dt; slow += ((slowT > 0 ? .32 : 1) - slow) * (1 - Math.exp(-(slowT > 0 ? 14 : 4) * dt));
    if (act === 0) { // hem: en ring av frön i taget, alltid mellan örnen och boet
      const dx = NEST.x - P.x, dz = NEST.z - P.z, d = Math.hypot(dx, dz), bx = beacon.x - P.x, bz = beacon.z - P.z, b = Math.hypot(bx, bz);
      if (d < 620) { beacon.x = NEST.x; beacon.z = NEST.z; beacon.r = 13; beacon.top = NEST.y + 330; }
      else if (beacon.r === 13 || b < 90 || b > 640 || bx * dx + bz * dz < 0) { if (b < 90 && beacon.r > 13) sound.chime(gates++); beacon.x = P.x + dx / d * 400; beacon.z = P.z + dz / d * 400; beacon.r = 26; beacon.top = 9999; }
      if (fl.beenHome) beacon.top = -9999;
    }
    else if (!fl.guide) beacon.top = -9999;
    else {
      if (act === 3) { goal.x = hunt.center.x; goal.z = hunt.center.z; }
      const dx = goal.x - start.x, dz = goal.z - start.z, len = Math.hypot(dx, dz) || 1, along = ((P.x - start.x) * dx + (P.z - start.z) * dz) / len, n = Math.max(1, Math.round(len / 420));
      while (leg < n - 1 && along > (leg + 1) * len / n - 45) { const x = start.x + dx * (leg + 1) / n, z = start.z + dz * (leg + 1) / n; if (Math.hypot(P.x - x, P.z - z) < 130) sound.chime(gates++); leg++; }
      const k = (leg + 1) / n; beacon.x = start.x + dx * k; beacon.z = start.z + dz * k; beacon.r = leg === n - 1 ? 13 : 26; beacon.top = 9999;
    }
    if (hunt.state === 'mark' && fl.mode === 'luft') { const d = Math.hypot(P.x - hunt.center.x, P.z - hunt.center.z); dive = d < 480 && fl.agl > 48 && input.y > -.2 ? dive + dt : 0; document.body.classList.toggle('dykhjalp', dive > 1.4); } else if (dive) { dive = 0; document.body.classList.remove('dykhjalp'); }
  };
  /** Vart blicken går när örnen pekar ut något långt borta. */
  const viewAt = new THREE.Vector3(), view = (L: Line | null): boolean => {
    if (!L || fl.mode !== 'mark') return false; const t = voice.t;
    if (L === 'upp' && t > 1.1) { viewAt.copy(peak); return true; }
    if (L === 'fint') { viewAt.set(peak.x + 4600, peak.y - 500, peak.z - 2600); return true; } // ut över dalen i kvällssol
    if (L === 'jakt' && t > 1.5) { viewAt.set(HED[0], hunt.center.y, HED[1]); return true; }
    if ((L === 'tag' || L === 'ledning' || L === 'forr' || L === 'hopp' && t < 6.9) && spot === 'bo') { viewAt.set(fl.pos.x - Math.sin(nestYaw) * 62, fl.pos.y + 7, fl.pos.z - Math.cos(nestYaw) * 62); return true; }
    return false;
  };

  // --- kamera: hänger efter, tittar in i svängen
  const home0 = fl.pos.y;
  const cp = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), lookV = new THREE.Vector3(); let cYaw = fl.yaw, cPitch = 0, roll = 0, fov = 58, intro = calm.matches || !v.menyn ? 0 : 1, zoom = 1, gr = 0, orbit = 0, sw = 0, sf = 40, shotKey = '';
  const sl = new THREE.Vector3(), dp = new THREE.Vector3(), dl = new THREE.Vector3();
  const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  /** Bildval medan örnen berättar: ansiktet, boet, och maten där nere. Styr man själv följer kameran örnen som vanligt. */
  const shot = (): string => {
    if (fl.mode !== 'mark' || fl.idle < .15 || !voice.line && !queue.length) return '';
    const L = voice.line ?? queue[0], t = voice.line ? voice.t : 0, tall = camera.aspect < 1, P = fl.pos, w = tall ? 1.5 : 1;
    const face = (side: number, d: number, up: number, f: number) => { const a = fl.yaw + side; const fr = L === 'topp' ? .10 : .17; dp.set(P.x - Math.sin(a) * d, P.y + up, P.z - Math.cos(a) * d); dl.set(P.x - Math.sin(fl.yaw) * fr, P.y + (L === 'topp' ? .02 : tall ? .07 : .09), P.z - Math.cos(fl.yaw) * fr); sf = f; };
    const beast = (m: THREE.Vector3, d: number, up: number, f: number) => { const s = sun, l = Math.hypot(s.x, s.z), a = .75, x = s.x / l, z = s.z / l; dp.set(m.x + (x * Math.cos(a) - z * Math.sin(a)) * d, m.y + up, m.z + (z * Math.cos(a) + x * Math.sin(a)) * d); dl.copy(m); dl.y += .04; sf = f; };
    if (L === 'hot' && !voice.line && hunt.state === 'bo') { const n = home.nest; dp.set(n.x - 1.15 * w, n.y + 1.0 * w, n.z + 1.25 * w); dl.set(n.x - .12, n.y + .22, n.z - .05); sf = 44; return 'maten'; } // ripan ligger i boet
    if (L === 'bo' && t > 3.8 || (L === 'agg' || L === 'ungar' && t < 8.3) && t > 1.5 || L === 'ungar' && t < 1.6) { const n = home.nest, close = L !== 'bo'; dp.set(n.x - .95 * w * (close ? .9 : 1.5), n.y + (close ? 1.05 : 1.15) * w * (close ? .85 : 1), n.z + 1.0 * w * (close ? .9 : 1.7)); dl.set(n.x - (close ? .02 : tall ? .12 : .5), n.y + (close ? .16 : .22), n.z - (close ? 0 : .25)); sf = close ? L === 'ungar' ? 33 : 42 : 50; return close ? 'bo2' : 'bo1'; }
    if (voice.line && view(L)) { // över axeln, ut mot det örnen berättar om
      const x = viewAt.x - P.x, z = viewAt.z - P.z, l = Math.hypot(x, z), fx = x / l, fz = z / l, far = l > 200, d = tall ? 2.9 : 2.5, sd = tall ? .42 : .95; dp.set(P.x - fx * d - fz * sd, P.y + (far ? .75 : .62), P.z - fz * d + fx * sd);
      const s = (viewAt.y - P.y) / l; dl.set(P.x + fx * 40, P.y + s * 40 + (far ? (tall ? -5 : -7) : (tall ? -4 : -1.5)), P.z + fz * 40); sf = 52; return 'vy' + (far ? L : ''); }
    if (L === 'lammel' && voice.line && t > .5 && t < 4.6) { beast(home.lemmings[0].mesh.position, .80 * w, .24, 34); return 'lammel'; }
    if (L === 'ripa' && voice.line && t < 3) { beast(home.grouse[0].mesh.position, 2.3 * w, .65, 38); return 'ripa'; }
    face(L === 'topp' ? .95 : sida, (L === 'topp' ? 2.0 : 1.12) * w, L === 'topp' ? .30 : .10, L === 'topp' ? 46 : 38); return 'ansikte' + L;
  };
  /** Vrider blicken så att örnen ligger inom en del av bilden. */
  const inom = (f: number, kx: number, ky: number) => {
    tgt.copy(dl).sub(cp); up.copy(fl.pos).sub(cp); const l = tgt.length(), hv = f * Math.PI / 360, hh = Math.atan(Math.tan(hv) * camera.aspect), ey = Math.atan2(up.x, up.z), ep = Math.atan2(up.y, Math.hypot(up.x, up.z)), my = hh * kx, mp = hv * ky;
    const y = ey + Math.max(-my, Math.min(my, turn(Math.atan2(tgt.x, tgt.z) - ey))), pt = ep + Math.max(-mp, Math.min(mp, Math.atan2(tgt.y, Math.hypot(tgt.x, tgt.z)) - ep)); dl.set(Math.sin(y) * Math.cos(pt), Math.sin(pt), Math.cos(y) * Math.cos(pt)).multiplyScalar(l).add(cp);
  };
  // --- örnens ögon: när den glider lugnt mot heden öppnas blicken, och man ser ripan gå där långt borta. Hjälper också till att hålla kursen
  let syn = 0, lugn = 0, ryck = 0, sag = false; const lins = await v.en('lins', () => new Lins(r)), sy = new THREE.Vector3(), sm = new THREE.Vector3();
  const ogon = (dt: number, ix: number) => {
    const C = hunt.center, dx = C.x - fl.pos.x, dz = C.z - fl.pos.z, d = Math.hypot(dx, dz), off = Math.abs(turn(Math.atan2(-dx, -dz) - fl.yaw)), kan = act === 3 && hunt.state === 'mark' && fl.mode === 'luft' && (!voice.line || voice.line === 'syn') && d < 720 && d > 95 && off < (syn > .3 ? .8 : .5);
    ryck = Math.abs(ix) > .8 ? ryck + dt : 0; lugn = kan && ryck < 1 ? lugn + dt : 0; const pa = lugn > .5; if (pa && !sag) { sag = true; sound.chime(4); } if (!pa && syn < .05) { sag = false; if (!syn) lins.slut(); }
    syn = damp(syn, pa ? 1 : 0, calm.matches ? 60 : pa ? 4 : 6, dt); if (syn < .01 && !pa) syn = 0; if (syn > .9 && !berattat && !voice.line) { berattat = true; voice.play('syn'); }
    if (syn > 0) { let b = home.grouse[0], n = 1e9; for (const w of home.grouse) { const q = Math.hypot(w.x - C.x, w.z - C.z) - (w === sedd ? 2.5 : 0); if (q < n) { n = q; b = w; } } sedd = b; sm.copy(b.mesh.position); lins.sikta(dt, fl.pos, sm, (x, z) => land.ground(x, z)); }
  };
  let sedd = home.grouse[0], berattat = false;
  const blick = () => {
    const w = innerWidth, h = innerHeight, R = Math.min(118, w * .27, h * .2), k = syn * syn * (3 - 2 * syn); sy.copy(sedd.mesh.position).project(camera); const bak = sy.z > 1, x = w / 2 + (bak ? 0 : Math.max(-.35, Math.min(.35, sy.x * .5)) * w * .5), y = Math.max(74, h * .1) + R;
    lins.visa(r, x, y, R * (.55 + .45 * k), k, bak ? x : (sy.x * .5 + .5) * w, bak ? y : Math.max(y, (.5 - sy.y * .5) * h));
  };
  const cam = (dt: number, snap = false) => {
    const k = snap ? 1e6 : 1, soft = calm.matches, tall = camera.aspect < 1;
    // i jakten ställer den sig bakom örnen på linjen mot ripan, så att båda syns
    preyW = damp(preyW, fl.prey ? 1 : 0, fl.prey ? 2.5 : 3, dt); if (fl.prey) preyAt.copy(fl.prey);
    const off = turn(Math.atan2(-(preyAt.x - fl.pos.x), -(preyAt.z - fl.pos.z)) - fl.yaw), pw = preyW * Math.max(0, Math.min(1, 2 - Math.abs(off) / .8)) * Math.min(1, preyAt.distanceTo(fl.pos) / 8);
    const dy = turn(fl.yaw + Math.max(-.6, Math.min(.6, off)) * pw - cYaw); cYaw += dy * (1 - Math.exp(-3.1 * k * dt));
    const land1 = fl.mode === 'luft' ? 0 : fl.mode === 'landar' ? .75 : 1; gr = damp(gr, land1, (land1 ? 1.7 : 1.1) * k, dt); orbit = fl.mode === 'mark' && fl.idle > 3 && !soft ? orbit + dt * .10 : damp(orbit, 0, 2.5, dt);
    cPitch = damp(cPitch, (fl.mode === 'landar' ? .1 : 1) * fl.pitch * (fl.pitch < 0 ? .42 : .55), 2.6 * k, dt); roll = damp(roll, soft ? 0 : -fl.bank * .34, 3 * k, dt);
    const fast = Math.min(1, Math.max(0, (fl.speed - 24) / 32));
    zoom = damp(zoom, 1 - fast * .10 + Math.max(0, fl.lift) * .02, 1.5 * k, dt);
    const e = intro * intro * (3 - 2 * intro), g = gr * gr * (3 - 2 * gr), ang = cYaw + e * 2.25 + orbit + v.hero * (soft ? 0 : Math.sin(time * .19) * .62), dist = ((tall ? 5.0 : 4.3) * (1 - g) + (tall ? 3.3 : 2.7) * g) * zoom * (1 - e * (tall ? .12 : .35)) * (1 - v.hero * (tall ? .3 : .12)), hgt = ((tall ? 1.75 : 1.5) * (1 - g) + .85 * g) * (1 - e * .75) + v.hero * (soft ? 0 : Math.sin(time * .13) * .55);
    const cpit = cPitch * (1 - e);
    cp.set(fl.pos.x + Math.sin(ang) * Math.cos(cpit) * dist, fl.pos.y - Math.sin(cpit) * dist + hgt, fl.pos.z + Math.cos(ang) * Math.cos(cpit) * dist);
    const floor = land.ground(cp.x, cp.z) + 1.3 - g * .85; if (cp.y < floor) cp.y = floor;
    const la = Math.pow(1 - e, 6), ahead = ((tall ? 9 : 11) * (1 - g) + 1.1 * g * Math.cos(orbit)) * la;
    look.set(fl.pos.x - Math.sin(fl.yaw) * Math.cos(cpit) * ahead, fl.pos.y + Math.sin(cpit) * ahead * 1.25, fl.pos.z - Math.cos(fl.yaw) * Math.cos(cpit) * ahead); look.y += ((tall ? -.5 : .3) * (1 - g) + (tall ? .12 : .22) * g) * la + (tall ? .7 : .2) * e;
    lineW = damp(lineW, voice.line && !tall ? 1 : 0, 2.5, dt); look.y -= lineW * 1.7 * (1 - g); // örnen lyfts över texten på breda skärmar
    const side = -fl.bank * .55 * (1 - e); look.x += -Math.cos(cYaw) * side * 2.0; look.z += Math.sin(cYaw) * side * 2.0;
    if (snap) lookV.copy(look); else { tgt.copy(look).sub(fl.pos); lookV.add(up.copy(fl.pos).sub(camAt)); /* följ med hela vägen sedan förra bilden */ lookV.sub(fl.pos).lerp(tgt, 1 - Math.exp(-7 * dt)).add(fl.pos); }
    if (voice.line === 'hem' && !soft) { hemW = damp(hemW, Math.min(1, voice.t) * (voice.t > 3.4 ? 0 : 1), 2, dt); } else hemW = damp(hemW, 0, 1.5, dt);
    dl.copy(lookV); if (hemW > .002) { tgt.copy(home.nest).sub(cp).normalize().multiplyScalar(up.copy(lookV).sub(cp).length()).add(cp); dl.lerp(tgt, hemW * .45); }
    if (pw > .004) { tgt.copy(preyAt).sub(cp).normalize().multiplyScalar(up.copy(dl).sub(cp).length()).add(cp); dl.lerp(tgt, pw * .5); }
    // örnen får aldrig glida ur bild, vad kameran än tittar mot
    if (fl.mode === 'luft') {
      inom(fov, tall ? .36 : .5, .5);
    }
    sl.copy(dl); const key = shot(), first = sw < .004; sw = soft ? (key ? 1 : 0) : damp(sw, key ? 1 : 0, key ? 2.1 : 3, dt); let near = .8 - g * .55;
    if (key || sw > .003) {
      if (key) { const fresh = first && !soft; if (fresh || soft && key !== shotKey) { shP.copy(fresh ? cp : dp); shL.copy(fresh ? sl : dl); } const q = 1 - Math.exp(-(soft ? 60 : key === shotKey ? 2.6 : 2.0) * dt); shP.lerp(dp, q); shL.lerp(dl, 1 - Math.exp(-(soft ? 60 : 4.5) * dt)); shotKey = key; const f = land.ground(shP.x, shP.z) + .16; if (shP.y < f) shP.y = f; }
      const w = sw * sw * (3 - 2 * sw); cp.lerp(shP, key ? 1 : w); sl.lerp(shL, key ? 1 : w); near = .12;
    }
    if (camera.near !== near) camera.near = near;
    camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(sl); camera.rotateZ(roll * (1 - e));
    const F = key ? sf * (tall ? 1.12 : 1) : 0; fov = damp(fov, F ? F : (tall ? 64 : 52) - g * 6 + (soft ? 0 : fast * 15) - (fl.prey ? tall ? 3 : 6 : 0), 2 * k, dt); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); camAt.copy(fl.pos);
  };
  const camAt = fl.pos.clone(); const preyAt = new THREE.Vector3(); let hemW = 0, lineW = 0, preyW = 0; const shP = new THREE.Vector3(), shL = new THREE.Vector3();
  const prev = new THREE.Vector3().copy(fl.pos);

  let slag = 50, time = 40, peek: THREE.Vector3 | null = null;
  const step = (dt: number, real = dt) => {
    time += dt; input.update(dt); prev.copy(fl.pos);
    // före trycket kretsar örnen lugnt på samma höjd
    const ix = input.used ? input.x : input.open ? Math.sin(time * .22) * .12 : .16, iy = input.used || input.open ? input.y : Math.max(-.5, Math.min(.5, (home0 - fl.pos.y) * .02));
    if (v.hero > .5 && !calm.matches && time > slag) { slag = time + 6.5; fl.tag = 4; }
    fl.update(dt, fl.mode === 'luft' ? hjalp(dt, ix) : ix, iy, time);
    ogon(real, input.used ? input.x : 0); story(real); home.update(dt, time, camera.position, fl.pos, fl.mode === 'mark' || fl.mode === 'landar'); hunt.update(dt, time, fl); mind.update(dt, time, voice.line, voice.t, fl.pos, nestYaw, camera, camera.aspect < 1);
    if (intro > 0) intro = Math.max(input.open || input.used ? 0 : Math.min(intro, .5), intro - dt / (input.open || input.used ? 2.4 : 7.5));
  };
  const draw = (dt: number, snap = false) => {
    v.ram(dt); cam(dt, snap); v.efter?.(dt);
    if (peek) { camera.position.copy(peek).applyAxisAngle(up.set(0, 1, 0), fl.yaw).add(fl.pos); camera.up.set(0, 1, 0); camera.lookAt(fl.pos); camera.fov = 45; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
    shared.uTime.value = time; (shared.uCam.value as THREE.Vector3).copy(camera.position);
    eagle.mesh.position.copy(fl.pos); eagle.mesh.quaternion.copy(fl.quat);
    if (v.entre > 0) { if (!snap) { if (v.entre === 1) fl.tag = 5; v.entre = Math.max(0, v.entre - dt / 2.4); } const k = v.entre * v.entre * (3 - 2 * v.entre) * 4.6; eagle.mesh.position.x += Math.sin(fl.yaw) * k; eagle.mesh.position.z += Math.cos(fl.yaw) * k; eagle.mesh.position.y -= k * .16; }
    // ligger örnen i bergets skugga?
    let lit = 1; const P = fl.pos; for (let d = 20; d < 5000; d *= 1.35) { const c = P.y + sun.y / Math.hypot(sun.x, sun.z) * d - land.height(P.x + sun.x / Math.cos(EL) * d, P.z + sun.z / Math.cos(EL) * d); lit = Math.min(lit, (c + 8) / (8 + d * .03)); }
    litS = damp(litS, Math.max(0, Math.min(1, lit)), snap ? 1e6 : 5, dt); eagle.pose(fl.pose, litS);
    // skuggans plats på marken
    let sd = 0; for (let i = 0; i < 40; i++) { const h = P.y - sun.y * sd - land.height(P.x - sun.x * sd, P.z - sun.z * sd); if (h < .3) break; sd += Math.max(.5, h * 1.6); if (sd > 1500) break; }
    const B = terrain.uni.uBird.value as THREE.Vector4; B.set(P.x - sun.x * sd, P.z - sun.z * sd, 1.35 + sd * .004, .85 * litS * Math.max(0, 1 - sd / 750));
    (terrain.uni.uBirdDir.value as THREE.Vector2).set(-Math.sin(fl.yaw), -Math.cos(fl.yaw));
    foot.mesh.visible = fl.mode === 'mark' || fl.mode === 'lyft'; if (foot.mesh.visible) { foot.set(P.x, P.z, .19, 1.9); B.w = 0; }
    let near: Thermal | undefined, nd = 750; for (const t of fl.thermals) { if (t.top < 0) continue; const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < nd) { nd = d; near = t; } } const lead = beacon.top > 0; if (lead) near = beacon;
    motes.update(near, near ? land.ground(near.x, near.z) : 0, r.getPixelRatio(), lead ? 1.7 : 1);
    if (syn > 0) { lins.bild(r, scene, () => { (shared.uCam.value as THREE.Vector3).copy(lins.cam.position); motes.mesh.visible = false; terrain.update(lins.cam); flora.update(5, .6); }); (shared.uCam.value as THREE.Vector3).copy(camera.position); motes.mesh.visible = true; }
    terrain.update(camera); flora.update(camera.position.y - land.height(camera.position.x, camera.position.z), gr < .02 ? 0 : Math.min(1, gr * 1.15));
    visare.update(dt, input.open && intro < .05 ? vart() : null, camera, act === 1 ? 0 : 14); r.render(scene, camera); if (syn > 0) blick();
  };
  let litS = 1;
  if (test) Object.assign(window, { prov: { r, v, fl, input, land, terrain, camera, thermals: fl.thermals, quality, voice, home, NEST, peak, eagle, hunt, tell, get act() { return act; }, get syn() { return syn; }, set act(n: number) { act = n; }, say(l: Line, t: number) { voice.play(l); voice.t = t; queue = []; },
    sim(s: number, x = 0, y = 0, rita = true) { input.used = true; intro = 0; for (let i = 0; i < s * 60; i++) { input.x = x; input.y = y; const u = input.update; input.update = () => {}; step(1 / 60); input.update = u; cam(1 / 60); camera.updateMatrixWorld(); } if (rita) draw(1 / 60); },
    titta(x: number, y: number, z: number) { peek = new THREE.Vector3(x, y, z); draw(1 / 60); }, setIntro(n: number) { intro = n; draw(1, true); }, draw } });
  return {
    djur: 'orn', grupp, step: (dt, real) => { step(dt, real); fri += real; slutT = !voice.line && (act === 6 || act === 7 && fri > 30 && fl.mode === 'mark' && spot === 'bo' && !queue.length) ? slutT + real : 0; }, draw, ljud: dt => sound.update(dt, fl.speed, fl.agl, fl.lift, fl.pos.y), takt: () => slow, under: () => false,
    in() {
      intro = calm.matches || !v.menyn ? 0 : 1; grupp.visible = eagle.mesh.visible = true; input.onTap = () => fl.jump(); voice.forbered('hem', 'bo');
      canvas.setAttribute('aria-label', 'Du är en kungsörn ovanför Helags. Dra med tummen, eller använd piltangenterna, för att svänga, stiga och dyka. Dyk nära marken för att landa.');
    },
    begin() { voice.preload(); },
    klar: () => slutT > 1.4, mer() { act = 7; slutT = fri = 0; },
    ut() { visare.gom(); syn = 0; lins.slut(); voice.stop(); foot.mesh.visible = motes.mesh.visible = false; hunt.om(); fl.mouth = 0; for (const b of [...home.lemmings, ...home.grouse]) b.mesh.visible = b.sh.mesh.visible = false; },
    /** Örnens plats i luften, så att resan kan lämna över mjukt. */ plats: fl,
  } as Spel & { plats: Flight };
}
