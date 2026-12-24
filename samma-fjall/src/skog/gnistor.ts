import * as THREE from 'three';
import type { Shared } from '../data';
import { mat } from './ljus';
/** Guldstoft i ljuset, barkflis och barr som yr, och det mjuka skimret där ekorren tänker landa. */
const N = 90, DAMM = 110, RING = 22;
export class Gnistor {
  group = new THREE.Group(); private p = new Float32Array(N * 3); private f = new Float32Array(N * 3); private l = new Float32Array(N * 2); private i = 0; private gp: THREE.BufferGeometry; private malv = new THREE.Vector4(0, 0, 0, 0); private till = 0; private at = new THREE.Vector3();
  constructor(uni: Shared) {
    uni.uMal = { value: this.malv }; uni.uPx = { value: 800 };
    const g = this.gp = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aL', new THREE.BufferAttribute(this.l, 2)); const lagg = (o: THREE.Points) => { o.frustumCulled = false; this.group.add(o); };
    lagg(new THREE.Points(g, mat(uni, 'attribute vec2 aL; uniform float uPx; varying vec2 vL; void main(){ vL = aL; vec4 p = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = aL.x > 0. ? uPx*.016/-p.z*(.5+.5*aL.x) : 0.; if (aL.x <= 0.) gl_Position = vec4(2.,2.,2.,1.); }', 'varying vec2 vL; void main(){ vec2 q = gl_PointCoord-.5; if (abs(q.x+q.y*.6) > .16 || abs(q.y) > .45) discard; gl_FragColor = vec4(finish(mix(vec3(.75,.33,.12),vec3(.26,.34,.09),vL.y)*1.2),1.); }')));
    const slump = (n: number) => { const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, () => Math.random()), 3)); return a; }, O: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    lagg(new THREE.Points(slump(DAMM), mat(uni, 'uniform float uPx; varying float vA; void main(){ vec3 q = position*7.+vec3(sin(uTime*.21+position.y*30.)*.3,uTime*-.05,cos(uTime*.17+position.x*30.)*.3+uTime*.06); vec3 w = uCam+mod(q-uCam,7.)-3.5; vec4 p = viewMatrix*vec4(w,1.); float d = -p.z; vA = smoothstep(.5,1.4,d)*smoothstep(3.6,2.4,d)*(.25+.75*sol(w,.0015))*(.5+.5*sin(uTime*1.3+position.x*60.)); gl_Position = projectionMatrix*p; gl_PointSize = max(1.5,uPx*.0085/max(d,.2)); }', 'varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(1.,.78,.40)*vA*.55*exp(-r*r*3.5),1.); }', O)));
    lagg(new THREE.Points(slump(RING), mat(uni, 'uniform vec4 uMal; uniform float uPx; varying float vA; void main(){ float a = position.x*6.283+uTime*(1.1+position.y*.8), h = fract(position.z+uTime*.35); vec3 w = uMal.xyz+vec3(cos(a)*.17,.02+h*.24,sin(a)*.17)*(.8+.4*position.y); vec4 p = viewMatrix*vec4(w,1.); vA = uMal.w*sin(h*3.14); gl_Position = projectionMatrix*p; gl_PointSize = uPx*.030/max(-p.z,.3); if (uMal.w < .01) gl_Position = vec4(2.,2.,2.,1.); }', 'varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4((vec3(1.,.72,.26)*exp(-r*r*4.)+vec3(1.,.95,.75)*exp(-r*r*22.))*vA,1.); }', O)));
  }
  mal(p: THREE.Vector3 | null, k: number) { this.till = p ? k : 0; if (p) { if (this.malv.w < .05) this.at.copy(p); this.at.lerp(p, .22); } }
  private ny(p: THREE.Vector3, n: number, v: number, slag: number, upp: number) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % N; for (let a = 0; a < 3; a++) { this.p[i * 3 + a] = p.getComponent(a) + (Math.random() - .5) * .10; this.f[i * 3 + a] = (Math.random() - .5) * v + (a === 1 ? upp : 0); } this.l[i * 2] = 1; this.l[i * 2 + 1] = slag; } }
  flis(p: THREE.Vector3, n: number, v: number) { this.ny(p, n, v * 1.4, 0, .3); }
  barr(p: THREE.Vector3, n: number) { this.ny(p, n, 1.1, 1, .5); }
  tick(dt: number) { this.malv.w += (this.till - this.malv.w) * (1 - Math.exp(-9 * dt)); this.malv.set(this.at.x, this.at.y, this.at.z, this.malv.w); for (let i = 0; i < N; i++) { if (this.l[i * 2] <= 0) continue; this.l[i * 2] -= dt * .9; const f = this.f; f[i * 3 + 1] -= 3.2 * dt; for (let a = 0; a < 3; a++) { f[i * 3 + a] *= Math.exp(-1.6 * dt); this.p[i * 3 + a] += f[i * 3 + a] * dt; } } this.gp.attributes.position.needsUpdate = this.gp.attributes.aL.needsUpdate = true; }
}
