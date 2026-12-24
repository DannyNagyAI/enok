import * as THREE from 'three';
import type { Shared } from '../data';
import { Eagle, type Pose } from '../eagle';
import { bild } from '../jamn';
import { mat } from './ljus';
import { mix, ss, type Skog } from './skog';
import utsikt from '../../skog-data/utsikt.webp?url';

/* Högst upp i granen. Skogen breder ut sig, och långt borta ligger samma fjäll som i de andra delarna, ritat av riktiga höjddata (tools/baka_utsikt.py). */
/** Åt fjället, sett från gläntan. Solen står nitton grader till höger om det, som i verkligheten en sensommarkväll. */
export const FJALL = new THREE.Vector3(Math.cos(-1.9516), 0, Math.sin(-1.9516));

export class Topp {
  group = new THREE.Group(); redo = false; private orn?: Eagle; private bana?: THREE.CatmullRomCurve3; ornT = -1; ornPos = new THREE.Vector3(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private laddar = false; private flax = 0; private lut = 0; private kast = new THREE.Vector2();
  constructor(private skog: Skog, private uni: Shared) { this.group.visible = false; }
  /** Hämtas och byggs medan man samlar, så att det finns när man klättrar upp. */
  async ladda(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) {
    if (this.laddar) return; this.laddar = true;
    try {
      const b = await (await fetch(utsikt)).blob(); let im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); const mx = r.capabilities.maxTextureSize; if (im.width > mx) im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: mx, resizeHeight: im.height, resizeQuality: 'medium' });
      const t = new THREE.Texture(im as unknown as HTMLImageElement); t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; await bild(); r.initTexture(t); this.uni.tFjall.value = t; this.uni.uFjall.value = 1;
    } catch { /* utan bild blir det bara himmel */ }
    await bild(); this.hav(); await bild(); this.orn = new Eagle(this.uni); this.orn.mesh.visible = false; this.group.add(this.orn.mesh); scene.add(this.group); this.group.visible = true; this.orn.mesh.visible = true; await r.compileAsync(this.group, cam, scene); this.orn.mesh.visible = false; this.redo = true;
  }
  /** Skogen utanför gläntan, sedd ovanifrån: tusentals toppar som blir till dis. */
  private hav() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.lineCap = 'round';
    /* gran: våning på våning av hängande grenar, mörk inåt och ljus ytterst */ for (let n = 0; n < 17; n++) { const u = n / 16, y = mix(236, 12, Math.pow(u, .94)), w = mix(54, 5, Math.pow(u, .82)) * (.86 + R() * .28); for (let i = 0; i < 46; i++) { const v = R() * 2 - 1, l = w * (.45 + .55 * R()), k = Math.floor((60 + 120 * Math.abs(v)) * (.62 + .5 * u) * (.75 + .35 * R())); g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 3.1; g.beginPath(); g.moveTo(64 + v * l * .25, y - 9); g.quadraticCurveTo(64 + v * l * .7, y - 5, 64 + v * l, y + (6 + 11 * Math.abs(v)) * (1.1 - u * .7)); g.stroke(); } }
    /* tall: bar stam och en rund, gles krona */ g.strokeStyle = 'rgb(96,96,96)'; g.lineWidth = 6; g.beginPath(); g.moveTo(192, 256); g.lineTo(192, 60); g.stroke(); for (let n = 0; n < 15; n++) { const a = R() * 6.28, q = Math.sqrt(R()), cx = 192 + Math.cos(a) * q * 23, cy = 74 + Math.sin(a) * q * 58; for (let i = 0; i < 44; i++) { const b = R() * 6.28, l = 7 + R() * 14, k = Math.floor(82 + 78 * (.5 - Math.sin(b) * .5) + 40 * (1 - cy / 140)); g.strokeStyle = `rgb(${k},${k},${k})`; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(b) * l, cy + Math.sin(b) * l * .8); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const a: number[] = []; for (let i = 0; i < 5200; i++) { const w = R() * 6.2832, r = 70 + Math.pow(R(), 1.55) * 640, k = 1 + r / 520; a.push(Math.cos(w) * r, mix(3.5, -14, ss(70, 700, r)) + 2.6 * Math.sin(w * 7 + r * .02) * ss(90, 260, r), Math.sin(w) * r, (12 + R() * 8) * k, R() < .68 ? 0 : 1, R()); }
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const ib = new THREE.InstancedInterleavedBuffer(new Float32Array(a), 6); q.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 3, 0)); q.setAttribute('iS', new THREE.InterleavedBufferAttribute(ib, 3, 3)); q.instanceCount = a.length / 6; const uni = { ...this.uni, tTrad: { value: t } };
    const m = new THREE.Mesh(q, mat(uni, /* glsl */ `attribute vec3 iP, iS; varying vec2 vU; varying vec3 vW; varying float vT; void main(){ vec3 d = iP-uCam; d.y = 0.; d = normalize(d); vec3 x = vec3(-d.z,0.,d.x); vec3 w = iP+x*position.x*iS.x*.46+vec3(0.,position.y*iS.x,0.); vU = vec2((position.x*.98+.5+iS.y)*.5,position.y); vW = w; vT = iS.z; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`, /* glsl */ `uniform sampler2D tTrad; varying vec2 vU; varying vec3 vW; varying float vT; void main(){ vec4 t = texture2D(tTrad,vU,-.7); if (t.a < .35) discard; vec3 v = normalize(vW-uCam); float k = t.r/t.a, sd = max(dot(v,uSun),0.); vec3 c = mix(vec3(.030,.062,.036),vec3(.085,.110,.040),vT)*(.35+1.2*k); c = c*(SUNC*(.30+.55*k)*smoothstep(.35,1.,vU.y)+skyig(.8,1.)*1.2)+vec3(.20,.13,.03)*pow(sd,3.)*k*.6*vU.y; gl_FragColor = vec4(finish(dis(c,vW)),1.); }`, { side: THREE.DoubleSide })); m.frustumCulled = false; this.group.add(m);
    const e = new THREE.RingGeometry(66, 1500, 72, 14); e.rotateX(-Math.PI / 2); const pp = e.attributes.position; for (let i = 0; i < pp.count; i++) { const r = Math.hypot(pp.getX(i), pp.getZ(i)); pp.setY(i, mix(8.5, -4, ss(70, 700, r)) - Math.max(0, r - 700) * .02); } const mark = new THREE.Mesh(e, mat(this.uni, 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }', 'varying vec3 vW; void main(){ float a = texture2D(tNoise,vW.xz*.021).g, b = texture2D(tNoise,vW.xz*.11).b; vec3 c = mix(vec3(.012,.026,.017),vec3(.060,.085,.032),a*b*1.6); gl_FragColor = vec4(finish(dis(c*(SUNC*.35+skyig(.8,.8)),vW)),1.); }')); mark.frustumCulled = false; this.group.add(mark);
  }
  /** Örnen kommer in framför solen, så att skuggan stryker över ekorren, och glider bort mot fjället. */
  flyg(topp: THREE.Vector3) {
    if (!this.orn || this.ornT >= 0) return; const F = FJALL, H = new THREE.Vector3(-F.z, 0, F.x), P = (f: number, h: number, u: number) => topp.clone().addScaledVector(F, f).addScaledVector(H, h).add(new THREE.Vector3(0, u, 0)), sun = this.uni.uSun.value as THREE.Vector3;
    this.bana = new THREE.CatmullRomCurve3([P(3, 34, 9), P(10, 17, 6), topp.clone().addScaledVector(sun, 11.5), P(20, -.5, 3), P(33, -3.5, 1.9), P(62, -3.5, 2.6), P(130, 1, 7), P(260, 3, 15)], false, 'centripetal'); this.ornT = 0;
  }
  tick(dt: number, cam: THREE.Camera, lugn: boolean) {
    const t = this.skog.trad[this.skog.boGren.tr], S = this.skog, hog = ss(11.5, 19, cam.position.y - t.y); this.uni.uHog.value = hog; this.group.visible = this.redo && hog > .01;
    const k = lugn ? .22 : 1, T = S.tid; S.sv.set(Math.sin(T * 1.55) * .20 + Math.sin(T * .63 + 1) * .12, Math.sin(T * 1.31 + 2) * .15).multiplyScalar(k).add(this.kast); this.kast.multiplyScalar(Math.exp(-1.6 * dt));
    const o = this.uni.uOrn.value as THREE.Vector4; if (this.ornT < 0 || !this.bana || !this.orn) { o.w = 0; return; } const L = this.bana.getLength(), u = this.ornT / L; if (u >= 1) { this.orn.mesh.visible = false; o.w = 0; return; }
    this.ornT += dt * mix(10.5, 15, ss(.25, .8, u)); this.bana.getPointAt(Math.min(1, u), this.p); this.bana.getTangentAt(Math.min(1, u), this.q); this.ornPos.copy(this.p); const f = Math.atan2(-this.q.x, -this.q.z), e = this.orn.mesh; this.bana.getTangentAt(Math.min(1, u + .02), this.q); const sv = Math.atan2(Math.sin(Math.atan2(-this.q.x, -this.q.z) - f), Math.cos(Math.atan2(-this.q.x, -this.q.z) - f)); this.lut += (Math.max(-.75, Math.min(.75, sv * 3.4)) - this.lut) * (1 - Math.exp(-3 * dt));
    e.visible = true; e.position.copy(this.p); e.rotation.set(Math.asin(Math.max(-1, Math.min(1, this.q.y))) * .8, f, this.lut, 'YXZ'); const slag = ss(.36, .42, u) * ss(.60, .54, u); this.flax += dt * 9; const P: Pose = { flap: this.flax, amp: slag * .8, fold: 0, turn: -this.lut, lookYaw: this.lut * .5, lookPitch: 0, tail: this.lut * .4, load: .5, time: T, stand: 0, wing: 0, legs: 0, step: 0, walk: 0, crouch: 0, mouth: 0 }; this.orn.pose(P, 1); o.set(this.p.x, this.p.y, this.p.z, 1);
  }
  /** Något tungt landar eller hoppar: toppen svänger till. */
  knuff(x: number, z: number) { this.kast.x += x; this.kast.y += z; }
  /** Ligger ekorren i örnens skugga? */
  skugga(p: THREE.Vector3) { const o = this.uni.uOrn.value as THREE.Vector4; if (!o.w) return 0; const s = this.uni.uSun.value as THREE.Vector3; this.q.set(o.x - p.x, o.y - p.y, o.z - p.z); const t = this.q.dot(s); if (t < 0) return 0; return ss(1.5, .5, this.q.addScaledVector(s, -t).length()); }
}
