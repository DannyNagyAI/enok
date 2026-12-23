import * as THREE from 'three';
import './style.css';
import { load } from './data';
import { Terrain } from './terrain';
import { makeSky } from './sky';
import { Flora } from './flora';
import { Eagle } from './eagle';
import { Flight, type Thermal } from './flight';
import { Input } from './input';
import { Sound } from './sound';
import { Motes } from './motes';
import { ready } from './start';
import { Quality } from './quality';
import { Home, NEST, shadow } from './props';
import { Voice, type Line } from './voice';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const q = new URLSearchParams(location.search), test = q.has('prov');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const AZ = THREE.MathUtils.degToRad(287), EL = THREE.MathUtils.degToRad(11.5);
const sun = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));

async function main() {
  const canvas = $<HTMLCanvasElement>('fjall');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0xc99a82);
  const { land, shared } = await load(r, sun);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .8, 62000);
  const terrain = new Terrain(land, shared), flora = new Flora(shared), eagle = new Eagle(shared), motes = new Motes(shared), home = new Home(shared, land), foot = shadow(shared, land);
  scene.add(terrain.mesh, makeSky(shared), flora.group, eagle.mesh, motes.mesh);
  scene.traverse(o => { o.matrixAutoUpdate = o === eagle.mesh; }); scene.add(home.group, foot.mesh);

  const wind = shared.uWind.value as THREE.Vector2, fl = new Flight(land, wind), input = new Input(canvas), sound = new Sound();
  // termik: över solvarma sluttningar runt massivet
  fl.thermals = ([[2700, 2500], [-1750, 2900], [-2500, -300], [900, -1500], [3600, -900], [-3900, -3600], [4900, 4300], [-600, 5200], [1800, -4600]] as const)
    .map(([x, z]): Thermal => ({ x, z, r: 135, top: land.height(x, z) + 900 }));
  fl.thermals.push({ x: NEST.x, z: NEST.z, r: 13, top: NEST.y + 330, still: true }); const beacon = fl.thermals[fl.thermals.length - 1];
  fl.home = home.perch; fl.homeYaw = 2.35; fl.block = { x: home.nest.x, z: home.nest.z, r: 1.12 };
  fl.pos.set(3150, 0, 3050); fl.pos.y = land.height(3150, 3050) + 210; fl.yaw = 1.12;
  fl.onFlap = a => sound.flap(a);

  // --- berättelsen: örnen talar bara när den har något att visa
  const sr = $('rost'), voice = new Voice(() => sound.voiceOut(), t => { sr.textContent = t; });
  const HOME: Line[] = ['bo', 'agg', 'ungar', 'lammel', 'ripa']; let queue: Line[] = [], gap = 0, told = 0, called = false, topT = -99, chat = 0, flown = 0, spot = '' as '' | 'bo' | 'topp' | 'mark', helped = false;
  const peak = new THREE.Vector3(184, 0, 1544); { let b = 0; for (let x = 90; x < 290; x += 6) for (let z = 1450; z < 1640; z += 6) { const h = land.ground(x, z); if (h > b) { b = h; peak.set(x, h, z); } } }
  fl.onLand = () => {
    sound.thud(); spot = fl.atHome ? 'bo' : Math.hypot(fl.pos.x - peak.x, fl.pos.z - peak.z) < 90 && fl.pos.y > peak.y - 22 ? 'topp' : 'mark'; gap = spot === 'bo' ? 1.5 : 2; document.body.classList.add('landat');
    if (spot === 'bo') { queue = HOME.slice(told); if (home.far(home.food.x, home.food.z) > 1) home.settle(home.food.x, home.food.z); }
    else { if (spot === 'topp') { if (time - topT > 60) { queue = ['topp']; topT = time; } } else if (chat < 2) queue = [(['gang', 'dyk'] as const)[chat++]];
      if (home.far(fl.pos.x, fl.pos.z) > 60 && land.height(fl.pos.x, fl.pos.z) < 1320) home.settle(fl.pos.x - Math.sin(fl.yaw) * 9, fl.pos.z - Math.cos(fl.yaw) * 9); }
    canvas.setAttribute('aria-label', 'Örnen står på marken. Dra uppåt för att gå. Tryck till, eller tryck mellanslag, för att lyfta.');
  };
  fl.onLift = () => { sound.flap(1); queue = []; voice.stop(); home.memory = 0; document.body.classList.remove('landat', 'lyfthjalp'); helped = true; canvas.setAttribute('aria-label', 'Du är en kungsörn ovanför Helags. Dra för att svänga, stiga och dyka. Dyk nära marken för att landa.'); };
  fl.onStep = () => sound.tramp();
  input.onTap = () => fl.jump();
  const gz = new THREE.Vector3();
  const story = (dt: number) => {
    voice.update(dt); fl.mouth = voice.mouth; sound.duck(!!voice.line); const L = voice.line;
    if (!L && queue.length && fl.mode === 'mark' && (gap -= dt) <= 0) { const n = queue.shift()!; voice.play(n); gap = .75; if (spot === 'bo') told = (HOME.indexOf(n) + 1) % HOME.length; }
    if (input.used) flown += dt;
    if (!called && fl.mode === 'luft' && !fl.beenHome && flown > 7) { called = true; if (Math.hypot(fl.pos.x - NEST.x, fl.pos.z - NEST.z) > 190) voice.play('hem'); }
    home.memory = L === 'agg' && voice.t > 1.6 ? 1 : L === 'ungar' ? (voice.t < 8.3 ? 2 : 0) : !L && queue[0] === 'ungar' ? 1 : 0;
    home.show = fl.mode === 'mark' && spot === 'bo' && (L === 'lammel' || L === 'ripa' || queue[0] === 'lammel');
    fl.gaze = null;
    if (L === 'hem') fl.gaze = home.nest;
    else if (L === 'agg' || L === 'ungar') fl.gaze = voice.t > 1.4 && voice.t < 8.3 ? home.nest : camera.position;
    else if (L === 'lammel' && voice.t < 4) fl.gaze = home.lemmings[0].mesh.position;
    else if (L === 'ripa' && voice.t < 2.4) fl.gaze = home.grouse[0].mesh.position;
    else if (L && fl.mode === 'mark') fl.gaze = gz.copy(camera.position);
    if (fl.mode === 'mark' && !helped && !L && !queue.length && fl.idle > 5) document.body.classList.add('lyfthjalp'); else if (fl.idle < 1) document.body.classList.remove('lyfthjalp');
  };

  const quality = new Quality(r, terrain, flora, test ? Number(q.get('dpr') ?? 1) : 0);
  const size = () => { quality.resize(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', size); size();
  input.onFirst = () => { sound.start(); voice.preload(); document.body.classList.add('flyger'); };
  addEventListener('pointerup', () => { sound.start(); voice.preload(); }); // vissa mobiler släpper ljudet först vid släppt finger
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden));

  // --- kamera: hänger efter, tittar in i svängen
  const cp = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), lookV = new THREE.Vector3(); let cYaw = fl.yaw, cPitch = 0, roll = 0, fov = 58, intro = calm.matches ? 0 : 1, zoom = 1, gr = 0, orbit = 0, sw = 0, sf = 40, shotKey = '';
  const sl = new THREE.Vector3(), dp = new THREE.Vector3(), dl = new THREE.Vector3();
  const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  /** Bildval medan örnen berättar: ansiktet, boet, och maten där nere. Styr man själv följer kameran örnen som vanligt. */
  const shot = (): string => {
    if (fl.mode !== 'mark' || fl.idle < .15 || !voice.line && !queue.length) return '';
    const L = voice.line ?? queue[0], t = voice.line ? voice.t : 0, tall = camera.aspect < 1, P = fl.pos, w = tall ? 1.5 : 1;
    const face = (side: number, d: number, up: number, f: number) => { const a = fl.yaw + side; dp.set(P.x - Math.sin(a) * d, P.y + up, P.z - Math.cos(a) * d); dl.set(P.x - Math.sin(fl.yaw) * .16, P.y + (L === 'topp' ? .16 : .26), P.z - Math.cos(fl.yaw) * .16); sf = f; };
    const beast = (m: THREE.Vector3, d: number, up: number, f: number) => { const s = sun, l = Math.hypot(s.x, s.z), a = .75, x = s.x / l, z = s.z / l; dp.set(m.x + (x * Math.cos(a) - z * Math.sin(a)) * d, m.y + up, m.z + (z * Math.cos(a) + x * Math.sin(a)) * d); dl.copy(m); dl.y += .04; sf = f; };
    if (L === 'bo' && t > 3.8 || (L === 'agg' || L === 'ungar' && t < 8.3) && t > 1.5 || L === 'ungar' && t < 1.6) { const n = home.nest, close = L !== 'bo'; dp.set(n.x - .95 * w * (close ? .9 : 1.5), n.y + (close ? 1.05 : 1.15) * w * (close ? .85 : 1), n.z + 1.0 * w * (close ? .9 : 1.7)); dl.set(n.x - (close ? .02 : .5), n.y + (close ? .16 : .22), n.z - (close ? 0 : .25)); sf = close ? 42 : 50; return close ? 'bo2' : 'bo1'; }
    if (L === 'lammel' && voice.line && t > .5 && t < 4.6) { beast(home.lemmings[0].mesh.position, .80 * w, .24, 34); return 'lammel'; }
    if (L === 'ripa' && voice.line && t < 3) { beast(home.grouse[0].mesh.position, 2.3 * w, .65, 38); return 'ripa'; }
    face(L === 'topp' ? .95 : .62, (L === 'topp' ? 2.0 : .88) * w, .34, L === 'topp' ? 46 : 36); return 'ansikte' + L;
  };
  const cam = (dt: number, snap = false) => {
    const k = snap ? 1e6 : 1, soft = calm.matches, tall = camera.aspect < 1;
    const dy = Math.atan2(Math.sin(fl.yaw - cYaw), Math.cos(fl.yaw - cYaw)); cYaw += dy * (1 - Math.exp(-3.1 * k * dt));
    const land1 = fl.mode === 'luft' ? 0 : fl.mode === 'landar' ? .75 : 1; gr = damp(gr, land1, (land1 ? 1.7 : 1.1) * k, dt); orbit = fl.mode === 'mark' && fl.idle > 3 && !soft ? orbit + dt * .10 : damp(orbit, 0, 2.5, dt);
    cPitch = damp(cPitch, (fl.mode === 'landar' ? .1 : 1) * fl.pitch * (fl.pitch < 0 ? .42 : .55), 2.6 * k, dt); roll = damp(roll, soft ? 0 : -fl.bank * .34, 3 * k, dt);
    const fast = Math.min(1, Math.max(0, (fl.speed - 24) / 32));
    zoom = damp(zoom, 1 - fast * .10 + Math.max(0, fl.lift) * .02, 1.5 * k, dt);
    const e = intro * intro * (3 - 2 * intro), g = gr * gr * (3 - 2 * gr), ang = cYaw + e * 2.25 + orbit, dist = ((tall ? 5.0 : 4.3) * (1 - g) + (tall ? 3.3 : 2.7) * g) * zoom * (1 - e * (tall ? .12 : .35)), hgt = ((tall ? 1.75 : 1.5) * (1 - g) + .85 * g) * (1 - e * .75);
    const cpit = cPitch * (1 - e);
    cp.set(fl.pos.x + Math.sin(ang) * Math.cos(cpit) * dist, fl.pos.y - Math.sin(cpit) * dist + hgt, fl.pos.z + Math.cos(ang) * Math.cos(cpit) * dist);
    const floor = land.ground(cp.x, cp.z) + 1.3 - g * .85; if (cp.y < floor) cp.y = floor;
    const la = Math.pow(1 - e, 6), ahead = ((tall ? 9 : 11) * (1 - g) + 1.1 * g * Math.cos(orbit)) * la;
    look.set(fl.pos.x - Math.sin(fl.yaw) * Math.cos(cpit) * ahead, fl.pos.y + Math.sin(cpit) * ahead * 1.25, fl.pos.z - Math.cos(fl.yaw) * Math.cos(cpit) * ahead); look.y += ((tall ? -.5 : .3) * (1 - g) + (tall ? .12 : .22) * g) * la + (tall ? .7 : .2) * e;
    const side = -fl.bank * .55 * (1 - e); look.x += -Math.cos(cYaw) * side * 2.0; look.z += Math.sin(cYaw) * side * 2.0;
    if (snap) lookV.copy(look); else { tgt.copy(look).sub(fl.pos); lookV.add(up.copy(fl.pos).sub(prev)); lookV.sub(fl.pos).lerp(tgt, 1 - Math.exp(-7 * dt)).add(fl.pos); }
    if (voice.line === 'hem' && !soft) { hemW = damp(hemW, Math.min(1, voice.t) * (voice.t > 3.4 ? 0 : 1), 2, dt); } else hemW = damp(hemW, 0, 1.5, dt);
    dl.copy(lookV); if (hemW > .002) { tgt.copy(home.nest).sub(cp).normalize().multiplyScalar(up.copy(lookV).sub(cp).length()).add(cp); dl.lerp(tgt, hemW * .45); }
    sl.copy(dl); const key = shot(), first = sw < .004; sw = soft ? (key ? 1 : 0) : damp(sw, key ? 1 : 0, key ? 2.1 : 3, dt); let near = .8 - g * .55;
    if (key || sw > .003) {
      if (key) { const fresh = first && !soft; if (fresh || soft && key !== shotKey) { shP.copy(fresh ? cp : dp); shL.copy(fresh ? sl : dl); } const q = 1 - Math.exp(-(soft ? 60 : key === shotKey ? 2.6 : 2.0) * dt); shP.lerp(dp, q); shL.lerp(dl, 1 - Math.exp(-(soft ? 60 : 4.5) * dt)); shotKey = key; const f = land.ground(shP.x, shP.z) + .16; if (shP.y < f) shP.y = f; }
      const w = sw * sw * (3 - 2 * sw); cp.lerp(shP, key ? 1 : w); sl.lerp(shL, key ? 1 : w); near = .12;
    }
    if (camera.near !== near) camera.near = near;
    camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(sl); camera.rotateZ(roll * (1 - e));
    const F = key ? sf * (tall ? 1.12 : 1) : 0; fov = damp(fov, F ? F : (tall ? 64 : 52) - g * 6 + (soft ? 0 : fast * 15), 2 * k, dt); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  let hemW = 0; const shP = new THREE.Vector3(), shL = new THREE.Vector3();
  const prev = new THREE.Vector3().copy(fl.pos);

  let time = 40, last = 0, peek: THREE.Vector3 | null = null;
  const step = (dt: number) => {
    time += dt; input.update(dt); prev.copy(fl.pos);
    const ix = input.used ? input.x : Math.sin(time * .22) * .12;
    fl.update(dt, ix, input.y, time);
    story(dt); home.update(dt, time, camera.position, fl.pos, fl.mode === 'mark' || fl.mode === 'landar');
    if (intro > 0) intro = Math.max(0, intro - dt / (input.used ? 2.2 : 7.5));
  };
  const draw = (dt: number, snap = false) => {
    cam(dt, snap);
    if (peek) { camera.position.copy(peek).applyAxisAngle(up.set(0, 1, 0), fl.yaw).add(fl.pos); camera.up.set(0, 1, 0); camera.lookAt(fl.pos); camera.fov = 45; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
    shared.uTime.value = time; (shared.uCam.value as THREE.Vector3).copy(camera.position);
    eagle.mesh.position.copy(fl.pos); eagle.mesh.quaternion.copy(fl.quat);
    // ligger örnen i bergets skugga?
    let lit = 1; const P = fl.pos; for (let d = 20; d < 5000; d *= 1.35) { const c = P.y + sun.y / Math.hypot(sun.x, sun.z) * d - land.height(P.x + sun.x / Math.cos(EL) * d, P.z + sun.z / Math.cos(EL) * d); lit = Math.min(lit, (c + 8) / (8 + d * .03)); }
    litS = damp(litS, Math.max(0, Math.min(1, lit)), snap ? 1e6 : 5, dt); eagle.pose(fl.pose, litS);
    // skuggans plats på marken
    let sd = 0; for (let i = 0; i < 40; i++) { const h = P.y - sun.y * sd - land.height(P.x - sun.x * sd, P.z - sun.z * sd); if (h < .3) break; sd += Math.max(.5, h * 1.6); if (sd > 1500) break; }
    const B = terrain.uni.uBird.value as THREE.Vector4; B.set(P.x - sun.x * sd, P.z - sun.z * sd, 1.35 + sd * .004, .85 * litS * Math.max(0, 1 - sd / 750));
    (terrain.uni.uBirdDir.value as THREE.Vector2).set(-Math.sin(fl.yaw), -Math.cos(fl.yaw));
    foot.mesh.visible = fl.mode === 'mark' || fl.mode === 'lyft'; if (foot.mesh.visible) { foot.set(P.x, P.z, .19, 1.9); B.w = 0; }
    beacon.top = fl.beenHome ? -9999 : NEST.y + 330;
    let near: Thermal | undefined, nd = 750; for (const t of fl.thermals) { if (t.top < 0) continue; const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < nd) { nd = d; near = t; } }
    motes.update(near, near ? land.ground(near.x, near.z) : 0, r.getPixelRatio());
    terrain.update(camera); flora.update(camera.position.y - land.height(camera.position.x, camera.position.z), gr < .02 ? 0 : Math.min(1, gr * 1.15));
    r.render(scene, camera);
  };
  let litS = 1;
  step(1 / 60); draw(1, true);
  document.body.classList.add('klar'); ready(); performance.mark('forsta-bilden');

  if (test) {
    Object.assign(window, { prov: { r, fl, input, land, terrain, camera, thermals: fl.thermals, quality, voice, home, NEST, peak, eagle, say(l: Line, t: number) { voice.play(l); voice.t = t; queue = []; },
      sim(s: number, x = 0, y = 0) { input.used = true; intro = 0; for (let i = 0; i < s * 60; i++) { input.x = x; input.y = y; const u = input.update; input.update = () => {}; step(1 / 60); input.update = u; cam(1 / 60); camera.updateMatrixWorld(); } draw(1 / 60); },
      titta(x: number, y: number, z: number) { peek = new THREE.Vector3(x, y, z); draw(1 / 60); }, setIntro(v: number) { intro = v; draw(1, true); }, draw } });
    if (!q.has('spela')) return;
  }
  r.setAnimationLoop(now => {
    const raw = (now - last) / 1000; last = now; if (document.hidden) return;
    const dt = Math.min(raw, .05); if (raw < .5) quality.tick(raw);
    const n = dt > .025 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n);
    prev.copy(fl.pos).addScaledVector(fl.dir, 0); draw(dt); sound.update(dt, fl.speed, fl.agl, fl.lift, fl.pos.y);
  });
}
main().catch(e => { console.error(e); $('fel').hidden = false; $('start')?.remove(); });
