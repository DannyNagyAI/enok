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
import { Quality } from './quality';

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
  const terrain = new Terrain(land, shared), flora = new Flora(shared), eagle = new Eagle(shared), motes = new Motes(shared);
  scene.add(terrain.mesh, makeSky(shared), flora.group, eagle.mesh, motes.mesh);
  scene.traverse(o => { o.matrixAutoUpdate = o === eagle.mesh; });

  const wind = shared.uWind.value as THREE.Vector2, fl = new Flight(land, wind), input = new Input(canvas), sound = new Sound();
  // termik: över solvarma sluttningar runt massivet
  fl.thermals = ([[2700, 2500], [-1750, 2900], [-2500, -300], [900, -1500], [3600, -900], [-3900, -3600], [4900, 4300], [-600, 5200], [1800, -4600]] as const)
    .map(([x, z]): Thermal => ({ x, z, r: 135, top: land.height(x, z) + 900 }));
  fl.pos.set(3150, 0, 3050); fl.pos.y = land.height(3150, 3050) + 210; fl.yaw = 1.12;
  fl.onFlap = a => sound.flap(a);

  const quality = new Quality(r, terrain, flora, test ? Number(q.get('dpr') ?? 1) : 0);
  const size = () => { quality.resize(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', size); size();
  input.onFirst = () => { sound.start(); document.body.classList.add('flyger'); };
  addEventListener('pointerup', () => sound.start()); // vissa mobiler släpper ljudet först vid släppt finger
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden));

  // --- kamera: hänger efter, tittar in i svängen
  const cp = new THREE.Vector3(), look = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), lookV = new THREE.Vector3(); let cYaw = fl.yaw, cPitch = 0, roll = 0, fov = 58, intro = calm.matches ? 0 : 1, zoom = 1;
  const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  const cam = (dt: number, snap = false) => {
    const k = snap ? 1e6 : 1, soft = calm.matches, tall = camera.aspect < 1;
    const dy = Math.atan2(Math.sin(fl.yaw - cYaw), Math.cos(fl.yaw - cYaw)); cYaw += dy * (1 - Math.exp(-3.1 * k * dt));
    cPitch = damp(cPitch, fl.pitch * (fl.pitch < 0 ? .42 : .55), 2.6 * k, dt); roll = damp(roll, soft ? 0 : -fl.bank * .34, 3 * k, dt);
    const fast = Math.min(1, Math.max(0, (fl.speed - 24) / 32));
    zoom = damp(zoom, 1 - fast * .10 + Math.max(0, fl.lift) * .02, 1.5 * k, dt);
    const e = intro * intro * (3 - 2 * intro), ang = cYaw + e * 2.25, dist = (tall ? 5.0 : 4.3) * zoom * (1 - e * (tall ? .12 : .35)), hgt = (tall ? 1.75 : 1.5) * (1 - e * .75);
    const cpit = cPitch * (1 - e);
    cp.set(fl.pos.x + Math.sin(ang) * Math.cos(cpit) * dist, fl.pos.y - Math.sin(cpit) * dist + hgt, fl.pos.z + Math.cos(ang) * Math.cos(cpit) * dist);
    const floor = land.height(cp.x, cp.z) + 1.3; if (cp.y < floor) cp.y = floor;
    const la = Math.pow(1 - e, 6), ahead = (tall ? 9 : 11) * la;
    look.set(fl.pos.x - Math.sin(fl.yaw) * Math.cos(cpit) * ahead, fl.pos.y + Math.sin(cpit) * ahead * 1.25, fl.pos.z - Math.cos(fl.yaw) * Math.cos(cpit) * ahead); look.y += (tall ? -.5 : .3) * la + (tall ? .7 : .2) * e;
    const side = -fl.bank * .55 * (1 - e); look.x += -Math.cos(cYaw) * side * 2.0; look.z += Math.sin(cYaw) * side * 2.0;
    if (snap) lookV.copy(look); else { tgt.copy(look).sub(fl.pos); lookV.add(up.copy(fl.pos).sub(prev)); lookV.sub(fl.pos).lerp(tgt, 1 - Math.exp(-7 * dt)).add(fl.pos); }
    camera.position.copy(cp); camera.up.set(0, 1, 0); camera.lookAt(lookV); camera.rotateZ(roll * (1 - e));
    fov = damp(fov, (tall ? 64 : 52) + (soft ? 0 : fast * 15), 2 * k, dt); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  const prev = new THREE.Vector3().copy(fl.pos);

  let time = 40, last = 0, peek: THREE.Vector3 | null = null;
  const step = (dt: number) => {
    time += dt; input.update(dt); prev.copy(fl.pos);
    const ix = input.used ? input.x : Math.sin(time * .22) * .12;
    fl.update(dt, ix, input.y, time);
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
    let near: Thermal | undefined, nd = 750; for (const t of fl.thermals) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < nd) { nd = d; near = t; } }
    motes.update(near, near ? land.height(near.x, near.z) : 0, r.getPixelRatio());
    terrain.update(camera); flora.update(camera.position.y - land.height(camera.position.x, camera.position.z));
    r.render(scene, camera);
  };
  let litS = 1;
  step(1 / 60); draw(1, true);
  document.body.classList.add('klar'); performance.mark('forsta-bilden');

  if (test) {
    Object.assign(window, { prov: { r, fl, input, land, terrain, camera, thermals: fl.thermals, quality,
      sim(s: number, x = 0, y = 0) { input.used = true; intro = 0; for (let i = 0; i < s * 60; i++) { input.x = x; input.y = y; const u = input.update; input.update = () => {}; step(1 / 60); input.update = u; if (i > s * 60 - 200) cam(1 / 60); } draw(1 / 60); },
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
main().catch(e => { console.error(e); $('fel').hidden = false; });
