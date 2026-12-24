import * as THREE from 'three';
import type { Land, Shared } from '../data';
import { COMMON, FRAG } from '../glsl';

/** Doften som driver genom luften när björnen vädrar, första snön, och andedräkten ur idet. */
const DOFT = 260, FLING = 2200, ANDE = 26;
export class Yr {
  group = new THREE.Group(); private p = new Float32Array(DOFT * 4); private g = new THREE.BufferGeometry(); private styrka = { value: 0 }; private fran = new THREE.Vector3(); private till = new THREE.Vector3(); private kvar = 0; private fl: THREE.Points; private an: THREE.Points; private anu = { value: new THREE.Vector4(0, 0, 0, 0) };
  constructor(shared: Shared, private land: Land) {
    shared.uPx = shared.uPx ?? { value: 800 }; const R = Math.random, O: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOFT * 3), 3)); this.g.setAttribute('aD', new THREE.BufferAttribute(this.p, 4));
    const lagg = (o: THREE.Points) => { o.frustumCulled = false; o.renderOrder = 6; this.group.add(o); return o; };
    lagg(new THREE.Points(this.g, new THREE.ShaderMaterial({ ...O, depthTest: false, uniforms: { ...shared, uK: this.styrka }, vertexShader: COMMON + `attribute vec4 aD; uniform float uPx, uK; varying float vA; void main(){ vec4 p = viewMatrix*vec4(aD.xyz,1.); vA = aD.w*uK; gl_Position = projectionMatrix*p; gl_PointSize = clamp(uPx*.13/max(-p.z,.5),uPx*.007,uPx*.03); if (vA < .01) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4((vec3(1.,.66,.22)*exp(-r*r*4.)*.8+vec3(1.,.95,.78)*exp(-r*r*26.))*vA,1.); }` })));
    const slump = (n: number) => { const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, R), 3)); return a; };
    this.fl = lagg(new THREE.Points(slump(FLING), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: shared, vertexShader: COMMON + `uniform float uPx, uVinter; varying float vA; void main(){ const float B = 22.; vec3 q = position*B; q.y -= uTime*(.7+.5*position.x); q.x += sin(uTime*.8+position.y*40.)*.35+uTime*.35; q.z += cos(uTime*.6+position.x*40.)*.35; vec3 w = uCam+mod(q-uCam,B)-B*.5; vec4 p = viewMatrix*vec4(w,1.); float d = -p.z; vA = step(position.z,uVinter*1.2)*smoothstep(.4,1.5,d)*smoothstep(B*.5,B*.3,d); gl_Position = projectionMatrix*p; gl_PointSize = clamp(uPx*(.040+.030*position.y)/max(d,.3),uPx*.0036,uPx*.018); if (vA < .01) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: FRAG + `varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(1.,.97,.95,vA*.85*smoothstep(1.,.35,r)); }` }))); this.fl.visible = false;
    this.an = lagg(new THREE.Points(slump(ANDE), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uAn: this.anu }, vertexShader: COMMON + `uniform vec4 uAn; uniform float uPx; varying float vA; void main(){ float c = 4.4, t = mod(uTime,c), h = clamp(t/c-position.x*.10,0.,1.); vec3 w = uAn.xyz+vec3((position.y-.5)*h*.9+uWind.x*.05*h,h*(.55+.4*position.z),(position.z-.5)*h*.9+uWind.y*.05*h); vec4 p = viewMatrix*vec4(w,1.); vA = uAn.w*smoothstep(0.,.10,h)*smoothstep(.75,.15,h); gl_Position = projectionMatrix*p; gl_PointSize = uPx*(.06+.42*h)/max(-p.z,.5); if (vA < .01) gl_Position = vec4(2.,2.,2.,1.); }`, fragmentShader: FRAG + `varying float vA; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(1.,.95,.92,vA*.10*exp(-r*r*3.)*smoothstep(1.,.8,r)); }` }))); this.an.visible = false;
  }
  /** Doft från maten till nosen, i sju sekunder. */
  dofta(mal: THREE.Vector3, nos: THREE.Vector3) { this.fran.copy(mal); this.till.copy(nos); this.kvar = 7; } get doftar() { return this.kvar > .6; }
  ande(p: THREE.Vector3, k: number) { this.anu.value.set(p.x, p.y, p.z, k); this.an.visible = k > .01; }
  tick(dt: number, t: number, vinter: number, nos: THREE.Vector3) {
    this.fl.visible = vinter > .02; if (this.kvar <= 0) return; this.kvar -= dt; this.till.copy(nos); const k = Math.min(1, this.kvar / 1.2, (7 - this.kvar) / .7); this.styrka.value = Math.max(0, k);
    const dx = this.till.x - this.fran.x, dz = this.till.z - this.fran.z, L = Math.max(1, Math.hypot(dx, dz)), nx = -dz / L, nz = dx / L, n = Math.min(L, 60);
    for (let i = 0; i < DOFT; i++) { const s = i * .61803 % 1, u = (s + t * 5 / n * (.8 + (i % 7) * .06)) % 1, a = u * n, q = 1 - a / n, vx = Math.sin(a * .20 + t * .5) * 1.9 * Math.sin(u * 3.14) + Math.sin(i * 2.4) * .28 * (.3 + q), X = this.till.x - (dx / L) * (n - a) + nx * vx, Z = this.till.z - (dz / L) * (n - a) + nz * vx, y = this.land.ground(X, Z) + .6 + 1.5 * Math.sin(u * 3.14) + Math.sin(a * .31 + i) * .28 + Math.cos(i * 4.1) * .22, h = Math.max(0, u - .9) * 10;
      this.p[i * 4] = X; this.p[i * 4 + 1] = y + (this.till.y - y) * h * h; this.p[i * 4 + 2] = Z; this.p[i * 4 + 3] = Math.min(1, u * 8) * (1 - h * h); }
    this.g.attributes.aD.needsUpdate = true;
  }
}
