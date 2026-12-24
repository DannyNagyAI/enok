import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import type { Land, Shared } from './data';

/** Tassavtryck. De äldsta försvinner när nya kommer. */
export class Prints {
  mesh: THREE.InstancedMesh; private i = 0; private m = new THREE.Matrix4(); private y = new THREE.Vector3(); private x = new THREE.Vector3(); private z = new THREE.Vector3();
  constructor(shared: Shared, private land: Land) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: shared, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv-.5; gl_Position = projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'precision highp float; varying vec2 vU; void main(){ vec2 p = vU*2.; float d = length((p-vec2(0.,-.18))*vec2(1.15,1.35)); for (int i = 0; i < 4; i++) { float a = (float(i)-1.5)*.42; d = min(d, length((p-vec2(sin(a)*.72,.10+cos(a)*.52))*vec2(2.3,1.9))+.12); } gl_FragColor = vec4(.23,.21,.36,smoothstep(.62,.42,d)*.62); }' }), 260);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.count = 0;
  }
  add(x: number, z: number, yaw: number, s = 1) {
    const L = this.land, e = .05; this.y.set(L.ground(x - e, z) - L.ground(x + e, z), 2 * e, L.ground(x, z - e) - L.ground(x, z + e)).normalize(); this.z.set(Math.sin(yaw), 0, Math.cos(yaw)); this.x.crossVectors(this.y, this.z).normalize(); this.z.crossVectors(this.x, this.y); const w = .045 * s;
    this.m.makeBasis(this.x.multiplyScalar(w), this.y, this.z.multiplyScalar(w * 1.15)); this.m.setPosition(x, L.ground(x, z) + .004, z); this.mesh.setMatrixAt(this.i, this.m); this.i = (this.i + 1) % 260; this.mesh.count = Math.min(260, Math.max(this.mesh.count, this.i || 260)); this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Lämmeln under snön: en liten bula som rör sig, och ljudet som ringar i snön. */
export class Under {
  mesh: THREE.Mesh; pos = new THREE.Vector3(); /** 0 syns inte */ on = 0; show = 0; rings = 0; private r = 0; private to = new THREE.Vector2(); private v = 0; private wait = 0; home = new THREE.Vector2(); private at: THREE.BufferAttribute; private u: Shared; private h = 0; dart = 0;
  constructor(shared: Shared, private land: Land) {
    const n = 40, g = new THREE.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2); this.at = g.getAttribute('position') as THREE.BufferAttribute; this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aU', new THREE.BufferAttribute((this.at.array as Float32Array).slice(), 3));
    const a = g.getAttribute('aU') as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const k = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 1.9) * 1.7; a.setXYZ(i, k(a.getX(i)), 0, k(a.getZ(i))); }
    this.u = { ...shared, uA: { value: 0 }, uR: { value: 0 }, uT0: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4,
      vertexShader: COMMON + 'attribute vec3 aU; varying vec3 vW; varying vec2 vU; varying float vL; void main(){ vW = position; vU = aU.xz; vL = textureLod(tSun,position.xz/NEAR+.5,0.).r*cloudShadow(position.xz); gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vW; varying vec2 vU; varying float vL; uniform float uA, uR, uT0; void main(){ float r = length(vU); vec3 n = normalize(cross(dFdx(vW),dFdy(vW))); if (n.y < 0.) n = -n;
        vec2 t = texture2D(tNoise,vW.xz/.31).rb, t2 = texture2D(tNoise,vW.xz/.09).rb; n = normalize(n+vec3(t.x-.5,0.,t2.y-.5)*.55); float d = max(dot(n,uSun),0.)*3.6, bump = smoothstep(.38,.16,r+(t.x-.5)*.14)*uA;
        vec3 c = vec3(.90,.90,.92)*(SUNC*vL*min(d,1.35)+skyAmb(1.)*vec3(1.05,.98,.9)); float ring = 0.; for (int i = 0; i < 3; i++) { float k = fract(uTime*.42+float(i)/3.), q = k*1.55; ring += smoothstep(.075+.085*k,0.,abs(r-q))*(1.-k)*smoothstep(0.,.12,k); } ring *= uR;
        c = mix(c, vec3(.13,.19,.58), clamp(ring,0.,1.)*(1.-bump)); c *= 1.-.45*smoothstep(.30,.16,r)*smoothstep(.10,.20,r)*uA*step(.5,t2.x+.1); gl_FragColor = vec4(finish(haze(c,vW)), clamp(bump+ring*.92,0.,1.)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  place(x: number, z: number) { this.home.set(x, z); this.pos.set(x, 0, z); this.to.set(x, z); this.v = 0; this.r = 0; }
  /** Pilar i väg en bit när räven bullrar. */
  flee(x: number, z: number) { this.home.set(x, z); this.to.set(x, z); this.dart = 1.4; }
  update(dt: number, still: boolean) {
    this.show += ((this.on ? 1 : 0) - this.show) * (1 - Math.exp(-3 * dt)); this.mesh.visible = this.show > .01; if (!this.mesh.visible) return; this.dart = Math.max(0, this.dart - dt);
    const dx = this.to.x - this.pos.x, dz = this.to.y - this.pos.z, l = Math.hypot(dx, dz);
    if (l < .05) { this.v *= Math.exp(-10 * dt); if ((this.wait -= dt) < 0 && !still) { this.r += 2.4; const a = this.r, d = .25 + .45 * Math.abs(Math.sin(this.r * 1.7)); this.to.set(this.home.x + Math.cos(a) * d, this.home.y + Math.sin(a) * d); this.wait = 1 + Math.abs(Math.sin(this.r)) * 1.2; } }
    else { this.v += ((this.dart > 0 ? 3.4 : .55) - this.v) * (1 - Math.exp(-6 * dt)); const s = Math.min(l, this.v * dt); this.pos.x += dx / l * s; this.pos.z += dz / l * s; }
    this.h += dt * (6 + this.v * 20); const p = this.at, a = this.mesh.geometry.getAttribute('aU') as THREE.BufferAttribute, L = this.land, H = (.115 + .014 * Math.sin(this.h)) * this.show; this.pos.y = L.ground(this.pos.x, this.pos.z);
    // marken är plan inom en ruta, så ett par prov räcker
    const e = 1, gx = (L.ground(this.pos.x + e, this.pos.z) - L.ground(this.pos.x - e, this.pos.z)) / 2, gz = (L.ground(this.pos.x, this.pos.z + e) - L.ground(this.pos.x, this.pos.z - e)) / 2;
    for (let i = 0; i < p.count; i++) { const x = a.getX(i), z = a.getZ(i), r2 = x * x + z * z; p.setXYZ(i, this.pos.x + x, this.pos.y + gx * x + gz * z + H * Math.exp(-r2 / .024) * (1 + .10 * Math.sin(x * 40 + z * 25)) + .004, this.pos.z + z); } p.needsUpdate = true;
    this.u.uA.value = this.show; this.u.uR.value += (this.rings - this.u.uR.value) * (1 - Math.exp(-3 * dt));
  }
}

/** Snö som yr. */
export class Puff {
  mesh: THREE.Points; private u: Shared; private t = 9;
  constructor(shared: Shared) {
    const n = 420, a = new Float32Array(n * 3), b = new Float32Array(n * 2); let s = 17; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) { const w = r() * 6.283, k = Math.sqrt(r()); a.set([Math.cos(w) * k, .35 + r(), Math.sin(w) * k], i * 3); b.set([r(), r()], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('aR', new THREE.BufferAttribute(b, 2));
    this.u = { ...shared, uO: { value: new THREE.Vector4() }, uT: { value: 9 }, uPx: { value: 1 }, uD: { value: new THREE.Vector3() } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: COMMON + /* glsl */ `attribute vec2 aR; uniform vec4 uO; uniform float uT, uPx; uniform vec3 uD; varying float vA; varying vec3 vC; void main(){ float t = uT*(.8+.4*aR.y), dr = 2.2; vec3 v0 = (position*vec3(1.15,2.7,1.15)+uD)*uO.w*(.35+aR.x); vec3 p = uO.xyz+v0*(1.-exp(-dr*t))/dr; p.y += -(t/dr-(1.-exp(-dr*t))/(dr*dr))*6.5*(.45+aR.y); p.xz += uWind*.05*t*t;
        vA = smoothstep(0.,.04,uT)*smoothstep(1.5,.5,t)*(.35+.55*aR.y); float d = distance(p,uCam); vC = vec3(.90,.90,.93)*(SUNC*(.42+.55*pow(max(dot(normalize(p-uCam),uSun),0.),2.))+skyAmb(.9)); vC *= mix(vec3(.42,.48,.80),vec3(1.2),aR.x); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*(.010+.045*aR.y*aR.y+.05*t*aR.x)/d,1.5,uPx*.4); }`,
      fragmentShader: FRAG + COMMON + 'varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(finish(vC), smoothstep(.5,.12,d)*vA); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false;
  }
  burst(x: number, y: number, z: number, k = 1, dx = 0, dz = 0) { (this.u.uO.value as THREE.Vector4).set(x, y, z, k); (this.u.uD.value as THREE.Vector3).set(dx, 0, dz); this.t = 0; }
  update(dt: number, px: number) { this.t += dt; this.u.uT.value = this.t; this.u.uPx.value = px; this.mesh.visible = this.t < 2; }
}

/** Gyllene frön som driver lågt över marken, åt det håll där något väntar. */
export class Trail {
  mesh: THREE.Points; private u: Shared; private a = 0;
  constructor(shared: Shared) {
    const n = 130, p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) { const v = Math.sin(i * 91.7 + 5) * 43758.5453; p[i] = v - Math.floor(v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.u = { ...shared, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uPx: { value: 1 } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: COMMON + /* glsl */ `uniform vec4 uA, uB; uniform float uPx; varying float vA; void main(){ vec2 d = uB.xy-uA.xy; float L = max(length(d),.01), len = min(L,30.); d /= L; vec2 q; float up, a; vec2 s = vec2(-d.y,d.x);
          if (position.x < .62) { float k = fract(position.y+uTime*.16); q = uA.xy+d*mix(min(2.2,len*.3),len,k)+s*(sin(k*9.+position.z*6.28)*(.25+.5*position.z)); up = .22+.55*position.z+.12*sin(uTime*2.+position.y*40.); a = smoothstep(0.,.12,k)*smoothstep(1.,.75,k); }
          else { float an = position.y*6.283+uTime*(.7+position.z*.6), y = fract(position.z*7.+uTime*.12); q = uB.xy+vec2(cos(an),sin(an))*(.55+.5*fract(position.x*31.)); up = .1+y*2.6; a = smoothstep(0.,.1,y)*smoothstep(1.,.5,y); }
          vec3 p = vec3(q.x,uB.z > 0. ? uB.z+up*.45 : height(q)+up+.12,q.y); float e = distance(p,uCam); vA = a*uB.w*smoothstep(.5,1.6,e)*smoothstep(90.,45.,e); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*(.020+.022*position.z)/e,2.2,uPx*.05); }`,
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.76,.40)*smoothstep(.5,.03,d)*vA*1.35,1.); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  update(dt: number, from: THREE.Vector3, to: { x: number; z: number } | null, px: number, inne = 0) { this.a += ((to ? 1 : 0) - this.a) * (1 - Math.exp(-2.5 * dt)); (this.u.uA.value as THREE.Vector4).set(from.x, from.z, 0, 0); const B = this.u.uB.value as THREE.Vector4; if (to) { B.x = to.x; B.y = to.z; } B.z = inne; B.w = this.a; this.u.uPx.value = px; this.mesh.visible = this.a > .02; }
}

/** Ljudet som räven hör: mjuka vågor i snön som rullar in från det håll där det krafsar. Breda och svaga när öronen pekar fel, smala och tydliga när de pekar rätt. */
export class Vagor {
  mesh: THREE.Mesh; /** 0 syns inte */ on = 0; /** 0 fel håll, 1 rakt mot ljudet */ ratt = 0; /** slår upp när det krafsar */ puls = 0; private u: Shared; private a = 0; private f = 0; private t = 0; private stod = new THREE.Vector2(1e9, 0);
  constructor(shared: Shared, private land: Land) {
    const n = 56, m = 18, p: number[] = [], ix: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2, d = .42 + j / m * 4.2; p.push(Math.cos(w) * d, 0, Math.sin(w) * d); if (i < n && j < m) { const k = j * (n + 1) + i; ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.u = { ...shared, uV: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector3() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6,
      vertexShader: COMMON + 'uniform vec4 uV; varying vec2 vL; void main(){ vL = position.xz; vec3 p = vec3(uV.x+position.x,position.y,uV.y+position.z); gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'precision highp float; uniform vec4 uV; uniform vec3 uK; varying vec2 vL; void main(){ float r = length(vL), a = acos(clamp(dot(vL/r,uV.zw),-1.,1.)), w = mix(.95,.30,uK.y); float s = exp(-a*a/(w*w)), q = fract(r*1.25+uK.z), l = smoothstep(.5-mix(.34,.20,uK.y),.5,q)*smoothstep(.5+mix(.34,.20,uK.y),.5,q); float e = smoothstep(.42,.75,r)*smoothstep(4.6,2.6,r); gl_FragColor = vec4(mix(vec3(.16,.20,.56),vec3(.10,.13,.52),uK.y), s*l*e*uK.x); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.visible = false;
  }
  update(dt: number, P: THREE.Vector3, till: THREE.Vector3, lugn: boolean) {
    this.a += (this.on - this.a) * (1 - Math.exp(-4 * dt)); this.f += (this.ratt - this.f) * (1 - Math.exp(-7 * dt)); this.puls = Math.max(0, this.puls - dt * 1.3); this.t += dt * (lugn ? .25 : .75); this.mesh.visible = this.a > .01; if (!this.mesh.visible) return;
    if (Math.hypot(this.stod.x - P.x, this.stod.y - P.z) > .02) { this.stod.set(P.x, P.z); const p = this.mesh.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) p.setY(i, this.land.ground(P.x + p.getX(i), P.z + p.getZ(i)) + .02); p.needsUpdate = true; } // räven står still, så marken mäts en gång
    const x = till.x - P.x, z = till.z - P.z, l = Math.hypot(x, z) || 1; (this.u.uV.value as THREE.Vector4).set(P.x, P.z, x / l, z / l); (this.u.uK.value as THREE.Vector3).set(this.a * (.34 + .30 * this.f + .30 * this.puls), this.f, this.t);
  }
}
