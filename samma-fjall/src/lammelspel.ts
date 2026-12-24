import * as THREE from 'three';
import { brus } from './sound';
import type { Pose } from './eagle';
import { STUM, Voice, hort, type Line } from './voice';
import { Fox, form as ravform } from './rav';
import { Lemming, form } from './lammel';
import { bild, jamn } from './jamn';
import { HAL, HEM, MOSSA, RAV, STRA, bygg, type Ang } from './ang';
import { Bohal } from './bohal';
import { Puff } from './sno';
import { Shape } from './props';
import { COMMON, FRAG } from './glsl';
import type { Spel, Varld } from './varld';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type P2 = [number, number]; type XZ = { x: number; z: number };
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a: XZ, b: XZ) => Math.atan2(-(b.x - a.x), -(b.z - a.z)), away = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);

/** Det lämmeln gör just nu. */
type Act = 'vila' | 'ut' | 'mums' | 'vidare' | 'lyssna' | 'rav' | 'skrik' | 'gras' | 'plock' | 'hem' | 'fly' | 'duck' | 'ner' | 'bo' | 'upp' | 'fri' | 'gomd';

/** Så långt in i repliken om vinterregnet som isen börjar växa i boet. */
const IS = 2.7;
/** Lämmelns berättelse. */
export async function lammel(v: Varld): Promise<Spel> {
  const { r, land, shared, scene, camera, terrain, flora, eagle, sound, input, calm, quality, text, test } = v, canvas = r.domElement, grupp = new THREE.Group();
  const ang = await v.en('ang', async () => { await jamn(form(1)); return jamn(bygg(shared, land)); }), O = ang.O, puff = new Puff(shared); let vit = 0, bo!: Bohal, rav!: Fox; await jamn(brus());
  const L = new Lemming(shared, (x, z) => inne ? bo.golv(x, z) : ang.mark(x, z)), P = L.pos;
  grupp.visible = false; scene.add(grupp); grupp.add(ang.group, puff.mesh, L.group); const ute: THREE.Object3D[] = [...v.ute, ang.group];
  const w = (p: P2, o = new THREE.Vector3()) => { o.set(O.x + p[0], 0, O.z + p[1]); o.y = ang.mark(o.x, o.z); return o; }, lx = (v: XZ): P2 => [v.x - O.x, v.z - O.z];
  const UD = [3, 4, 4, 5, 6, 7, 8]; let level = -1, ungar: Lemming[] = [], hemma = false;
  /** Räven, boet och ungarna behövs först längre fram. De byggs lite i taget medan menyn syns. */
  const resten = async () => {
    await jamn(form(1.6), 8, true); await jamn(ravform(), 8, true); bo = await v.en('bohal', async () => { const b = new Bohal(shared, O); await jamn(b.bygg(), 6); return b; }); rav = new Fox(shared, land, 'vuxen', 12); rav.floor = ang.mark; await bild();
    ungar = Array.from({ length: 5 }, (_, i) => { const f = new Lemming(shared, bo.golv, .175 + (i % 3) * .012, 7, true), a = i * 1.32 + .5; bo.put(f.pos, bo.skal[0] + Math.cos(a) * .040, bo.skal[1] + Math.sin(a) * .036); f.yaw = toward(f.pos, bo.put(new THREE.Vector3(), .2, .02)) + (i - 2) * .22; f.inne = 1; grupp.add(f.group); return f; }); for (const f of ungar) f.group.visible = false; for (const f of ungar) { f.group.visible = false; f.detail(UD[Math.max(0, level)]); }
    grupp.add(rav.group, bo.group); rav.group.visible = bo.group.visible = false; hemma = true;
  };

  // strået som bärs hem, och tussen som äts
  const strageo = (() => { const S = new Shape(); for (let i = 0; i < 16; i++) { const a = (i / 15 - .5) * .012, s = i % 2 ? 1 : -1; let p = new THREE.Vector3(-.052 - (i % 4) * .006, Math.sin(i * 2.1) * .006 - .010, a + Math.cos(i * 1.7) * .006); for (let k = 0; k < 4; k++) { const x = -.052 + (k + 1) / 4 * (.104 + (i % 3) * .008), n = new THREE.Vector3(x, Math.sin(i * 2.1 + k) * .003 + (1 - (x / .06) ** 2) * .002 - (Math.abs(x) > .03 ? .008 : 0), a + s * Math.abs(x) * .08); S.stick(p, n, .0008, i % 3 ? [.55, .40, .15] : [.30, .32, .075]); p = n; } } return S.geo(); })();
  const tussgeo = (() => { const S = new Shape(); for (let i = 0; i < 26; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * ((i + .5) / 26)), d = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); S.stick(new THREE.Vector3(), d.multiplyScalar(.011 + (i % 3) * .002), .0013, [.17, .26, .040]); } return S.geo(); })();
  const smatt = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...shared, uI: { value: 0 } }, vertexShader: COMMON + 'attribute vec3 aC; varying vec3 vC, vN; void main(){ vC = aC; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FRAG + COMMON + 'uniform float uI; varying vec3 vC, vN; void main(){ float d = abs(dot(normalize(vN),uSun))*.7+.3; gl_FragColor = vec4(finish(vC*(SUNC*d*mix(1.,.35,uI)+skyAmb(.7))),1.); }' });
  const bunt = new THREE.Mesh(strageo, smatt), tuss = new THREE.Mesh(tussgeo, smatt); for (const m of [bunt, tuss]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; grupp.add(m); }

  // --- berättelsen
  const sr = $('rost'), voice = new Voice(() => sound.voiceOut(), t => { sr.textContent = t; }, k => k.startsWith('l_')); let queue: Line[] = [], gap = 0;
  let act: Act = 'vila', tA = 0, time = 40, yv = 0, vel = 0, idle = 9, inne = false, carrying = false, told = false, sagt = false, visits = 0, missar = 0, chew = 0, hopp = false, slow = 1, mat = 0, skrek = 0, hal = 0, rakna = 0, bosagt = false, gnagT = 0, matA: P2 = MOSSA, pipT = 0, radd = 0;
  const tmp = new THREE.Vector3(), t2 = new THREE.Vector3(), base = new THREE.Vector3(), Hw = HAL.map(h => w(h.at)), utv = (i: number, d: number, o = new THREE.Vector3()) => w([HAL[i].at[0] + HAL[i].ut[0] * d, HAL[i].at[1] + HAL[i].ut[1] * d], o);
  const go = (a: Act) => { act = a; tA = 0; document.body.classList.toggle('lyfthjalp', a === 'rav'); }, say = (l: Line) => voice.play(l);
  const narmast = () => { let b = 0, d = 1e9; HAL.forEach((h, i) => { const e = ang.langd(...lx(P), h.at); if (e < d) { d = e; b = i; } }); return b; };
  /** Målet just nu, i ängens mått. */
  const goal = (): P2 | null => act === 'ut' ? matA : act === 'vidare' ? RAV : act === 'gras' ? STRA : act === 'hem' || act === 'fly' && (!visits || rakna > 2) ? HEM : act === 'fly' ? HAL[narmast()].at : act === 'fri' ? matA : null;
  const start = () => { go('ut'); if (!told) { told = true; say('l_ut'); } };
  const nyMat = () => { mat++; matA = ang.MAT[mat % ang.MAT.length]; };
  const skrik = () => { if (pipT > 0) return; pipT = .75; sound.skrik(); L.shake = calm.matches ? 0 : .6; };
  const onTap = () => { if (act === 'rav') { skrik(); go('skrik'); } else if (['ut', 'vidare', 'gras', 'fri', 'hem', 'bo'].includes(act)) skrik(); };

  // --- örnen: skuggan först, sedan vingarna
  const EP: Pose = { flap: 0, amp: .04, fold: .06, turn: 0, lookYaw: 0, lookPitch: -.5, tail: .2, load: 1, time: 0, stand: 0, wing: 0, legs: 0, step: 0, walk: 0, crouch: 0, mouth: 0 };
  const E = { on: false, t: 0, x: 0, z: 0, h: 9, yaw: 0, a: 0, dyk: -1, styrka: 0, n: -1 }, F = ang.uni.uFag.value as THREE.Vector4, FD = ang.uni.uFagD.value as THREE.Vector2, me = ang.uni.uMe.value as THREE.Vector4;
  const orn = (dt: number) => {
    const jakt = act === 'fly' || act === 'duck'; if (jakt && !E.on) { E.on = true; E.t = 0; E.n = -1; E.a = yv; E.dyk = -1; }
    E.styrka = damp(E.styrka, E.on && (jakt || act === 'gomd' || act === 'ner') ? 1 : 0, jakt ? 6 : 1.6, dt); if (!E.on) { F.w = 0; me.z = 0; eagle.mesh.visible = false; return; } E.t += dt;
    let x: number, z: number, h: number;
    if (E.dyk >= 0) { // svepet: lågt över lämmeln och bort igen
      E.dyk += dt; const k = (E.dyk - 1.0) * 9.5; x = P.x - Math.sin(E.a) * k; z = P.z - Math.cos(E.a) * k; h = .62 + Math.abs(k) * (k < 0 ? .52 : .42) + k * k * .012; E.yaw = E.a; if (E.dyk > 3.2) { E.dyk = -1; E.t = 0; }
      me.z = calm.matches ? .25 : ss(.62, .98, E.dyk) * ss(2.4, 1.1, E.dyk);
    } else { // drar över gång på gång, bakifrån och fram, lägre för varje gång
      me.z = 0; const T = 3.1, n = Math.floor(E.t / T), k = (E.t - n * T - .75) * 5.2; if (n !== E.n) { E.n = n; E.a = (jakt ? yv : E.a) + [.16, -.24, .10, -.12][n % 4]; E.x = E.z = 0; }
      x = P.x - Math.sin(E.a) * k; z = P.z - Math.cos(E.a) * k; h = mix(9, 4.6, ss(0, 8, E.t)); E.yaw = E.a; if (E.t - dt < n * T + .2 && E.t >= n * T + .2) sound.svep(.3);
    }
    E.x = damp(E.x || x, x, E.dyk >= 0 ? 30 : 14, dt); E.z = damp(E.z || z, z, E.dyk >= 0 ? 30 : 14, dt); E.h = damp(E.h, h, E.dyk >= 0 ? 14 : 2, dt); // skuggan ligger under örnen, så att barnet förstår var den är
    F.set(E.x - O.x, E.z - O.z, E.dyk >= 0 ? 1.15 : 1.0, .94 * E.styrka); FD.set(-Math.sin(E.yaw), -Math.cos(E.yaw));
    eagle.mesh.visible = E.styrka > .05; eagle.mesh.position.set(E.x, ang.mark(P.x, P.z) + E.h, E.z); eagle.mesh.rotation.set(E.dyk >= 0 ? -(E.dyk < 1 ? .28 : -.30) : 0, E.yaw, E.dyk >= 0 ? 0 : -.06, 'YXZ'); EP.time = time; EP.flap = time * 5; EP.amp = E.dyk > .9 ? .5 : .05; EP.legs = E.dyk >= 0 ? ss(.2, .8, E.dyk) * ss(1.8, 1.3, E.dyk) : 0; eagle.pose(EP, 1);
    if (!jakt && E.styrka < .03) { E.on = false; E.x = E.z = 0; }
  };

  // --- rörelsen
  let slutT = 0, frost = 0, lugn = 0, vagT = 0, vag: P2[] | null = null, framfor: P2 | null = null;
  const control = (dt: number) => {
    const last = !['ut', 'vidare', 'gras', 'hem', 'fly', 'fri', 'lyssna'].includes(act) || act === 'ut' && tA < .3; let ix = last ? 0 : input.x, iy = last ? 0 : input.y, mag = Math.min(1, Math.hypot(ix, iy)); if (mag < .07) mag = 0; idle = mag ? 0 : idle + dt;
    if (act === 'ner' || act === 'upp') return; const g = goal(), fly = act === 'fly', fart = fly ? 1.75 : carrying ? 1.15 : 1.25;
    let want = mag ? cYaw - Math.atan2(ix, iy) : yv, speed = mag && act !== 'lyssna' ? (mag < .4 ? mix(.12, .5, mag / .4) : mix(.5, fart, (mag - .4) / .6)) : 0; const pl = lx(P);
    if (g && (vagT -= dt) < 0) { vagT = .12; vag = ang.vag(pl[0], pl[1], g, .24, 16); framfor = vag[Math.min(2, vag.length - 1)]; if (!voice.line && act === 'ut' && idle > 6) idle = 6; } if (!g) { vag = null; framfor = null; }
    // hjälp: benen följer stigen, mer ju längre det dröjer
    if (framfor && g) { const d = ang.langd(...pl, g), a = toward(P, { x: O.x + framfor[0], z: O.z + framfor[1] }), late = Math.max(ss(6, 22, tA), fly ? .55 : 0); if (mag) { const e = turn(a - want); if (Math.abs(e) < 1.9 + late * 1.2) want += e * mix(.55, .97, late) * (d < .25 ? .4 : 1); } else if (fly && missar > 1) { want = a; speed = 1.1; mag = .6; } if (act === 'fri' && !fly && tA < 1) want = mag ? want : yv; }
    
    const dy = turn(want - yv); yv += Math.max(-9, Math.min(9, dy * 10)) * dt * (mag ? 1 : 0); const tat = 1 - .6 * ss(.8, 2.3, Math.abs(dy)), gras = inne ? 1 : mix(1, .62, ss(.09, .30, ang.stig(...pl))); vel = damp(vel, speed * tat * gras, speed > vel ? 5 : 10, dt); if (vel < .01) vel = 0;
    P.x -= Math.sin(yv) * vel * dt; P.z -= Math.cos(yv) * vel * dt;
    if (inne) { bo.keep(P); for (const f of ungar) { const d = away(P, f.pos); if (d < .062 && d > 1e-4) { P.x += (P.x - f.pos.x) / d * (.062 - d); P.z += (P.z - f.pos.z) / d * (.062 - d); } } }
    else { for (const s of ang.sten) { const x = P.x - O.x - s.x, z = P.z - O.z - s.z, d = Math.hypot(x, z), m = s.r + .035; if (d < m && d > 1e-4) { P.x += x / d * (m - d); P.z += z / d * (m - d); } } const l = Math.hypot(P.x - O.x, P.z - O.z); if (l > 6.6) { P.x -= (P.x - O.x) / l * (l - 6.6); P.z -= (P.z - O.z) / l * (l - 6.6); } }
    L.yaw = yv; L.v = vel;
  };

  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .26s;background:#0d0705'; canvas.after(flash); let vantar = false;
  const blink = (g: () => void) => { if (vantar) return; if (test) return g(); vantar = true; flash.style.opacity = '1'; setTimeout(() => { g(); flash.style.transitionDuration = '.7s'; flash.style.opacity = '0'; vantar = false; setTimeout(() => { flash.style.transitionDuration = '.26s'; }, 720); }, 280); };
  const flytta = (v: boolean) => {
    inne = v; bo.group.visible = v; for (const f of ungar) f.group.visible = v; for (const o of ute) o.visible = !v; L.inne = v ? 1 : 0; smatt.uniforms.uI.value = v ? 1 : 0; r.setClearColor(v ? 0x0a0504 : 0xc99a82); if (v) { E.on = false; E.x = E.z = 0; E.styrka = 0; eagle.mesh.visible = false; F.w = 0; rav.group.visible = false; bo.put(P, .03, -.125); yv = Math.PI * .42; } else { utv(hal, -.02, P); yv = Math.atan2(-HAL[hal].ut[0], -HAL[hal].ut[1]); }
    L.yaw = yv; vel = 0; hopp = true; base.copy(P); cYaw = yv;
  };

  const story = (dt: number) => {
    voice.update(dt); text.update(dt, voice.line, voice.t); sound.duck(!!voice.line); const V = voice.line; tA += dt; pipT = Math.max(0, pipT - dt); L.mouth = Math.max(voice.mouth * (carrying ? .35 : .95), pipT > .1 ? .8 + .2 * Math.sin(time * 55) : 0); if (pipT <= 0) L.shake = 0; L.look = null; L.sit = 0; L.eat = 0; L.duck = 0; L.lift = 0; L.blund = 0;
    radd = damp(radd, act === 'fly' || act === 'duck' || act === 'gomd' ? 1 : act === 'rav' || act === 'lyssna' ? .8 : inne ? .85 : 0, 3, dt); sound.hush = radd; if (!V && queue.length && (gap -= dt) <= 0) { say(queue.shift()!); gap = .6; }
    const g = goal(), d = g ? ang.langd(...lx(P), g) : 9;
    if (act === 'vila') { L.sit = 1; L.look = camera.position; if (input.open && !told) { if (!sagt) { sagt = true; tA = 0; say('l_hej'); } else if (!V && tA > 1.5) start(); } }
    else if (act === 'ut' || act === 'fri') {
      if (idle > 1.6 && !V) { L.sit = Math.sin(time * .5) > -.3 ? 1 : 0; L.look = idle > 4 && Math.sin(time * .31) > 0 ? tmp.copy(P).add(t2.set(Math.sin(time) * .5, .5, Math.cos(time) * .5)) : null; }
      if (d < .17) { go('mums'); if (act as Act, rakna === 0) say('l_mat'); }
      if (act === 'fri') lugn += dt; if (act === 'fri' && lugn > 22 && tA > 1.5 && rakna > 0 && visits && Math.min(...HAL.map(h => ang.langd(...lx(P), h.at))) < 4.5) { missar = 0; lugn = 0; go('fly'); }
    } else if (act === 'mums') { // sitter upp och äter ur händerna
      L.sit = 1; L.eat = tA > .5 && tA < 4.6 ? 1 : 0; L.look = V && tA > 4.6 ? camera.position : null; chew = ss(4.6, .6, tA); if (L.eat && (gnagT -= dt) < 0) { gnagT = .13; sound.gnag(); }
      if (tA > 5 && !V) { rakna++; sound.chime(rakna); if (visits) { nyMat(); const keep = tA; go('fri'); void keep; } else { go('vidare'); } }
    } else if (act === 'vidare') { if (d < .75 && hemma) borjaLyssna(); }
    else if (act === 'lyssna') { if (V && STUM.has(V) && voice.t < 6.6 && (ordT -= dt) < 0) { ordT = .34; sound.pip(.3); } L.sit = 1; L.look = prassel(dt); const ratt = Math.abs(turn(toward(P, prP) - yv)); if (tA > 8.5) yv += turn(toward(P, prP) - yv) * Math.min(1, dt * 1.6); riktat = tA > 3.4 && ratt < .32 ? riktat + dt : 0;
      if (riktat > .7) { sound.chime(2); hort.nar('l_hor'); voice.stop(); uL.w = 0; go('rav'); vel = 0; say('l_rav'); sound.tass(false, 1); const p = lx(P), a = prA; w([p[0] + Math.cos(a) * .66, p[1] + Math.sin(a) * .66], tmp); t2.copy(tmp); rav.pos.copy(tmp).add(new THREE.Vector3(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5)); rav.yaw = toward(rav.pos, P); rav.group.visible = true; ravTill.copy(t2); } }
    else if (act === 'rav' || act === 'skrik') {
      yv += turn(toward(P, rav.pos) - yv) * Math.min(1, dt * 7); L.yaw = yv; rav.head(tmp); L.look = tmp;
      if (act === 'rav') { L.duck = tA < 2.6 ? .9 : .3; if (tA > 11 && !V) { skrik(); go('skrik'); } }
      else { L.sit = 1; L.shake = calm.matches || tA > 1.5 ? 0 : .5; if (tA > .7 && skrek < 1) { skrek++; pipT = 0; skrik(); } if (tA > 2.9 && !V && skrek < 2) { skrek = 2; say('l_ha'); } if (skrek === 2 && !voice.line && tA > 6) { go('gras'); } }
    } else if (act === 'gras') { if (d < .16) { go('plock'); say('l_gras'); } }
    else if (act === 'plock') { L.eat = tA < 1.6 ? .8 : 0; L.look = tA > 1.8 ? camera.position : null; if (tA > 1.2 && !carrying) { carrying = true; sound.chime(3); } if (tA > 1.8 && !V) go('hem'); }
    else if (act === 'hem') { if (tA > 1.6 && d < 6.4 || d < 4.6 || tA > 9) { missar = 0; lugn = 0; go('fly'); say('l_skugga'); } }
    else if (act === 'fly') {
      if (idle > .4 && vel < .1) { L.duck = .7; L.look = eagle.mesh.position; } if (d < .20) { hal = visits && rakna <= 2 ? narmast() : 0; go('ner'); }
      else if (tA > (missar ? 8 : 9.5) && !V) { go('duck'); E.dyk = 0; vel = 0; sound.svep(1); }
    } else if (act === 'duck') { L.duck = 1; L.blund = tA > .5 && tA < 1.4 ? 1 : 0; L.shake = calm.matches ? 0 : .12; if (tA > .8 && tA - dt <= .8) { sound.svep(1.2); puff.burst(P.x, P.y + .02, P.z, .12); } if (tA > 1.9) L.look = eagle.mesh.position; if (tA > 2.3) { missar++; go('fly'); if (missar === 1 && !visits) say('l_miss'); } }
    else if (act === 'ner') { // sista steget sköter lämmeln själv
      const to = tA < .5 && away(P, Hw[hal]) > .10 && facing() ? utv(hal, .10, tmp) : utv(hal, -.10, tmp), a = toward(P, to), l = away(P, to); yv += turn(a - yv) * Math.min(1, dt * 16); L.yaw = yv; vel = damp(vel, .8, 8, dt); L.v = vel; if (l > .015) { P.x -= Math.sin(yv) * Math.min(l, vel * dt); P.z -= Math.cos(yv) * Math.min(l, vel * dt); } L.lift = -.02 * ss(.05, -.05, inat());
      if (inat() < -.05 || tA > 2) { if (hal === 0 && !hemma) { /* boet är strax klart */ } else if (hal === 0) blink(() => { flytta(true); go('bo'); visits++; }); else { go('gomd'); } if (vantar) tA = 0; }
    } else if (act === 'gomd') { L.v = vel = 0; L.group.visible = tA > 2.6; utv(hal, tA > 2.6 ? mix(-.08, .06, ss(2.6, 3.8, tA)) : -.12, P); yv = Math.atan2(-HAL[hal].ut[0], -HAL[hal].ut[1]); L.yaw = yv; L.v = tA > 2.6 && tA < 3.8 ? .15 : 0; if (tA > 3) L.look = tmp.copy(P).add(t2.set(HAL[hal].ut[0], 1.2, HAL[hal].ut[1])); if (tA > 4.8) { sound.chime(rakna); go('fri'); cYaw = yv; } }
    else if (act === 'bo') {
      const forsta = visits === 1, [bx, bz] = bo.skal; if (tA < 2.4) { bo.put(tmp, bx - .058, bz - .092); const l = away(P, tmp); if (l > .02) { yv += turn(toward(P, tmp) - yv) * Math.min(1, dt * 9); vel = Math.min(.2, l * 4); P.x -= Math.sin(yv) * vel * dt; P.z -= Math.cos(yv) * vel * dt; L.v = vel; } }
      if (forsta && tA > .6 && !bosagt) { bosagt = true; say('l_inne'); queue = ['l_vinter', 'l_ar', 'l_hot', 'l_is', 'l_bra', 'l_slut']; gap = .8; }
      if (tA > 2.2 && carrying) { carrying = false; sound.krafs(0, .2); buntLigger = true; } if (V && V !== 'l_inne') { L.look = camera.position; yv += turn(toward(P, camera.position) + .45 - yv) * Math.min(1, dt * 3); L.yaw = yv; if (vel < .05) L.sit = .55; } else if (tA > 2) L.look = ungar[2].head(t2);
      const klar = !V && !queue.length && tA > (forsta ? 6 : 3); slutT = klar ? slutT + dt : 0; if (V === 'l_is' && voice.t > IS && !calm.matches) L.shake = .10;
    } else if (act === 'upp') { const k = ss(0, 1.1, tA); utv(0, mix(-.06, .16, k), P); L.v = k < 1 ? .3 : 0; if (tA > 1.3) { nyMat(); go('fri'); } }
    // räven
    if (rav?.group.visible) { rav.look = L.head(t2); rav.wag = 0; const l = away(rav.pos, ravTill); rav.crouch = .5; if (act === 'rav') { rav.v = l > .05 ? Math.min(1.1, .25 + l) : 0; rav.yaw += turn(toward(rav.pos, l > .25 ? ravTill : P) - rav.yaw) * Math.min(1, dt * 5); rav.nod = l < .3 ? .16 : 0; } else { const T = act === 'skrik' ? tA : 9; rav.nod = 0; if (T < 1.9) { rav.v = T < .55 ? -.5 : 0; rav.crouch = .1; rav.hear = P; } else { rav.look = null; rav.hear = null; rav.crouch = 0; const a = Math.atan2(rav.pos.x - P.x, rav.pos.z - P.z) + Math.PI; rav.yaw += turn(a - rav.yaw) * Math.min(1, dt * 3.2); rav.v = damp(rav.v, 2.4, 2, dt); } if (away(rav.pos, P) > 11) rav.group.visible = false; } rav.pos.x -= Math.sin(rav.yaw) * rav.v * dt; rav.pos.z -= Math.cos(rav.yaw) * rav.v * dt; rav.update(dt); }
    frost = damp(frost, inne && V === 'l_is' && voice.t > IS ? 1 : 0, V === 'l_is' ? .9 : .7, dt); if (bo) { bo.is.value = frost; const V2 = inne && voice.line; if (V2 === 'l_inne' || V2 === 'l_slut') vit = 0; else if (V2) vit = 1; bo.sno.value = damp(bo.sno.value, inne ? vit : 0, 1.1, dt); }
    me.set(P.x - O.x, P.z - O.z, me.z, L.group.visible ? 1 : 0);
    // det som bärs och äts
    bunt.visible = (carrying || buntLigger && inne) && L.group.visible; if (carrying) { bunt.matrix.copy(L.carry); S1(bunt.matrix); } else if (buntLigger) { bo.put(tmp, bo.skal[0] + .055, bo.skal[1] - .075, .028); bunt.matrix.makeRotationY(.7).setPosition(tmp); } tuss.visible = act === 'mums' && tA > .5 && chew > .05; if (tuss.visible) { tuss.matrix.copy(L.hands); S1(tuss.matrix, Math.sqrt(chew)); } bunt.matrixWorldNeedsUpdate = tuss.matrixWorldNeedsUpdate = true;
    for (const [i, f] of ungar.entries()) if (inne) { f.look = Math.sin(time * .8 + i * 2) > -.2 ? L.head(t2.clone()) : null; f.blund = !V && Math.sin(time * .23 + i) > .8 ? 1 : 0; f.sit = Math.max(0, Math.sin(time * .9 + i * 1.9)) * .25; f.mouth = Math.max(0, Math.sin(time * 3.1 + i * 2.2) - .82) * 4; if (f.mouth > .3 && Math.random() < dt * 1.5) sound.pip(voice.line ? .2 : .5); f.lit = bo.ljus(f.pos.x); f.update(dt); }
    { const d = Math.hypot(F.x - me.x, F.y - me.y); L.lit = inne ? bo.ljus(P.x) : 1 - .62 * F.w * ss(.95, .35, d); }
  };
  // --- lämmelns öron: räven hörs i gräset innan den syns. Stråna viker sig där ljudet kommer ifrån
  const uL = ang.uni.uLjud.value as THREE.Vector4, prP = new THREE.Vector3(); let prA = 0, prT = 0, riktat = 0, ordT = 0;
  const borjaLyssna = () => {
    go('lyssna'); vel = 0; riktat = 0; prT = .9; say('l_hor'); const p = lx(P), h = Math.atan2(-Math.cos(yv), -Math.sin(yv)), fri = (a: number) => { let m = 9; for (let r = .4; r < 2.3; r += .1) { const x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r; for (const s of ang.sten) m = Math.min(m, Math.hypot(x - s.x, z - s.z) - s.r); if (Math.hypot(x, z) > 6.2) m = 0; } return m; };
    prA = [1.15, -1.15, .95, -.95, 1.4, -1.4].map(o => h + o).find(a => fri(a) > .28) ?? Math.atan2(RAV[1] + .5 - p[1], RAV[0] + .3 - p[0]);
  };
  /** Stegen kommer närmare, ett i taget. */
  const prassel = (dt: number) => {
    const l = mix(2.9, 1.9, ss(0, 9, tA)), p = lx(P); w([p[0] + Math.cos(prA) * l, p[1] + Math.sin(prA) * l], prP); prP.y += .12;
    if ((prT -= dt) < 0) { prT = 1.5; uL.set(prP.x - O.x, prP.z - O.z, .05, 1); const o = turn(toward(P, prP) - cYaw); sound.prassel(-Math.sin(o) * .9, mix(.30, .5, ss(0, 9, tA))); }
    uL.z += dt * 2.3; uL.w = (calm.matches ? .35 : 1) * ss(3.4, 2.2, uL.z); return prP;
  };
  const S1 = (m: THREE.Matrix4, k = 1) => { const s = 1 / L.size * k; m.scale(t2.set(s, s, s)); }, inat = () => (P.x - Hw[hal].x) * HAL[hal].ut[0] + (P.z - Hw[hal].z) * HAL[hal].ut[1], facing = () => inat() < .08; const ravTill = new THREE.Vector3(); let buntLigger = false;
  L.onStep = () => { if (inne) return; sound.tass(false, .1 + vel * .3); };

  // --- kameran: en decimeter över marken
  let cYaw = 0, fov = 56, key0 = '', gr = 0, ease = 1, orbit = 0, cd = .34, ch = .10, sf = 50; const cp = new THREE.Vector3(), lk = new THREE.Vector3(), sp = new THREE.Vector3(), sl = new THREE.Vector3(), eye = new THREE.Vector3(), at = new THREE.Vector3();
  const om = (a: number, d: number, h: number, up: number) => { sp.set(P.x - Math.sin(a) * d, P.y + h, P.z - Math.cos(a) * d); sl.set(P.x, P.y + up, P.z); };
  const shot = (tall: boolean): string => {
    const k = tall ? 1.25 : 1, V = voice.line;
    if (inne) { const [bx, bz] = bo.skal, nar = V && V !== 'l_inne'; bo.put(sp, nar ? .115 : .135, nar ? .125 : .135, nar ? .085 : .115); bo.put(sl, bx + (nar ? .030 : .020), bz - .03, tall ? .050 : .036); if (nar) sl.lerp(L.head(tmp), .35); sf = tall ? 62 : 50; return nar ? 'prat' : 'bo'; }
    if (act === 'vila') { om(yv + .42 + orbit, .36 * k, .070, tall ? .040 : .050); sf = 46; return 'vila'; }
    if (act === 'lyssna' && tA < 1.8) { om(yv + .62, .40 * k, .062, tall ? .046 : .054); sf = 42; return 'oron'; } // ansiktet, när den stannar och lyssnar
    if (act === 'mums' || act === 'plock') { om(yv + .80 + orbit, .38 * k, .066, tall ? .048 : .056); sf = 44; return 'ansikte'; }
    if (act === 'rav' || act === 'skrik') { if (act === 'skrik' && skrek === 2) { om(yv + .55, .30 * k, .055, .045); sf = 46; return 'ha'; } const a = toward(P, rav.pos) + (tall ? .16 : .42); sp.set(P.x + Math.sin(a) * .34 * k, P.y + .055, P.z + Math.cos(a) * .34 * k); rav.head(sl); sl.lerp(tmp.copy(P).setY(P.y + .05), tall ? .36 : .42); sf = tall ? 62 : 52; return 'rav'; }
    if (act === 'duck') { om(E.a + .35, .40 * k, .050, tall ? .20 : .15); sf = tall ? 74 : 66; return 'duck'; }
    if (act === 'ner') { const u = HAL[hal].ut; sp.set(Hw[hal].x + u[0] * .42 * k - u[1] * .14, 0, Hw[hal].z + u[1] * .42 * k + u[0] * .14); sp.y = ang.mark(sp.x, sp.z) + .085; sl.copy(Hw[hal]); sl.y += .035; sf = 50; return 'ner'; }
    if (act === 'gomd' || act === 'upp') { const u = HAL[hal].ut; sp.set(Hw[hal].x + u[0] * .52 * k - u[1] * .10, 0, Hw[hal].z + u[1] * .52 * k + u[0] * .10); sp.y = ang.mark(sp.x, sp.z) + .065; sl.copy(Hw[hal]); sl.y += act === 'gomd' && tA < 2.4 ? .13 : .06; sf = 56; return 'gomd'; }
    return '';
  };
  const cam = (dt: number, snap0 = false) => {
    const snap = snap0 || hopp; hopp = false; const tall = camera.aspect < 1, soft = calm.matches, K = snap ? 1e6 : 1, fly = act === 'fly', fart = Math.min(1, vel / 1.5); orbit = soft ? 0 : Math.sin(time * .17) * .16;
    const g = goal(), back = Math.abs(turn(yv - cYaw)), sikte = vel < .08 && framfor && g ? toward(P, { x: O.x + framfor[0], z: O.z + framfor[1] }) : yv; if (act !== 'duck') cYaw += turn(sikte - cYaw) * (1 - Math.exp(-(act === 'lyssna' ? 2.2 : vel > .05 ? mix(1.4, 3.1, fart) * (back > 2.2 ? .35 : 1) : .9) * K * dt));
    const hor = act === 'lyssna'; cd = damp(cd, (hor ? .46 : .29 + fart * .07) * (tall ? 1.12 : 1), 3 * K, dt); ch = damp(ch, fly ? .135 : hor ? .235 : .165, 2 * K, dt); gr = damp(gr, P.y, 10 * K, dt); const sd = hor ? .05 : .155 * (1 - fart * .15); /* lite från sidan, så att huvudet syns */ cp.set(P.x + Math.sin(cYaw) * cd + Math.cos(cYaw) * sd, 0, P.z + Math.cos(cYaw) * cd - Math.sin(cYaw) * sd); cp.y = gr + ch; lk.set(P.x - Math.sin(cYaw) * .30, gr + (tall ? .045 : .062) + (fly ? .035 : 0), P.z - Math.cos(cYaw) * .30); let Fv = (tall ? 66 : 56) + (soft ? 0 : fart * 7 + (fly ? 5 : 0));
    const key = shot(tall); if (key) { cp.copy(sp); lk.copy(sl); Fv = sf * (tall ? 1.1 : 1); } if (key !== key0 || snap) { const j = snap || soft || camera.position.distanceTo(cp) > 1.6 || key === 'ha' || key === 'duck' || key === 'oron' || key0 === 'oron'; if (j) { eye.copy(cp); at.copy(lk); fov = Fv; } key0 = key; ease = j ? 1 : 0; }
    ease = Math.min(1, ease + dt * 1.1); const k = snap ? 1 : 1 - Math.exp(-(key ? mix(2.6, 6, ease) : mix(3, 17, ease * ease)) * dt); if (!key) { tmp.copy(P).sub(base); eye.add(tmp); at.add(tmp); } base.copy(P); eye.lerp(cp, k); at.lerp(lk, k); fov = damp(fov, Fv, 3 * K, dt);
    if (!key && !inne) { const x = eye.x - P.x, z = eye.z - P.z, d = Math.hypot(x, z); if (d < .24 && d > 1e-4) { eye.x += x / d * (.24 - d); eye.z += z / d * (.24 - d); } } // svänger runt djuret, aldrig genom det
    if (!inne) { const f = ang.mark(eye.x, eye.z) + .035; if (eye.y < f) eye.y = f; for (const s of ang.sten) { const x = eye.x - O.x - s.x, z = eye.z - O.z - s.z, d = Math.hypot(x, z), m = s.r + .05; if (d < m && d > 1e-4) { eye.x += x / d * (m - d); eye.z += z / d * (m - d); } } }
    camera.position.copy(eye); const runt = key || inne ? 0 : ss(-.1, -.75, ((eye.x - P.x) * Math.sin(cYaw) + (eye.z - P.z) * Math.cos(cYaw)) / Math.max(.01, Math.hypot(eye.x - P.x, eye.z - P.z)) - .8); tmp.copy(P); tmp.y += .05; camera.lookAt(tmp.lerp(at, 1 - runt)); /* på väg runt: titta på djuret */ if (!soft && !key) { camera.rotateZ(Math.max(-.05, Math.min(.05, turn(yv - cYaw) * -.04 * fart))); camera.position.y += Math.sin(time * 21) * .0012 * fart; } if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); if (key) cYaw = inne ? Math.atan2(-(at.x - eye.x), -(at.z - eye.z)) : act === 'ner' ? cYaw : cYaw;
  };

  const step = (dt: number) => { time += dt; input.update(dt); control(dt); story(dt); orn(dt); L.update(dt); };
  const draw = (dt: number, snap = false) => {
    v.ram(dt); cam(dt, snap); v.efter?.(dt); shared.uTime.value = time; (shared.uCam.value as THREE.Vector3).copy(camera.position); (ang.uni.uKam.value as THREE.Vector3).copy(camera.position).sub(O); const H = innerHeight * r.getPixelRatio(), pr = H / (2 * Math.tan(camera.fov / 114.6)), px = 1 / pr;
    if (level !== quality.level) { level = quality.level; flora.density *= .3; L.detail([7, 8, 10, 12, 14, 16, 18][level]); for (const f of ungar) f.detail(UD[level]); ang.detail([.0, .15, .3, .5, .7, .9, 1][level]); }
    L.fit(camera.position.distanceTo(P), px); for (const f of ungar) if (inne) f.fit(camera.position.distanceTo(f.pos), px); if (rav?.group.visible) rav.fit(camera.position.distanceTo(rav.pos), px);
    puff.update(dt * slow, pr); ang.fron(vag && !shot(camera.aspect < 1) ? vag : null, dt, pr); if (inne) bo.update(camera.position, pr); else { terrain.update(camera); flora.update(camera.position.y - land.height(camera.position.x, camera.position.z), 1); } r.render(scene, camera);
  };
  const in_ = () => {
    ang.uni.uLangt.value = 0; grupp.visible = L.group.visible = ang.group.visible = true; canvas.setAttribute('aria-label', 'Du är en fjällämmel vid Helags. Dra med tummen, eller använd piltangenterna, åt det håll du vill springa. Tryck till, eller tryck mellanslag, för att pipa.');
    camera.near = .025; input.onTap = onTap; voice.forbered('l_hej', 'l_ut'); utv(0, .15, P); yv = L.yaw = Math.atan2(-HAL[0].ut[0], -HAL[0].ut[1]); base.copy(P); cYaw = yv; level = -1; hopp = true;
  };
  await resten();
  if (test) {
    Object.assign(window, { prov: { r, v, L, rav, input, camera, quality, voice, ang, draw, sound, eagle, ungar, E, scen: scene, flora, terrain, land, say, get act() { return act; }, get goal() { const g = goal(); return g && { x: O.x + g[0], z: O.z + g[1] }; }, get fram() { return framfor && { x: O.x + framfor[0], z: O.z + framfor[1] }; }, get camYaw() { return cYaw; }, get lage() { const g = goal(); return { act, tA, inne, visits, missar, rakna, vel, d: g ? ang.langd(...lx(P), g) : -1, V: voice.line, p: lx(P), rop: r.info.render.calls, tri: r.info.render.triangles }; }, tap: () => input.onTap(), begin() { input.open = true; tA = 0; },
      till(a: string) { document.body.classList.add('igang'); told = sagt = true; voice.stop(); queue = []; if (inne) flytta(false); const s = (p: P2, b: Act) => { w(p, P); go(b); base.copy(P); vel = 0; vagT = 0; control(1e-4); cYaw = yv = framfor ? toward(P, { x: O.x + framfor[0], z: O.z + framfor[1] }) : yv; L.yaw = yv; }; if (a === 'ut') s([HEM[0] + .3, HEM[1] - .26], 'ut'); if (a === 'mossa') s([-.95, -1.75], 'ut'); if (a === 'rav') s([1.5, -2.35], 'vidare'); if (a === 'gras') s([3.7, 1.0], 'gras'); if (a === 'hem') { carrying = true; s(STRA, 'hem'); } if (a === 'bo') { carrying = true; visits = 1; flytta(true); go('bo'); } if (a === 'fri') { visits = 1; rakna = 1; nyMat(); s([HEM[0] + .3, HEM[1] - .26], 'fri'); } draw(1, true); },
      sim(s: number, x = 0, y = 0, rita = true) { input.open = input.used = true; for (let i = 0; i < s * 60; i++) { input.x = x; input.y = y; const u = input.update; input.update = () => {}; step(1 / 60); input.update = u; cam(1 / 60); } if (rita) draw(1 / 60); } } });
  }
  return {
    djur: 'lammel', grupp, in: in_, step, draw, ljud: dt => sound.update(dt, 4 + vel * 3, 60, 0, P.y), takt: () => slow, klar: () => slutT > 1.6 && !vantar, under: () => inne,
    begin() { tA = 0; voice.preload(); },
    mer() { slutT = 0; blink(() => { hal = 0; flytta(false); go('upp'); slutT = 0; if (visits === 1) say('l_fri'); }); },
    ut() { voice.stop(); if (inne) flytta(false); const u = HAL[0].ut; camera.position.set(Hw[0].x + u[0] * .46 - u[1] * .14, 0, Hw[0].z + u[1] * .46 + u[0] * .14); camera.position.y = ang.mark(camera.position.x, camera.position.z) + .085; camera.up.set(0, 1, 0); camera.lookAt(tmp.copy(Hw[0]).setY(Hw[0].y + .04)); camera.fov = 54; L.group.visible = puff.mesh.visible = bunt.visible = tuss.visible = rav.group.visible = false; ang.fron(null, 9, 1); me.set(0, 0, 0, 0); F.w = 0; },
    /** Ängen, så att den kan ses uppifrån under resan. */ ang,
  } as Spel & { ang: Ang };
}
