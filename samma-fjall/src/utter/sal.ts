import * as THREE from 'three';
import type { Shared } from '../data';
import { COMMON } from '../glsl';
import { direkt } from '../jamn';
import { BONES, Build, type Cone, furMat, skinMat, type V3 } from '../rav';
import { LJUS, mix, ss } from './ljus';

/* Gråsälen som tittar upp: långt, rakt nosparti, stora mörka ögon och våt, fläckig päls. Bara huvudet och halsen syns. */
export class Sal {
  group = new THREE.Group(); private m = Array.from({ length: BONES }, () => new THREE.Matrix4());
  constructor(shared: Shared) {
    const C: Cone[] = [[[0, .30, .02], [0, .31, -.05], .098, .088, 0, .05], [[0, .285, -.09], [0, .272, -.205], .066, .050, 0, .05], [[0, .30, .03], [0, .10, .12], .100, .150, 0, .08], [[0, .10, .12], [0, -.12, .20], .150, .190, 0, .08], [[-.022, .262, -.205], [-.020, .262, -.190], .036, .036, 0, .02], [[.022, .262, -.205], [.020, .262, -.190], .036, .036, 0, .02]], B = new Build();
    direkt(B.skin(C, .0165, (p, n) => { const f = Math.sin(p[0] * 61 + p[2] * 40) * Math.sin(p[1] * 52 - p[2] * 33), ax = Math.abs(p[0]), e = Math.hypot(ax - .066, p[1] - .322, p[2] + .098); let c: V3 = [.150, .150, .155]; const k = ss(.35, .7, f), l = ss(.1, -.7, n[1]) * .6; c = c.map((v, i) => mix(mix(v, [.33, .33, .32][i], l), .045, k * .8)) as V3; const o = ss(.034, .022, e); return { c: c.map(v => v * (1 - o * .7)) as V3, len: .0045 * ss(.022, .034, e) + .0004, d: [0, -.3, 1] }; }));
    for (const s of [-1, 1]) { const e: V3 = [.0665 * s, .322, -.098], f = new THREE.Vector3(s * .72, .22, -.66).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er); B.grid(18, 8, (u, v) => { const a = u * 6.2832, b = v * 1.5, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([e[0] + n.x * .0225, e[1] + n.y * .0225, e[2] + n.z * .0225], [n.x, n.y, n.z], [.022, .014, .010], [0], [1], 0, [Math.sin(b) * Math.cos(a) * .7, Math.sin(b) * Math.sin(a) * .7, 0], 1); }, false); B.ball([.013 * s, .285, -.250], [.0052, .0085, .0060], () => [.006, .005, .005], 0, 0, 2, 10, 8);
      for (let i = 0; i < 8; i++) { const o: V3 = [s * (.044 + (i % 3) * .004), .262 - Math.floor(i / 3) * .009, -.222 + (i % 3) * .012], v: number[] = [], l = .085 + (i * 5 % 4) * .01; for (let k = 0; k < 3; k++) { const u = k / 2; for (const w of [-1, 1]) v.push(B.vert([o[0] + s * l * u * .9, o[1] - u * u * .045 + w * .0011 * (1 - u * .8), o[2] - l * u * .22], [0, 1, 0], [.9, .85, .75], [0], [1], 0, [0, 0, 1])); } for (let k = 0; k < 2; k++) { const q = k * 2; B.tri(v[q], v[q + 1], v[q + 2], false); B.tri(v[q + 1], v[q + 3], v[q + 2], false); } } }
    const uni: Shared = { ...shared, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: 8 }, uBlink: { value: 0 }, uLock: { value: new THREE.Vector3(.05, .05, .055) }, uCoat: { value: new THREE.Vector4() }, uSnow: { value: 0 }, uFq: { value: .55 }, uFar: { value: .5 }, uInne: { value: 0 }, uLong: { value: 1 }, uDw: { value: 0 } }; this.uni = uni;
    const byt = (m: THREE.ShaderMaterial) => { m.vertexShader = m.vertexShader.replace(COMMON, LJUS); m.fragmentShader = m.fragmentShader.replace(COMMON, LJUS).replace('finish(haze(c,vW))', 'finish(dis(c,vW))'); return m; }, s = B.geo(B.ix), f = B.geo(B.fur), fg = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(f.attributes)) fg.setAttribute(k, a as THREE.BufferAttribute); fg.setIndex(f.index); fg.instanceCount = 8;
    for (const o of [new THREE.Mesh(s, byt(skinMat(uni))), new THREE.Mesh(fg, byt(furMat(uni)))]) { o.frustumCulled = false; o.renderOrder = 3; this.group.add(o); } this.group.visible = false; this.group.scale.setScalar(1.15);
  }
  private uni: Shared; private u = 0; private y = 0;
  tick(dt: number, uppe: boolean, t: number, mot: THREE.Vector3) { this.u += ((uppe ? 1 : 0) - this.u) * (1 - Math.exp(-1.9 * dt)); this.group.visible = this.u > .02; const p = this.group.position; p.y = -.62 + this.u * .47 + Math.sin(t * 1.4) * .018; const a = Math.atan2(-(mot.x - p.x), -(mot.z - p.z)) + Math.sin(t * .55) * .35; this.y += Math.atan2(Math.sin(a - this.y), Math.cos(a - this.y)) * (1 - Math.exp(-2.5 * dt)); this.group.rotation.set(Math.sin(t * .8) * .05, this.y, 0); const b = t % 3.4; this.uni.uBlink.value = b < .22 ? Math.sin(Math.PI * b / .22) : 0; }
}
