import * as THREE from 'three';
import '../skog/skog.css';
import './bjorn.css';
import { load } from '../data';
import { Flora } from '../flora';
import { Input } from '../input';
import { bild, direkt } from '../jamn';
import { Prat } from '../prat';
import { makeSky } from '../sky';
import { brus, Sound } from '../sound';
import { Terrain } from '../terrain';
import { Bjorn } from './bjorn';
import { FIL, ORD } from './ord';
import { Ris } from './ris';
import { Skog, skogsbild } from './skog';
import { Spel } from './spel';
import { Yr } from './yr';

/* Provbiten: en höstdag som brunbjörn på det riktiga Sonfjället. Samma motor som fjället, egen karta. */
const q = new URLSearchParams(location.search), prov = q.has('prov'), $ = (i: string) => document.getElementById(i)!;
const AZ = THREE.MathUtils.degToRad(255), EL = THREE.MathUtils.degToRad(19), sun = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));
/* upplösning, mark, gräs, skog långt bort, ris, pälslager */
const STEG: number[][] = [[.62, 480, .12, .30, .30, 8], [.75, 540, .2, .42, .42, 10], [1, 600, .32, .55, .6, 12], [1.25, 660, .5, .75, .8, 14], [1.5, 740, .7, .9, 1, 15], [1.8, 820, .9, 1, 1, 16], [2, 880, 1, 1, 1, 16]];

async function main() {
  const canvas = $('skog') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0xc99a82);
  const [{ land, shared }, img] = await Promise.all([load(r, sun, false, 'bjorn-data/'), skogsbild()]); await bild(); const lugn = matchMedia('(prefers-reduced-motion: reduce)');
  const terr = new Terrain(land, shared), flora = new Flora(shared); flora.baraGras = true; const skog = new Skog(r, shared, land, img); await bild(); const djur = new Bjorn(shared, land); await bild(); const ris = new Ris(shared, land), yr = new Yr(shared, land), scene = new THREE.Scene(); scene.add(terr.mesh, makeSky(shared), flora.group, skog.group, djur.group, ris.group, yr.group);
  const cam = new THREE.PerspectiveCamera(55, 1, .15, 60000), inp = new Input(canvas), ljud = new Sound(); direkt(brus()); const spel = new Spel(land, shared, terr, djur, skog, ris, yr, cam, inp, ljud, scene, () => lugn.matches), rost = new Prat(ljud, $('ord'), $('las'), ORD, FIL, () => ljud.brumma());
  let niva = matchMedia('(pointer: coarse)').matches ? 3 : 5, tak = 6; const storlek = () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 62 : 52; cam.updateProjectionMatrix(); shared.uPx.value = r.domElement.height; }, kval = () => { const [d, m, g, s, b, l] = STEG[niva]; r.setPixelRatio(prov ? Number(q.get('dpr') ?? 1) : Math.min(d, Math.max(1, devicePixelRatio) * Math.min(1, d))); terr.range = m; flora.density = g; skog.mangd = s; ris.mangd = b; djur.detail(l); storlek(); }; addEventListener('resize', storlek); kval();
  // sex hinkar som fylls med blåbär
  const H = $('hinkar'); H.innerHTML = Array.from({ length: 6 }, (_, i) => `<svg viewBox="0 0 32 32"><defs><clipPath id="h${i}"><path d="M6 12h20l-2.500 15.500h-15z"/></clipPath></defs><path d="M7 12a9 9 0 0 1 18 0" fill="none" stroke="#1f3f22" stroke-width="2.400"/><path d="M6 12h20l-2.500 15.500h-15z" fill="#fffaf0"/><g clip-path="url(#h${i})"><g class="b"><rect x="4" y="13" width="24" height="16" fill="#3f55b5"/><circle cx="9" cy="13.500" r="3.200" fill="#3f55b5"/><circle cx="14.500" cy="12.800" r="3.200" fill="#5468c9"/><circle cx="20" cy="13.300" r="3.200" fill="#3f55b5"/><circle cx="24.500" cy="13.200" r="2.800" fill="#5468c9"/></g></g><path d="M6 12h20l-2.500 15.500h-15z" fill="none" stroke="#1f3f22" stroke-width="2.600" stroke-linejoin="round"/></svg>`).join('');
  const niv = [...H.querySelectorAll<SVGElement>('.b')]; let visat = -1; const hinkar = () => { const f = spel.ater ? 1 - spel.ater.kvar : 0, t = Math.round((spel.hinkar + f) * 20) / 20; if (t === visat) return; visat = t; niv.forEach((e, i) => { e.style.transform = `translateY(${(1 - Math.min(1, Math.max(0, t - i))) * 17}px)`; }); H.setAttribute('aria-label', `Fyllda hinkar: ${spel.hinkar} av 6`); };
  // en rad hjälp i taget, bara tills man har gjort det
  const hj = $('hjalp'), dator = matchMedia('(pointer: fine)').matches, gjort = new Set<string>(); let nu = '', vant = 0, gatt = 0, vilse = 0; const sag = (s: string) => { if (s === nu) return; nu = s; hj.classList.remove('syns'); setTimeout(() => { if (s === nu && s) { hj.textContent = s; hj.classList.add('syns'); } }, 180); };
  spel.ny = h => { gjort.add(h); if (h === 'ater') vilse = 0; if (h === 'hink') { const n = spel.hinkar; if (n === 1) rost.sag('b_hink'); else if (n === 4) rost.sag('b_skygg'); else { sag(n === 5 ? 'En hink kvar!' : `${n === 2 ? 'Två' : 'Tre'} hinkar!`); vant = 2; } } if (h === 'res' && spel.rest === 1) rost.sag('b_res'); if (h === 'myra') { rost.tyst(); rost.sag('b_myra'); } if (h === 'klart') { rost.tyst(); rost.sag('b_klart'); } if (h === 'ide') { sag(''); rost.tyst(); } };
  const m0 = new THREE.Vector3(), hjalp = (dt: number) => {
    if (djur.v > .3) gatt += dt; if (spel.lage !== 'ga') { sag(''); return; } vilse += dt; if ((vant -= dt) > 0) return; const m = spel.mal(m0), d = m ? Math.hypot(m.x - djur.pos.x, m.z - djur.pos.z) : 99;
    if (rost.nu && !(spel.hinkar === 0 && d < 4)) sag(''); else if (spel.resT > 0) sag(''); else if (gatt < 1.2) sag(dator ? 'Gå med piltangenterna' : 'Dra med tummen för att gå'); else if (spel.hinkar < 6 && d < 3.6 && !gjort.has('hink')) sag(spel.ater ? '' : dator ? 'Släpp för att äta' : 'Släpp tummen för att äta'); else if (spel.hinkar < 6 && spel.hinkar > 0 && spel.rest === 0 && !spel.ater) sag(dator ? 'Tryck på mellanslag och vädra efter bär' : 'Tryck och vädra efter bär'); else if (vilse > 45 && d > 12) sag(dator ? 'Tryck på mellanslag, nosen hittar vägen' : 'Tryck, så hittar nosen vägen'); else sag('');
  };
  // pilen vid kanten när målet är utanför bilden
  const pil = $('pil'), pv = new THREE.Vector3(), visa = () => { const m = igang ? spel.mal(pv) : null; let ut = false; if (m && gatt > 1.2 && !spel.ater) { pv.applyMatrix4(cam.matrixWorldInverse); const bak = pv.z > -.1; pv.applyMatrix4(cam.projectionMatrix); let x = pv.x, y = pv.y; if (bak) { x = -x; y = -1; } ut = bak || Math.abs(x) > .92; if (ut) { const a = Math.atan2(y * innerHeight, x * innerWidth), hx = innerWidth / 2 - 40, hy = innerHeight / 2 - 110, k = Math.min(hx / Math.max(1e-3, Math.abs(Math.cos(a))), hy / Math.max(1e-3, Math.abs(Math.sin(a)))); pil.style.transform = `translate(${(innerWidth / 2 + Math.cos(a) * k).toFixed(1)}px,${(innerHeight / 2 - Math.sin(a) * k).toFixed(1)}px)`; (pil.firstElementChild as SVGElement).style.transform = `rotate(${(-a).toFixed(3)}rad)`; } } pil.classList.toggle('syns', ut); pil.classList.toggle('hem', spel.hinkar >= 6); };
  let igang = false, tid = 0, glid = 0; const fp = new THREE.Vector3(), fq = new THREE.Quaternion(), prata = (dt: number) => { if (spel.film && spel.idT > 3.6) rost.sag('b_ide'); rost.update(dt, igang, spel.stilla > .3 || spel.film); djur.prat = djur.ata > .5 ? 0 : rost.mun; if (spel.film && rost.sagda.has('b_ide') && !rost.upptagen && spel.idT > 5) spel.sover = true; if (spel.slutT > 3.2 && $('slut').hidden) { $('slut').hidden = false; void $('slut').offsetWidth; $('slut').classList.add('syns'); } };
  const steg = (dt: number) => { let k = dt; while (k > 1e-5) { const s = Math.min(k, 1 / 60 + 1e-4); tid += s; inp.update(s); spel.tick(s, tid); djur.update(s); prata(s); k -= s; } shared.uTime.value = lugn.matches ? tid * .4 : tid; spel.kamera(dt); if (igang && glid < 1) { glid = Math.min(1, glid + dt / (lugn.matches ? .01 : 1.8)); const e = glid * glid * (3 - 2 * glid); fp.lerp(cam.position, 0); cam.position.lerpVectors(fp, cam.position, e); const a = Math.sin(e * Math.PI) * 1.6; cam.position.x += Math.cos(djur.yaw) * a; cam.position.z -= Math.sin(djur.yaw) * a; cam.position.y = Math.max(cam.position.y, land.ground(cam.position.x, cam.position.z) + .7); m0.set(djur.pos.x, djur.pos.y + .75, djur.pos.z); fq.copy(cam.quaternion); cam.lookAt(m0); cam.quaternion.slerp(fq, e * e); cam.updateMatrixWorld(); shared.uCam.value.copy(cam.position); } hinkar(); },
    rita = () => { terr.update(cam); flora.update(3, .86); djur.fit(spel.avst, 2 * Math.tan(cam.fov * Math.PI / 360) / r.domElement.height); r.render(scene, cam); };
  inp.onTap = () => spel.tryck(); inp.onFirst = () => { ljud.start(); rost.hamta(); }; for (const e of ['pointerup', 'touchend', 'keydown']) addEventListener(e, () => { if (igang) ljud.start(); }); document.addEventListener('visibilitychange', () => ljud.pause(document.hidden));
  const borja = () => { if (igang) return; fp.copy(cam.position); igang = true; ljud.start(); rost.hamta(); rost.sag('b_hej'); document.body.classList.add('igang'); djur.look = null; spel.borja(); spel.kamera(0, true); inp.open = true; }; $('spela').addEventListener('click', borja); $('igen').addEventListener('click', () => location.reload()); $('ljud').addEventListener('click', () => { const m = document.body.classList.toggle('tyst'); ljud.quiet(m); $('ljud').setAttribute('aria-label', m ? 'Sätt på ljudet' : 'Stäng av ljudet'); });
  spel.tick(1 / 60, 0); for (let i = 0; i < 40; i++) djur.update(1 / 60); spel.kamera(0, true); await r.compileAsync(scene, cam); steg(1 / 60); rita(); document.body.classList.add('klar');
  if (prov) { Object.assign(window, { prov: { spel, rost, skog, ris, yr, flora, terr, land, inp, cam, djur, steg, rita, visa, hjalp, borja, scene, r, shared, THREE, tid: () => tid } }); if (!q.has('spela')) return; }
  let sist = 0, tm: number[] = [], paus = 1.5, bra = 0; r.setAnimationLoop(t => { const raw = (t - sist) / 1000; sist = t; if (document.hidden || raw > .5) return; const dt = Math.min(raw, .05); steg(dt); if (igang) hjalp(dt); visa(); ljud.update(dt, 5 + djur.v, 60, 0, djur.pos.y); rita();
    if ((paus -= raw) > 0) { tm = []; return; } tm.push(raw); if (tm.length < 40) return; const s = tm.sort((a, b) => a - b), med = s[20], p = s[36]; tm = []; if (med > 1 / 52 || p > 1 / 34) { bra = 0; if (niva) { tak = Math.max(1, niva - 1); niva = Math.max(0, niva - (med > 1 / 33 ? 2 : 1)); kval(); paus = .8; } } else if (med < 1 / 57 && ++bra > 6 && niva < tak) { niva++; bra = 0; kval(); paus = 1.5; } });
}
main().catch(e => { console.error(e); $('fel').hidden = false; });
