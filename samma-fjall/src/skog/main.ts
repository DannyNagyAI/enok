import * as THREE from 'three';
import './skog.css';
import { brusbild, type Shared } from '../data';
import { bild, direkt } from '../jamn';
import { Input } from '../input';
import { brus, Sound } from '../sound';
import { Bo, NAMN } from './bo';
import { Ekorre } from './ekorre';
import { Gnistor } from './gnistor';
import { Skog } from './skog';
import { Spel } from './spel';

/* Provbiten: en glänta, en ekorre, ett hopp. Fristående från fjället. */
const q = new URLSearchParams(location.search), prov = q.has('prov'), $ = (i: string) => document.getElementById(i)!;
const AZ = -1.62, EL = .40, sun = new THREE.Vector3(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)), STEG: [number, number][] = [[.62, 8], [.8, 10], [1, 12], [1.25, 14], [1.5, 16], [1.8, 18], [2, 18]];

async function main() {
  const canvas = $('skog') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x8d8a62); r.info.autoReset = true;
  const shared: Shared = { tNoise: { value: await brusbild(r) }, uSun: { value: sun }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2(2.4, 1) } }; await bild();
  const lugn = matchMedia('(prefers-reduced-motion: reduce)'), skog = new Skog(shared); await bild(); const djur = new Ekorre(shared), gn = new Gnistor(shared), bo = new Bo(skog), scene = new THREE.Scene(); scene.add(skog.group, djur.group, gn.group, bo.group); if (lugn.matches) skog.vind = .3;
  const cam = new THREE.PerspectiveCamera(60, 1, .06, 160), inp = new Input(canvas), ljud = new Sound(); direkt(brus()); skog.skugga(r); const spel = new Spel(skog, djur, cam, inp, ljud, gn, bo, () => lugn.matches);
  let niva = matchMedia('(pointer: coarse)').matches ? 4 : 5, tak = 6; const kval = () => { const [d, l] = STEG[niva]; r.setPixelRatio(prov ? Number(q.get('dpr') ?? 1) : Math.min(d, Math.max(1, devicePixelRatio) * Math.min(1, d))); djur.detail(prov ? 18 : l); storlek(); }, storlek = () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); shared.uPx.value = r.domElement.height; }; addEventListener('resize', storlek); kval(); spel.kamera(0, true);
  // hjälpen säger en sak i taget, och bara tills man har gjort den
  const hj = $('hjalp'), gjort = new Set<string>(); let nu = '', vant = 0, hem = 0; const sag = (s: string) => { if (s === nu) return; nu = s; hj.classList.remove('syns'); setTimeout(() => { if (s === nu && s) { hj.textContent = s; hj.classList.add('syns'); } }, 180); };
  const rad = $('boet'), pil = $('pil'), pv = new THREE.Vector3(); rad.querySelector('ol')!.innerHTML = bo.saker.map(() => '<li></li>').join('');
  // visar vägen när målet är utanför bilden
  const visa = () => { const m = igang && spel.lage !== 'bo' ? bo.mal(djur.pos) : null; let ut = false; if (m) { pv.copy(m).applyMatrix4(cam.matrixWorldInverse); const bak = pv.z > -.1; pv.applyMatrix4(cam.projectionMatrix); let x = pv.x, y = pv.y; if (bak) { x = -x; y = -y; } ut = bak || Math.abs(x) > .92 || Math.abs(y) > .92; if (ut) { const a = Math.atan2(y * innerHeight, x * innerWidth), hx = innerWidth / 2 - 40, hy = innerHeight / 2 - 92, k = Math.min(hx / Math.max(1e-3, Math.abs(Math.cos(a))), hy / Math.max(1e-3, Math.abs(Math.sin(a)))); pil.style.transform = `translate(${(innerWidth / 2 + Math.cos(a) * k).toFixed(1)}px,${(innerHeight / 2 - Math.sin(a) * k).toFixed(1)}px)`; (pil.firstElementChild as SVGElement).style.transform = `rotate(${(-a).toFixed(3)}rad)`; } } pil.classList.toggle('syns', ut); pil.classList.toggle('hem', !!bo.bar); };
  spel.ny = h => { if (h === 'ute' && gjort.has('ute')) return; gjort.add(h); if (h === 'landat' && spel.antal.landat === 1) { sag('Snyggt!'); vant = 1.6; } if (h === 'tog') { sag(NAMN[bo.bar!.slag]); vant = 2.6; if (bo.antal === 0) { hem = 1; } } if (h === 'hemma') { hem = 0; sag(['Boet växer!', 'Det blir varmare', 'Halva boet är klart', 'Snart tätt', 'En sak till!'][bo.antal - 1]); vant = 2.4; } if (h === 'klart') { sag('Boet är klart. Nu får vintern komma.'); vant = 6; } if (h === 'hemma' || h === 'klart') [...rad.querySelectorAll('li')].forEach((l, i) => l.classList.toggle('ar', i < bo.antal)); if (h === 'mossa') { sag('Mjukt i mossan. Spring till ett träd.'); vant = 3; } };
  const dator = matchMedia('(pointer: fine)').matches, hjalp = (dt: number) => { if ((vant -= dt) > 0) return; if (!spel.antal.landat) sag(spel.lage === 'luft' ? '' : inp.haller && spel.lage === 'gren' && spel.mal && spel.s > spel.g!.L * .75 ? dator ? 'Släpp pilen för att hoppa!' : 'Släpp för att hoppa!' : dator ? 'Spring ut på grenen med pilarna' : 'Dra uppåt och spring ut på grenen'); else if (spel.antal.landat < 3 && spel.lage === 'gren' && !spel.mal && spel.v < .1) sag('Håll framåt, så hittar ekorren nästa gren'); else if (hem && bo.bar) sag('Bär hem till boet i granen'); else if (!bo.antal && !bo.bar) sag('Leta efter guldglittret och samla till boet'); else sag(''); };
  let takt = 1, tm: number[] = [], paus = 1.5, bra = 0; const steg = (dt: number) => { let k = dt; while (k > 0) { const s = Math.min(k, 1 / 60 + 1e-4); inp.update(s); skog.tick(s); spel.steg(s); spel.kamera(s); meny(s); djur.update(s); bo.tick(s, djur); gn.tick(s); k -= s; } shared.uTime.value = skog.tid; void takt; },
    rita = () => { djur.fit(spel.avst, 2 * Math.tan(cam.fov * Math.PI / 360) / r.domElement.height); r.render(scene, cam); };
  inp.onTap = () => spel.tryck(); inp.onFirst = () => { ljud.start(); }; for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, () => { if (igang) ljud.start(); }); document.addEventListener('visibilitychange', () => ljud.pause(document.hidden));
  let igang = false;
  // startbilden: ekorren tittar på dig. När man trycker glider kameran runt till ryggen
  let glid = 0; const mp = new THREE.Vector3(), mq = new THREE.Quaternion(), mm = new THREE.Matrix4(), mt = new THREE.Vector3(), sp = new THREE.Vector3(); const meny = (dt: number) => {
    if (igang) glid = Math.min(1, glid + dt / (lugn.matches ? .01 : 1.5)); if (glid >= 1) return; const f = spel.fram, a = Math.atan2(f.x, f.z) - .75, bred = cam.aspect > 1, e = djur.pos, d = bred ? .92 : .98; mp.set(e.x + Math.sin(a) * d, e.y + .16, e.z + Math.cos(a) * d); mt.set(e.x, e.y + (bred ? -.03 : -.06), e.z); mm.lookAt(mp, mt, cam.up); mq.setFromRotationMatrix(mm);
    const k = glid * glid * (3 - 2 * glid), v = Math.sin(k * Math.PI) * .5; cam.position.lerpVectors(mp, sp.copy(cam.position), k); cam.position.addScaledVector(sp.set(Math.sin(a + 1.4), .3, Math.cos(a + 1.4)), v); cam.quaternion.copy(mq.slerp(cam.quaternion, k)); if (glid) { mm.lookAt(cam.position, mt.lerp(sp.copy(e).setY(e.y + .2), k), cam.up); cam.quaternion.slerp(mq.setFromRotationMatrix(mm), Math.sin(k * Math.PI)); } djur.look = glid < .3 && !(skog.tid % 7 > 5) ? mp : null; cam.updateMatrixWorld(); shared.uCam.value.copy(cam.position); spel.avst = cam.position.distanceTo(e); };
  const borja = () => { if (igang) return; igang = true; ljud.start(); document.body.classList.add('igang'); inp.open = true; }; $('spela').addEventListener('click', borja); $('ljud').addEventListener('click', () => { const m = document.body.classList.toggle('tyst'); ljud.quiet(m); $('ljud').setAttribute('aria-label', m ? 'Sätt på ljudet' : 'Stäng av ljudet'); });
  await r.compileAsync(scene, cam); steg(1 / 60); rita(); document.body.classList.add('klar');
  if (prov) { inp.open = true; if (!q.has('meny') && !q.has('spela')) { igang = true; glid = 1; } Object.assign(window, { prov: { bo, visa, spel, skog, inp, cam, djur, steg, rita, scene, r, shared, borja, hjalp, THREE } }); if (!q.has('spela')) return; }
  let sist = 0; r.setAnimationLoop(t => { const raw = (t - sist) / 1000; sist = t; if (document.hidden || raw > .5) return; const dt = Math.min(raw, .05); steg(dt); if (igang) hjalp(dt); visa(); ljud.update(dt, spel.lage === 'luft' ? 26 : 2, 999, 0, 0); rita();
    if ((paus -= raw) > 0) { tm = []; return; } tm.push(raw); if (tm.length < 40) return; const s = tm.sort((a, b) => a - b), med = s[20], p = s[36]; tm = []; if (med > 1 / 52 || p > 1 / 34) { bra = 0; if (niva) { tak = Math.max(1, niva - 1); niva = Math.max(0, niva - (med > 1 / 33 ? 2 : 1)); kval(); paus = .8; } } else if (med < 1 / 57 && ++bra > 6 && niva < tak) { niva++; bra = 0; kval(); paus = 1.5; } });
}
main().catch(e => { console.error(e); $('fel').hidden = false; });
