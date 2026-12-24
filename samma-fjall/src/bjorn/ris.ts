import * as THREE from 'three';
import { NEAR, type Land, type Shared } from '../data';
import { COMMON, FRAG } from '../glsl';

/* Blåbärsriset, bären, myrstacken och idet. Riset följer kameran, bären sitter på fasta platser. */
const slump = (seed: number) => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const LYS = /* glsl */ `vec3 lysa(vec3 a, vec3 n, vec3 w, float sol, float thru){ vec3 v = normalize(w-uCam); float nl = max(dot(n,uSun)*.75+.25,0.), b = pow(max(dot(v,uSun),0.),3.); return a*(SUNC*sol*(nl+thru*(.3+b*1.5))+skyAmb(.5+.5*n.y)*(.65+.35*n.y)); }`;
const NAT = /* glsl */ `float hm(vec2 p){ float c = FAR/256./24.; vec2 g = (p+FAR*.5)/c, i = floor(g), f = g-i;
  #define HH(a,b) height((i+vec2(a,b))*c-FAR*.5)
  float b = HH(1.,0.), d = HH(0.,1.); if (mod(i.x+i.y,2.) > .5) { if (f.x+f.y < 1.) { float a = HH(0.,0.); return a+(b-a)*f.x+(d-a)*f.y; } float e = HH(1.,1.); return e+(d-e)*(1.-f.x)+(b-e)*(1.-f.y); }
  float a = HH(0.,0.), e = HH(1.,1.); return f.y > f.x ? a+(d-a)*f.y+(e-d)*f.x : a+(b-a)*f.x+(e-b)*f.y; }`;
export type Flack = { x: number; z: number; r: number; kvar: number; m: THREE.InstancedMesh; n: number };
export const BAR = 150, RISN = 10500;

export class Ris {
  group = new THREE.Group(); flackar: Flack[] = []; private g: THREE.InstancedBufferGeometry; /** de sex bärställena, för tätare och rödare ris */ private pl = Array.from({ length: 8 }, () => new THREE.Vector4(9e5, 9e5, 0, 0)); djur = new THREE.Vector4();
  constructor(shared: Shared, private land: Land) {
    const R = slump(41), P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [];
    for (let i = 0; i < 18; i++) { const a = i * 2.4, u = (i + .5) / 18, r = .15 * Math.sqrt(u) * (.7 + R() * .5), y = .05 + .15 * (1 - u * .7) * (.6 + R() * .6), w = .018 + R() * .009, l = .027 + R() * .012, t = a + (R() - .5) * 1.6, c = Math.cos(t), s = Math.sin(t), X = Math.cos(a) * r, Z = Math.sin(a) * r, b = P.length / 3, up = .4 + R() * .6; P.push(X, y, Z, X + c * l - s * w, y + l * up, Z + s * l + c * w, X + c * l * 2, y + l * up * 1.2, Z + s * l * 2, X + c * l + s * w, y + l * up, Z + s * l - c * w); for (let k = 0; k < 4; k++) { N.push(-c * .5, 1, -s * .5); C.push(R() * .15 + (i % 7) / 7, y * 4); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setIndex(I); const S = new Float32Array(RISN * 4); for (let i = 0; i < S.length; i++) S[i] = R(); g.setAttribute('iP', new THREE.InstancedBufferAttribute(S, 4));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...shared, uPl: { value: this.pl }, uDjur: { value: this.djur } }, vertexShader: COMMON + NAT + /* glsl */ `attribute vec4 iP; attribute vec2 aC; uniform vec4 uPl[8], uDjur; varying vec3 vW, vN, vC; varying float vL;
      void main(){ const float B = 34.; vec2 b = iP.xy*B, p = b+floor((uCam.xz-b)/B+.5)*B; float d = distance(p,uCam.xz), f = 0.; for (int i = 0; i < 8; i++) f = max(f, 1.-smoothstep(uPl[i].z*.7,uPl[i].z*1.35,distance(p,uPl[i].xy)));
        float n = textureLod(tNoise,p/11.,0.).b, k = step(.30,n+iP.z*.35+f)*smoothstep(B*.5,B*.38,d)*smoothstep(.7,2.4,d)*mix(.55,1.05,iP.w)*mix(1.,1.35,f); vec4 mk = textureLod(tMask,p/NEAR+.5,0.); k *= 1.-step(.25,mk.g);
        float a = iP.w*40.; mat2 R = mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 l = position; l.xz = R*l.xz; vec3 nn = normal; nn.xz = R*nn.xz; float y = l.y;
        l += vec3(uWind.x,0.,uWind.y)*.012*y*(sin(uTime*3.+p.x*2.+iP.z*9.)+1.); /* tassarna trycker ner riset */ vec2 q = p-uDjur.xy; float t = exp(-dot(q,q)*1.1); l.y *= 1.-.75*t; l.xz += normalize(q+1e-4)*t*.12*y*8.;
        vW = vec3(p.x,hm(p)-.02,p.y)+l*k; vN = normalize(nn); float h = fract(aC.x+iP.z*3.7); vec3 gr = mix(vec3(.075,.105,.022),vec3(.125,.135,.028),h), ro = mix(vec3(.30,.036,.018),vec3(.40,.105,.022),h); vC = mix(gr, ro, smoothstep(.35,.75,n*.5+h*.35+f*.45))*(.35+.8*min(aC.y,1.2)); vL = smoothstep(0.,.15,textureLod(tSun,p/NEAR+.5,0.).r)*cloudShadow(p); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: FRAG + COMMON + LYS + `varying vec3 vW, vN, vC; varying float vL; uniform float uVinter; void main(){ gl_FragColor = vec4(finish(haze(lysa(mix(vC,vec3(.62,.64,.72),uVinter*.6),normalize(vN),vW,vL,.55),vW)),1.); }` })); m.frustumCulled = false; this.group.add(m);
    this.bm = new THREE.ShaderMaterial({ uniforms: { ...shared, uSol: { value: 1 } }, vertexShader: COMMON + `varying vec3 vW, vN; varying float vI; void main(){ vec4 w = instanceMatrix*vec4(position,1.); vW = w.xyz; vN = normalize(mat3(instanceMatrix)*normal); vI = fract(float(gl_InstanceID)*.618); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: FRAG + COMMON + LYS + `varying vec3 vW, vN; varying float vI; uniform float uSol; void main(){ vec3 n = normalize(vN), v = normalize(vW-uCam); vec3 c = lysa(mix(vec3(.030,.050,.17),vec3(.075,.105,.28),vI),n,vW,uSol,0.); c += (pow(max(dot(n,normalize(uSun-v)),0.),30.)*.9*uSol+pow(1.-abs(dot(n,v)),3.)*.10)*vec3(.85,.9,1.); gl_FragColor = vec4(finish(haze(c,vW)),1.); }` });
  }
  private bm: THREE.ShaderMaterial; set mangd(q: number) { this.g.instanceCount = Math.floor(RISN * q); }
  lagg(x: number, z: number, r: number) {
    const R = slump(1000 + this.flackar.length * 77), m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.023, 1), this.bm, BAR), M = new THREE.Matrix4(); for (let i = 0; i < BAR; i += 3) { const a = R() * 6.28, q = Math.sqrt(R()) * r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; for (let k = 0; k < 3; k++) { const px = X + (R() - .5) * .10, pz = Z + (R() - .5) * .10, s = .85 + R() * .5; M.makeScale(s, s * .9, s).setPosition(px, this.land.ground(px, pz) + .13 + R() * .12, pz); m.setMatrixAt(i + k, M); } }
    m.frustumCulled = false; this.group.add(m); this.pl[this.flackar.length].set(x, z, r, 1); const f: Flack = { x, z, r, kvar: 1, m, n: BAR }; this.flackar.push(f); return f;
  }
  at(f: Flack, kvar: number) { f.kvar = kvar; f.m.count = Math.ceil(BAR * kvar); f.m.visible = kvar > .01; }
}

/** En kulle av barr och kvist. Myrstacken har myror, idet har ett mörkt hål in under. */
export function kulle(shared: Shared, land: Land, x: number, z: number, R: number, H: number, hal: number | null) {
  const g = new THREE.Group(), n = 64, m = 26, P: number[] = [], I: number[] = [], D: number[] = [], y0 = land.ground(x, z), rnd = slump(Math.round(x * 7 + z)); const ang = hal ?? 0;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, v = j / m, wob = 1 + .07 * Math.sin(a * 3 + x) + .05 * Math.sin(a * 5 + z); let r = R * (1 - v) * wob * (1 + (hal === null ? .012 : .045) * Math.sin(a * 9 + v * 13) * (1 - v)), h = H * (1 - Math.pow(1 - v, hal === null ? 1.55 : 2.3)); let mork = 0;
    if (hal !== null) { const da = Math.atan2(Math.sin(a - ang), Math.cos(a - ang)), px = da * R * .8, py = h - .02, q = Math.hypot(px / .78, Math.max(0, py) / .92); if (q < 1.25) { const t = 1 - Math.min(1, Math.max(0, (q - .82) / .43)); r -= t * 1.25; mork = t; } }
    const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; P.push(X, (v < .02 ? land.ground(X, Z) - .25 : mix(land.ground(X, Z), y0, v) + h), Z); D.push(mork); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aM', new THREE.Float32BufferAttribute(D, 1)); G.setIndex(I); G.computeVertexNormals();
  const uni = { ...shared, uStack: { value: hal === null ? 1 : 0 }, uSol: { value: 1 } }, k = new THREE.Mesh(G, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni, vertexShader: COMMON + `attribute float aM; varying vec3 vW, vN; varying float vM; void main(){ vW = position; vN = normal; vM = aM; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader: FRAG + COMMON + LYS + /* glsl */ `varying vec3 vW, vN; varying float vM; uniform float uStack, uSol, uVinter; void main(){ vec3 n = normalize(vN); if (dot(n,vW-uCam) > 0.) n = -n; vec2 q = vec2(atan(vN.z,vN.x)*1.6, vW.y); vec4 a = texture2D(tNoise,vW.xz/.9+vec2(vW.y*.17,-vW.y*.13)), b = texture2D(tNoise,vW.zx/.23+vec2(vW.y*.7,-vW.y*.5)), c = texture2D(tNoise,vW.xy/.12+vW.z*3.);
      vec3 barr = mix(vec3(.115,.062,.030),vec3(.30,.185,.085),smoothstep(.35,.75,b.r*.6+c.r*.4))*(.55+.8*a.b), mossa = mix(vec3(.050,.075,.020),vec3(.125,.120,.032),b.b)*(.6+.7*a.b); vec3 al = mix(mossa,barr,max(uStack,smoothstep(.2,.7,vM))); n = normalize(n+vec3(b.r-.5+(a.b-.5)*1.2,0.,c.r-.5+(a.r-.5)*1.2)*.9); float s = uVinter*smoothstep(.42,.60,n.y*.42+a.b*.45+b.b*.22)*(1.-vM); al = mix(al,vec3(.62,.64,.72)*(.72+.45*b.b),s); vec3 l = lysa(al,n,vW,uSol,.0)*(1.-.985*smoothstep(.45,1.,vM)); gl_FragColor = vec4(finish(haze(l,vW)),1.); }` })); k.frustumCulled = false; g.add(k);
  if (hal === null) { // myrorna
    const N = 420, Q = new Float32Array(N * 3); for (let i = 0; i < Q.length; i++) Q[i] = rnd(); const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(Q, 3)); const pts = new THREE.Points(mg, new THREE.ShaderMaterial({ uniforms: { ...uni, uC: { value: new THREE.Vector4(x, y0, z, R) }, uH: { value: H }, uPx: { value: 800 } }, vertexShader: COMMON + /* glsl */ `uniform vec4 uC; uniform float uH, uPx; void main(){ float t = uTime*(.05+.05*position.z), v = fract(position.x+t*(position.y > .5 ? 1. : -1.)), a = position.y*40.+sin(uTime*.9+position.z*50.)*.12; float r = uC.w*(1.-v*.93)*1.02; vec3 w = vec3(uC.x+cos(a)*r, uC.y+uH*(1.-pow(1.-v*.93,1.55))+.02, uC.z+sin(a)*r); vec4 p = viewMatrix*vec4(w,1.); gl_Position = projectionMatrix*p; gl_PointSize = clamp(uPx*.020/-p.z,1.,9.); }`, fragmentShader: `void main(){ vec2 q = gl_PointCoord-.5; if (length(q*vec2(1.,1.7)) > .45) discard; gl_FragColor = vec4(.10,.045,.035,1.); }` })); pts.frustumCulled = false; g.add(pts);
  }
  return { group: g, x, z, R, H, uni, y: y0, hal: ang };
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
void NEAR;
