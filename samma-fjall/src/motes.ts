import * as THREE from 'three';
import { COMMON } from './glsl';
import type { Shared } from './data';
import type { Thermal } from './flight';

/** Frön och fjun som skruvar sig upp i varmluften. Så syns en uppvind utan skyltar. */
export class Motes {
  mesh: THREE.Points; private u: Shared;
  constructor(shared: Shared) {
    const n = 260, a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = (Math.sin(i * 127.1 + 3) * 43758.5453) % 1;
    for (let i = 0; i < a.length; i++) a[i] = Math.abs(a[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.u = { ...shared, uT: { value: new THREE.Vector4() }, uTop: { value: 0 }, uPx: { value: 1 }, uFar: { value: 1 } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: COMMON + /* glsl */ `uniform vec4 uT; uniform float uTop, uPx, uFar; varying float vA;
        void main(){ float y0 = uCam.y-160., span = 340.; float y = y0+mod(position.y*span+uTime*(7.+position.z*4.)-y0, span);
          float r = uT.w*(.12+.75*sqrt(position.x)), an = position.z*6.283+uTime*(.55-.25*position.x)+y*.012; 
          vec3 p = vec3(uT.x+cos(an)*r, y, uT.y+sin(an)*r); float d = distance(p,uCam);
          vA = smoothstep(uT.z,uT.z+30.,y)*smoothstep(uTop,uTop-150.,y)*smoothstep(620.*uFar,160.*uFar,d)*smoothstep(1.5,9.,d)*smoothstep(y0,y0+40.,y)*smoothstep(y0+span,y0+span-40.,y);
          gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*(1.1+position.z)*300./d, (uFar > 1. ? 2.7 : 1.4)*uPx, 9.*uPx); }`,
      fragmentShader: `varying float vA; uniform float uFar; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.78,.45)*smoothstep(.5,.05,d)*vA*(uFar > 1. ? 1.25 : .75),1.); }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  update(t: Thermal | undefined, ground: number, px: number, far = 1) { this.u.uFar.value = far; this.mesh.visible = !!t; if (t) { (this.u.uT.value as THREE.Vector4).set(t.x, t.z, ground, t.r); this.u.uTop.value = t.top; this.u.uPx.value = px; } }
}
