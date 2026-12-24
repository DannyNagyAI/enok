import * as THREE from 'three';
import type { Steg } from './jamn';
import { COMMON, FRAG } from './glsl';
import { normaler, Shape, type V3 } from './props';
import type { Land, Shared } from './data';

/* Ängen i lämmelns höjd: en bit av fjället på sexton gånger sexton meter, med gräs, mossa, dvärgbjörk, stenar och stigar.
   Allt ritas från en egen nollpunkt, så att inget darrar när kameran är några centimeter bort. */
/** Ängens mitt i världen, i närheten av lyan. */
export const ANG_AT = [-1622, 1452] as const;
export const SIDA = 16; const N = 208, K = 512, C = SIDA / N;
type P2 = [number, number];
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Hålet hem, mossan, det mjuka gräset och två hål till. */
export const HEM: P2 = [-3.5, 2.0], MOSSA: P2 = [-.2, -2.3], STRA: P2 = [3.1, 2.2], RAV: P2 = [2.7, -1.4];
/** hål: plats, och hållet öppningen vetter åt */
export const HAL: { at: P2; ut: P2 }[] = [{ at: HEM, ut: [.75, -.66] }, { at: [1.1, .5], ut: [-.3, -.95] }, { at: [-3.4, -2.6], ut: [.9, .43] }];
const MAT: P2[] = [MOSSA, [-1.9, 3.3], [4.6, .1], [.6, 4.3], [-4.9, -.6]];
const VAGAR: P2[][] = [
  [[-3.38, 1.88], [-2.7, 1.1], [-2.3, .1], [-1.55, -.75], [-.95, -1.75], MOSSA], [MOSSA, [.6, -2.75], [1.5, -2.35], RAV, [3.5, -.3], [3.7, 1.0], STRA],
  [STRA, [2.0, 3.0], [.7, 2.75], [-.5, 2.05], [-1.6, 2.35], [-2.6, 2.25], [-3.38, 1.88]], [[-.5, 2.05], [.4, 1.2], [1.06, .38], [1.35, -.8], [1.5, -2.35]], [[-2.3, .1], [-3.0, -1.1], [-3.28, -2.53], [-1.9, -2.9], [-.95, -1.75]],
  [[-1.6, 2.35], [-1.9, 3.3]], [[3.5, -.3], [4.6, .1]], [[.7, 2.75], [.6, 4.3]], [[-3.0, -1.1], [-4.2, -1.2], [-4.9, -.6], [-4.6, .7], [-3.38, 1.88]],
];
/** Mjuka stigar genom punkterna. */
export const STIGAR: P2[][] = VAGAR.map(v => { const c = new THREE.CatmullRomCurve3(v.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / .08)).map(p => [p.x, p.z] as P2); });

/** Gemensamt för allt på ängen: ljusfläckar, örnens skugga och lämmelns egen skugga. */
const ANG = /* glsl */ `
uniform sampler2D tHojd, tKarta; uniform vec2 uO; uniform vec4 uMe, uFag; uniform vec2 uFagD; uniform vec3 uKam; uniform float uSkym, uH, uLangt; uniform vec4 uLjud;
float hoj(vec2 p){ return textureLod(tHojd, p/${SIDA}.+.5, 0.).r; }
vec4 karta(vec2 p){ return textureLod(tKarta, p/${SIDA}.+.5, 0.); }
/* på håll smälter ängen in i heden runt om: kanten löses upp och färgen blir hedens */
float kant(vec2 p){ return smoothstep(0.,.35,mix(8.6,2.2,uLangt)+(textureLod(tNoise,p/7.3,0.).r-.5)*4.5*min(1.,uLangt*4.)-length(p)*step(.001,uLangt)); }
vec3 hed(vec3 c, vec2 p){ return mix(c, vec3(.80,.59,.27)*(.72+.5*textureLod(tNoise,p/3.1,0.).b), min(1.,uLangt*1.25)*.92); }
/* kvällssolen silas mellan stråna: långa strimmor bort från solen, som vaggar med vinden */
float ljus(vec2 p, float y){
  vec2 s = normalize(uSun.xz), t = vec2(-s.y,s.x); vec2 q = vec2(dot(p,t)+sin(uTime*.9+dot(p,s)*1.7)*.012, dot(p,s));
  float a = textureLod(tNoise, q/vec2(1.9,13.), 0.).r*.55+textureLod(tNoise, q/vec2(.63,4.6)+.3, 0.).b*.45;
  return mix(mix(.10,1.,smoothstep(.45,.60,a)), 1., smoothstep(.05,.26,y)*.75);
}
float fagel(vec2 p){
  if (uFag.w < .01) return 1.; vec2 q = p-uFag.xy, f = uFagD, s = vec2(-f.y,f.x); vec2 l = vec2(dot(q,s),dot(q,f))/uFag.z;
  float w = length(vec2(l.x*.88,(l.y-.10*abs(l.x))*3.6)), b = length(vec2(l.x*5.5,l.y*1.9+.1)); return 1.-uFag.w*(1.-smoothstep(.62,1.25,min(w,b)));
}`;
const LJUS = /* glsl */ `vec3 himmel(float up){ return skyAmb(up)*uSkym; }`;

export type Ang = ReturnType<typeof bygg> extends Steg<infer T> ? T : never;
export function* bygg(shared: Shared, land: Land) {
  const [X, Z] = ANG_AT, group = new THREE.Group(), r = rnd(4711), kul = rnd(99);
  // --- marken: små tuvor och urnötta stigar ovanpå den riktiga lutningen
  const W = Array.from({ length: 70 }, () => [(kul() - .5) * SIDA, (kul() - .5) * SIDA, .25 + kul() * .6, .02 + kul() * .055]);
  const cell = .25, grid = new Map<number, P2[]>(), key = (x: number, z: number) => (Math.floor(x / cell) + 500) * 1000 + Math.floor(z / cell) + 500;
  for (const v of STIGAR) for (const p of v) { const k = key(...p); (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }
  // punkterna i de 25 rutorna runt varje ruta samlas en gång, sedan räcker ett uppslag
  const runt = new Map<number, number[]>(), intill = (a: number, b: number) => { const k = (a + 500) * 1000 + b + 500; let l = runt.get(k); if (!l) { l = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const p of grid.get((a + i + 500) * 1000 + b + j + 500) ?? []) l.push(p[0], p[1]); runt.set(k, l); } return l; };
  const stig = (x: number, z: number) => { const l = intill(Math.floor(x / cell), Math.floor(z / cell)); let d = .25; for (let i = 0; i < l.length; i += 2) { const a = l[i] - x, b = l[i + 1] - z, e = a * a + b * b; if (e < d) d = e; } return Math.sqrt(d); };
  const kant = (x: number, z: number) => ss(SIDA / 2, SIDA / 2 - 1.6, Math.max(Math.abs(x), Math.abs(z)));
  const base = (x: number, z: number) => land.ground(X + x, Z + z), H0 = base(0, 0), h = new Float32Array((N + 1) ** 2);
  const bump = (x: number, z: number) => { let s = .03; for (const [a, b, R, q] of W) { const d = Math.hypot(x - a, z - b); if (d < R) s += q * ss(R, 0, d); } s -= .018 * ss(.11, .03, stig(x, z)); for (const { at, ut } of HAL) { const l = (x - at[0]) * ut[0] + (z - at[1]) * ut[1], w = Math.abs(-(x - at[0]) * ut[1] + (z - at[1]) * ut[0]), d = Math.hypot(x - at[0] + ut[0] * .13, z - at[1] + ut[1] * .13); s = mix(s, .035, ss(.55, .1, d)); s += .105 * ss(.30, .06, d) * (l > .0 ? ss(.05, .10, w) : 1); } return s; };
  for (let j = 0; j <= N; j++, yield) for (let i = 0; i <= N; i++) { const x = i * C - SIDA / 2, z = j * C - SIDA / 2; h[j * (N + 1) + i] = base(x, z) - H0 + bump(x, z) * kant(x, z); }
  const O = new THREE.Vector3(X, H0, Z), at = (i: number, j: number) => h[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))];
  /** Markens höjd i världen, exakt på nätet som ritas. */
  const mark = (wx: number, wz: number) => { const x = (wx - X + SIDA / 2) / C, z = (wz - Z + SIDA / 2) / C; if (x < 0 || z < 0 || x >= N || z >= N) return land.ground(wx, wz); const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, b = at(i + 1, j), d = at(i, j + 1); return H0 + (u + v < 1 ? at(i, j) * (1 - u - v) + b * u + d * v : at(i + 1, j + 1) * (u + v - 1) + b * (1 - v) + d * (1 - u)); };

  // höjdkartan: texlarnas mitt ska ligga på hörnen, så uv räknas om med en egen ruta
  const kd = new Uint8Array(K * K * 4); for (let j = 0; j < K; j++, yield) for (let i = 0; i < K; i++) { const x = ((i + .5) / K - .5) * SIDA, z = ((j + .5) / K - .5) * SIDA, o = (j * K + i) * 4; let dirt = 0, mo = 0; for (const { at: q, ut } of HAL) { const l = (x - q[0]) * ut[0] + (z - q[1]) * ut[1]; dirt = Math.max(dirt, ss(.30, .08, Math.hypot(x - q[0] - ut[0] * .10, z - q[1] - ut[1] * .10)) * ss(-.25, .0, l)); } for (const q of MAT) mo = Math.max(mo, ss(.34, .12, Math.hypot(x - q[0], z - q[1]))); kd[o] = Math.min(255, stig(x, z) / .5 * 255); kd[o + 1] = dirt * 255; kd[o + 2] = mo * 255; kd[o + 3] = 255 * ss(.5, .15, Math.hypot(x - STRA[0], z - STRA[1])); }
  const kt = new THREE.DataTexture(kd, K, K); kt.minFilter = kt.magFilter = THREE.LinearFilter; kt.needsUpdate = true;
  const h2 = new Uint16Array(K * K); for (let j = 0; j < K; j++, yield) for (let i = 0; i < K; i++) h2[j * K + i] = THREE.DataUtils.toHalfFloat(mark(X + ((i + .5) / K - .5) * SIDA, Z + ((j + .5) / K - .5) * SIDA) - H0);
  const ht = new THREE.DataTexture(h2, K, K, THREE.RedFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const uni: Shared = { ...shared, tHojd: { value: ht }, tKarta: { value: kt }, uO: { value: new THREE.Vector2(X, Z) }, uMe: { value: new THREE.Vector4(0, 0, 0, 0) }, uFag: { value: new THREE.Vector4() }, uFagD: { value: new THREE.Vector2(1, 0) }, uKam: { value: new THREE.Vector3() }, /* ljudet i gräset: var, hur långt vågen har nått, styrka */ uLjud: { value: new THREE.Vector4() }, uSkym: { value: 1 }, uH: { value: H0 }, uLangt: { value: 0 } };
  const add = (m: THREE.Mesh | THREE.Points) => { m.frustumCulled = false; m.position.copy(O); group.add(m); return m; };

  yield; { // marken
    const g = new THREE.BufferGeometry(), p = new Float32Array((N + 1) ** 2 * 3), ix: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.set([i * C - SIDA / 2, h[j * (N + 1) + i], j * C - SIDA / 2], (j * (N + 1) + i) * 3);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } const nn = yield* normaler(p, ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); yield; g.setIndex(ix); yield;
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: COMMON + 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: FRAG + COMMON + ANG + LJUS + /* glsl */ `varying vec3 vP, vN; vec2 n2(vec2 u){ return texture2D(tNoise,u).rb; }
      void main(){ vec2 p = vP.xz; if (uLangt > .001 && kant(p) < .5) discard; vec4 k = texture2D(tKarta,p/${SIDA}.+.5); vec2 sd = normalize(uSun.xz); vec3 w = vP+vec3(uO.x,uH,uO.y); float dist = distance(vP,uKam);
        float n0 = n2(p/5.1).y, n1 = n2(p/1.7).x; vec2 a = n2(p/.61), a1 = n2((p+sd*.010)/.61), b = n2(p/.17), b1 = n2((p+sd*.0025)/.17), c = n2(p/.052), c1 = n2((p+sd*.0008)/.052);
        float fin = exp(-dist*1.1), gang = smoothstep(.17,.07,k.r+(a.x-.5)*.10);
        vec3 mossa = mix(vec3(.050,.066,.016), vec3(.112,.118,.038), a.x*.6+b.y*.5); mossa = mix(mossa, vec3(.17,.115,.042), smoothstep(.45,.7,n0+(a.y-.5)*.4)*.75);
        mossa = mix(mossa, vec3(.24,.225,.15), smoothstep(.60,.72,b.x*.5+n1*.55)*.55);                 /* renlav */
        vec3 jord = mix(vec3(.070,.040,.022), vec3(.175,.110,.062), b.x*.6+c.y*.5); jord = mix(jord, vec3(.30,.215,.115), smoothstep(.66,.76,n2(vec2(dot(p,vec2(.8,.6))/.030,dot(p,vec2(-.6,.8))/.21)).x)*.6); /* torra strån */
        vec3 al = mix(mossa, jord, clamp(max(gang*.92,k.g),0.,1.)); al = mix(al, vec3(.115,.165,.022)*(.7+.7*b.y), k.b*(1.-gang*.5)*.85);
        float bump = ((a.x-a1.x)*1.3+(b.x-b1.x)*.7+(c.y-c1.y)*.5*fin); al *= (.50+.55*a.y+.55*b.x)*(1.+(c.x-.5)*.8*fin);
        vec3 n = normalize(vN); float sol = max(dot(n,uSun)*2.4+.05,0.)*(1.+clamp(bump,-.8,1.4)); vec3 v = normalize(vP-uKam);
        float L = ljus(p,0.)*fagel(p)*cloudShadow(w.xz);
        vec2 q = p-uMe.xy; vec2 l = vec2(dot(q,vec2(-sd.y,sd.x)),dot(q,sd)); float sk = 1.-smoothstep(.022,.060,length(vec2(l.x,l.y+(l.y<0.?0.:l.y*2.)-min(l.y,0.)*.72))); L *= 1.-sk*.85*uMe.w; float ao = 1.-uMe.w*.62*smoothstep(.085,.02,length(q));
        ao *= mix(1.,mix(.50,1.,gang),1.-exp(-dist*.3)*.2);
        vec3 col = al*(SUNC*L*min(sol,2.2)*(.75+.8*pow(max(dot(v,uSun),0.),3.))+himmel(.72)*ao);
        gl_FragColor = vec4(hed(finish(haze(col,w)),p),1.); }` })));
  }

  // --- strån: ett fält som följer kameran, varje strå har sin fasta plats
  const falt = (n: number, seed: number, box: number, seg: number, vs: string) => {
    const g = new THREE.InstancedBufferGeometry(), v: number[] = [], ix: number[] = []; for (let i = 0; i <= seg; i++) { const t = i / seg; if (i < seg) v.push(-1, t, 0, 1, t, 0); else v.push(0, 1, 0); } for (let i = 0; i < seg - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const a = (seg - 1) * 2; ix.push(a, a + 1, a + 2);
    const q = rnd(seed), d = new Float32Array(n * 4); for (let i = 0; i < d.length; i++) d[i] = q(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.setAttribute('iR', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
    const m = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uni, uBox: { value: box } },
      vertexShader: COMMON + ANG + /* glsl */ `attribute vec4 iR; uniform float uBox; varying vec3 vC, vP; varying vec4 vI;
        float h1(vec2 p){ return textureLod(tNoise,p,0.).r; } float h3(vec2 p){ return textureLod(tNoise,p,0.).b; }
        void main(){ vec2 o = iR.xy*uBox, p = o+floor((uKam.xz-o)/uBox+.5)*uBox; vec4 k = karta(p); float D = distance(p,uKam.xz), an = fract(iR.z*7.3)*6.283, y = position.y, R = iR.w; vec2 w = p+uO;
          float H, B, lean; vec3 lo, hi; vec2 dir = vec2(cos(an),sin(an)); ${vs}
          H *= (1.-.75*uLangt)*kant(p); H *= smoothstep(uBox*.5,uBox*.40,D)*step(max(abs(p.x),abs(p.y)),${SIDA / 2 - .3}); 
          float H0 = H; /* inget strå får skymma lämmeln */ vec2 e = uMe.xy-uKam.xz; float t = clamp(dot(p-uKam.xz,e)/max(dot(e,e),1e-4),0.,1.); float skym = smoothstep(.032,.085,distance(p,uKam.xz+e*t)); H *= mix(.12,1.,mix(skym,1.,step(.999,t))); ${n < 20000 ? 'H = H0*smoothstep(.05,.11,distance(p,uKam.xz));' : ''}
          float gu = textureLod(tNoise,(w-uWind*uTime*1.1)/47.,0.).b, blast = uMe.z; vec2 wd = normalize(uWind); vec2 b = dir*lean+wd*(smoothstep(.3,.75,gu)*.34+sin(uTime*(2.6+R*2.4)+iR.z*40.)*.035);
          vec2 fr = p-uFag.xy; b += normalize(fr+1e-3)*blast*smoothstep(1.6,.1,length(fr))*(1.1+.25*sin(uTime*31.+R*30.));
          vec2 lj = p-uLjud.xy; float ll = length(lj), vag = exp(-pow((ll-uLjud.z)/.22,2.))*uLjud.w; b += normalize(lj+1e-3)*vag*1.25;
          vec2 m = p-uMe.xy; float near = smoothstep(.105,.035,length(m)); b += normalize(m+1e-3)*near*1.15; H *= 1.-near*.22;
          float bl = length(b); vec2 bd = b/max(bl,1e-3); float a = min(bl,1.35)*y; float hh = sin(a)/max(min(bl,1.35),1e-3), dd = (1.-cos(a))/max(min(bl,1.35),1e-3); if (bl < .02) { hh = y; dd = 0.; }
          vec3 side = normalize(vec3(-dir.y,0.,dir.x)+vec3(uKam.x-p.x,0.,uKam.z-p.y)*0.); vec3 P = vec3(p.x+bd.x*dd*H,hoj(p)-.004+hh*H,p.y+bd.y*dd*H)+side*position.x*B*step(1e-4,H);
          vP = P; float sway = smoothstep(.4,.8,gu); vI = vec4(ljus(p,(P.y-hoj(p))),y,fagel(p)*cloudShadow(w),clamp((P.y-hoj(p))/.16,0.,1.)); vC = mix(lo,hi,y)*(.8+.4*R+sway*.15*y); vC += vec3(1.1,.80,.34)*vag*y;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(P,1.); }`,
      fragmentShader: FRAG + COMMON + ANG + LJUS + /* glsl */ `varying vec3 vC, vP; varying vec4 vI; void main(){ vec3 v = normalize(vP-uKam), n = normalize(cross(dFdx(vP),dFdy(vP))); float nl = abs(dot(n,uSun)), mot = pow(max(dot(v,uSun),0.),2.5);
        float L = vI.x*vI.z; vec3 c = vC*(SUNC*L*(.22+.62*nl+(1.35*nl+.65)*mot)+himmel(.75)*(.22+.78*vI.w)); c += vC*vec3(1.1,.75,.25)*SUNC*L*mot*vI.y*.35;
        gl_FragColor = vec4(hed(finish(haze(c,vP+vec3(uO.x,uH,uO.y))),vP.xz),1.); }` }))) as THREE.Mesh; return { g, n, m };
  };
  yield; const gras = falt(24000, 31, 6.4, 5, /* glsl */ `float tal = h3(w/9.7)*.6+h1(w/2.3)*.6; H = (.10+.21*R*R+.07*R)*mix(.55,1.35,smoothstep(.35,.8,tal))*smoothstep(.09,.24,k.r+(R-.5)*.05)*(1.-k.g)*(1.-k.b*.9); H *= mix(1.,.62,k.a);
          B = mix(.0011,.0026,fract(R*17.))*mix(1.,.05,y*y)*(1.+D*.28); lean = .18+.75*fract(iR.z*31.); if (k.r < .30) dir = normalize(mix(dir,normalize(vec2(h1((w+vec2(.3,0.))/1.9)-.5,h1((w+vec2(0.,.3))/1.9)-.5)+1e-3),.2));
          float torr = smoothstep(.40,.75,fract(R*5.1+iR.z*3.)*.6+h1(w/3.1)*.55); lo = mix(vec3(.050,.062,.016),vec3(.125,.080,.030),torr); hi = mix(vec3(.150,.185,.035),vec3(.46,.30,.095),torr); hi = mix(hi, vec3(.36,.11,.035), step(.90,fract(R*13.7))*.7); hi = mix(hi, vec3(.62,.47,.18), k.a*.8);`);
  yield; const fin = falt(17000, 77, 1.9, 3, /* glsl */ `float mo = smoothstep(.40,.62,h1(w/1.3)*.6+h3(w/.5)*.5); mo = max(mo,k.b); H = (.010+.024*R)*mix(.6,1.25,mo)*smoothstep(.07,.17,k.r+(R-.5)*.06+k.b)*(1.-k.g); H *= 1.+k.b*.5;
          B = .0013*mix(1.,.25,y); lean = .2+.9*fract(iR.z*31.); lo = vec3(.030,.040,.010); hi = mix(vec3(.21,.15,.055), vec3(.150,.200,.030), mo); hi = mix(hi, vec3(.21,.31,.035), k.b);`);

  // --- det som står still: stenar, hål, dvärgbjörk, ängsull
  yield;
  const S = new Shape(), y0 = (x: number, z: number) => mark(X + x, Z + z) - H0, sten: { x: number; z: number; r: number }[] = [];
  const stone = (x: number, z: number, R: number, hh: number, sj = .25) => { const a = r() * 9, g0: V3 = [.150 + r() * .05, .135 + r() * .04, .130 + r() * .03]; S.ball([x, y0(x, z) + hh * (1 - sj) - hh * .1, z], [R, hh, R * (.75 + r() * .4)], n => { const l = Math.sin(n.x * 5 + a) * Math.sin(n.z * 6 - a) * .5 + .5, up = ss(.1, .8, n.y); let c = mix3(g0, [.27, .255, .17], up * l * .7); c = mix3(c, [.36, .20, .045], ss(.86, .95, Math.sin(n.x * 11 + a * 3) * Math.sin(n.z * 9 + a)) * .8); return mix3(c, [.055, .070, .018], ss(-.05, -.45, n.y)); }, 30, 20, r() * .3); for (let i = S.p.length / 3 - 31 * 21; i < S.p.length / 3; i++) { const o = i * 3, dx = S.p[o] - x, dz = S.p[o + 2] - z, k = 1 + .10 * Math.sin(dx * 9 / R + a) * Math.cos(dz * 7 / R - a) + .05 * Math.sin(S.p[o + 1] * 40 + a); S.p[o] = x + dx * k; S.p[o + 2] = z + dz * k; } sten.push({ x, z, r: R * 1.0 }); };
  for (const [i, { at: [x, z], ut: [ox, oz] }] of HAL.entries()) { yield;
    // en flat sten som tak, ett mörkt hål under och jord som någon har grävt ut
    const tx = -oz, tz = ox, b = y0(x + ox * .14, z + oz * .14), s = i ? .85 : 1.05; stone(x - ox * .20, z - oz * .20, (.21 + r() * .03) * s, .085 * s, 0); sten.pop(); sten.push({ x: x - ox * .24, z: z - oz * .24, r: .16 * s });
    { const o = S.p.length; void o; } const w = .046 * s, hh = .064 * s, M: V3 = [.0035, .0022, .0016];
    S.grid(5, 22, (u, v) => { const an = v * 6.2832, k = u; return S.vert(x + ox * (.012 + .02 * (1 - u)) + tx * Math.cos(an) * w * k, b + Math.max(-.01, hh * .44 + Math.sin(an) * hh * .58 * k), z + oz * (.012 + .02 * (1 - u)) + tz * Math.cos(an) * w * k, M); });
    for (let q = 0; q < 120; q++) { const an = -.3 + r() * (Math.PI + .6), sp = 1.0 + r() * r() * .5, jx = Math.cos(an) * w * 1.12 * sp, jy = hh * .44 + Math.sin(an) * hh * .64 * sp, R = .003 + r() * r() * .012, k = r(), f = .8 + r() * .4; S.ball([x + tx * jx + ox * (.018 + r() * .02), b + Math.max(0, jy), z + tz * jx + oz * (.018 + r() * .02)], [R * (1 + r() * .7), R * .8, R], () => k < .15 ? [.19 * f, .17 * f, .16 * f] : [(.095 + k * .06) * f, (.058 + k * .035) * f, (.034 + k * .02) * f], 7, 5, r()); }
    for (let q = 0; q < 70; q++) { const d = .04 + r() * .22, sx = (r() * 2 - 1) * (.05 + d * .5), R = .0015 + r() * r() * .007, px = x + ox * d + tx * sx, pz = z + oz * d + tz * sx, k = r(); S.ball([px, y0(px, pz) + R * .3, pz], [R * (1 + r()), R * .8, R * (1 + r())], () => [.09 + k * .08, .055 + k * .05, .032 + k * .03], 6, 4, r()); }
    for (let q = 0; q < 26; q++) { const a = r() * 6.28, d = r() * .09, p = new THREE.Vector3(x - ox * .03 + Math.cos(a) * d, b + hh * 1.15 + r() * .012, z - oz * .03 + Math.sin(a) * d); S.stick(p, p.clone().add(new THREE.Vector3(ox * (.05 + r() * .05) + (r() - .5) * .08, -.02 + r() * .03, oz * (.05 + r() * .05) + (r() - .5) * .08)), .0009, r() < .5 ? [.30, .21, .09] : [.10, .07, .035]); }
  }
  for (let i = 0; i < 44; i++) { yield; const x = (r() - .5) * 13.5, z = (r() - .5) * 13.5, R = .04 + r() * r() * .26; if (stig(x, z) < R + .10 || MAT.some(m => Math.hypot(m[0] - x, m[1] - z) < R + .35) || HAL.some(m => Math.hypot(m.at[0] - x, m.at[1] - z) < R + .4)) { i -= r() < .8 ? 1 : 0; continue; } stone(x, z, R, R * (.45 + r() * .4)); }
  // dvärgbjörk i höstfärger och ängsull med vita tofsar
  const bush = (x: number, z: number, hh: number) => { const y = y0(x, z), n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = r() * 6.28, l = .35 + r() * .5; let p = new THREE.Vector3(x, y - .01, z); const L = 5; for (let k = 0; k < L; k++) { const q = p.clone().add(new THREE.Vector3(Math.cos(a) * l * hh / L * (1 + (r() - .5) * .8), hh / L * (1 - k * .10), Math.sin(a) * l * hh / L * (1 + (r() - .5) * .8))); S.stick(p, q, .0030 * (1 - k / L * .6), [.060, .034, .026]); if (k) for (let b = 0; b < 4; b++) leaf(p.clone().lerp(q, r()), r); p = q; } } };
  const leaf = (p: THREE.Vector3, r: () => number) => { const a = r() * 6.28, R = .0085 + r() * .0065, u = new THREE.Vector3(Math.cos(a), .25 + r() * .6, Math.sin(a)).normalize(), w = new THREE.Vector3(-u.z, (r() - .5) * .8, u.x).normalize(), k = r(), c: V3 = k < .45 ? [.50, .085, .018] : k < .8 ? [.56, .25, .030] : [.23, .24, .045], o = p.clone().addScaledVector(u, .004); const id: number[] = [S.vert(o.x + u.x * R, o.y + u.y * R - R * .15, o.z + u.z * R, c)]; for (let i = 0; i <= 8; i++) { const q = i / 8 * 6.2832, z = R * (1 + .10 * Math.cos(q * 4)); id.push(S.vert(o.x + u.x * R + (u.x * Math.cos(q) + w.x * Math.sin(q)) * z, o.y + u.y * R + (u.y * Math.cos(q) + w.y * Math.sin(q)) * z, o.z + u.z * R + (u.z * Math.cos(q) + w.z * Math.sin(q)) * z, mix3(c, [c[0] * .6, c[1] * .6, c[2] * .6], i % 2))); } for (let i = 1; i <= 8; i++) S.ix.push(id[0], id[i], id[i + 1]); };
  for (let i = 0; i < 46; i++) { yield; const x = (r() - .5) * 13, z = (r() - .5) * 13; if (stig(x, z) < .14 || HAL.some(m => Math.hypot(m.at[0] - x, m.at[1] - z) < .35)) { i--; continue; } bush(x, z, .10 + r() * .16); }
  const ull = new Shape(); for (let i = 0; i < 90; i++) { yield; const c = i < 8 ? [0, 0] : [Math.sin(Math.floor(i / 9) * 2.4) * (2 + Math.floor(i / 9) * .5), Math.cos(Math.floor(i / 9) * 2.4) * (2 + Math.floor(i / 9) * .5)], x = c[0] + (r() - .5) * 1.4, z = c[1] + (r() - .5) * 1.4; if (stig(x, z) < .09) continue; const y = y0(x, z), hh = .20 + r() * .13, a = r() * 6.28, t = new THREE.Vector3(x + Math.cos(a) * .03, y + hh, z + Math.sin(a) * .03); S.stick(new THREE.Vector3(x, y, z), t, .0011, [.24, .20, .07]); for (let q = 0; q < 30; q++) { const b = r() * 6.28, u = r(), d = new THREE.Vector3(Math.cos(b) * (.35 + .65 * u), .75 - u * 1.25, Math.sin(b) * (.35 + .65 * u)), l = .011 + r() * .010; ull.stick(t, t.clone().addScaledVector(d, l), .0016, [.66, .60, .52]); } }
  const fast = (g: THREE.BufferGeometry, mjuk: number) => add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uni, uMjuk: { value: mjuk } },
    vertexShader: COMMON + ANG + 'attribute vec3 aC; varying vec3 vC, vN, vP; void main(){ vP = position; vC = aC; vN = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: FRAG + COMMON + ANG + LJUS + /* glsl */ `uniform float uMjuk; varying vec3 vC, vN, vP; void main(){ vec3 v = normalize(vP-uKam), n = normalize(vN); if (dot(n,v) > 0.) n = -n; float lov = step(.4,vC.r)*(1.-uMjuk), ste = step(.10,vC.b)*(1.-uMjuk);
      float a = texture2D(tNoise,vP.xz/.31+vP.y*3.1).b, b = texture2D(tNoise,vP.zy/.083+vP.x*7.).r, c = texture2D(tNoise,vP.xy/.027+vP.z*9.).b; n = normalize(n+vec3(a-.5,b-.5,c-.5)*ste*.9); vec3 al = vC*mix(1.,(.75+.55*a+.4*b+.35*c),ste+.3*(1.-lov)*(1.-ste));
      float hg = vP.y-hoj(vP.xz), L = ljus(vP.xz,hg)*fagel(vP.xz)*cloudShadow(vP.xz+uO), nl = max(dot(n,uSun)*.85+.15,0.), mot = pow(max(dot(v,uSun),0.),2.5), k = step(.006,vC.r); nl = mix(nl, .35+.65*abs(dot(n,uSun)), lov);
      vec3 col = al*(SUNC*L*(nl+lov*mot*1.5+uMjuk*(.4+mot*1.6+pow(1.-abs(dot(n,v)),2.)*.8))+himmel(.5+.5*n.y)*(.45+.75*smoothstep(-.02,.10,hg))+SUNC*.10*fagel(vP.xz)*ste)*k*(.5+.5*fagel(vP.xz)); gl_FragColor = vec4(finish(haze(col,vP+vec3(uO.x,uH,uO.y))),1.); }` })));
  yield; const S0 = yield* S.geos(); yield; fast(S0, 0); yield; fast(yield* ull.geos(), 1); yield;

  // --- fröna som visar vägen
  const n = 90, sp = new Float32Array(n * 3).map((_, i) => { const v = Math.sin(i * 91.7 + 5) * 43758.5453; return v - Math.floor(v); }), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const fu: Shared = { ...uni, uV: { value: Array.from({ length: 16 }, () => new THREE.Vector2()) }, uA: { value: 0 }, uPx: { value: 1 } }, fro = add(new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: COMMON + ANG + /* glsl */ `uniform vec2 uV[16]; uniform float uA, uPx; varying float vA; void main(){ vec2 q; float up, a; if (position.x < .7) { float k = fract(position.y+uTime*.10), j = k*15., f = fract(j); int i = int(j); q = mix(uV[i],uV[min(i+1,15)],f); q += vec2(sin(k*31.+position.z*6.3),cos(k*27.+position.z*9.))*.022; up = .020+.055*position.z+.008*sin(uTime*2.+position.y*40.); a = smoothstep(0.,.10,k)*smoothstep(1.,.8,k); }
        else { float an = position.y*6.283+uTime*(.6+position.z*.5), y = fract(position.z*7.+uTime*.13); q = uV[15]+vec2(cos(an),sin(an))*(.06+.07*fract(position.x*31.)); up = .02+y*.30; a = smoothstep(0.,.1,y)*smoothstep(1.,.5,y); }
        vec3 p = vec3(q.x,hoj(q)+up,q.y); float e = distance(p,uKam); vA = a*uA*smoothstep(.10,.28,e); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*(.0042+.0050*position.z)/e,2.2,uPx*.03); }`,
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(1.,.74,.36)*smoothstep(.5,.03,d)*vA*1.35,1.); }' }))); fro.renderOrder = 8;

  /** Kortaste vägen på stigarna: en graf av alla stigpunkter. */
  const pts = STIGAR.flat(), ed: number[][] = pts.map(() => []); { let o = 0; for (const s of STIGAR) { for (let i = 1; i < s.length; i++) { ed[o + i - 1].push(o + i); ed[o + i].push(o + i - 1); } o += s.length; } for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < .05 && !ed[i].includes(j)) { ed[i].push(j); ed[j].push(i); } }
  const narm = (x: number, z: number) => { let b = 0, d = 1e9; for (let i = 0; i < pts.length; i++) { const e = Math.hypot(pts[i][0] - x, pts[i][1] - z); if (e < d) { d = e; b = i; } } return b; };
  const dist = (to: P2) => { const t = narm(...to), d = new Float32Array(pts.length).fill(1e9); d[t] = 0; const q = [t]; while (q.length) { const i = q.shift()!; for (const j of ed[i]) { const e = d[i] + Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (e < d[j] - 1e-6) { d[j] = e; q.push(j); } } } return d; };
  const cache = new Map<P2, Float32Array>(), field = (to: P2) => cache.get(to) ?? cache.set(to, dist(to)).get(to)!;
  return {
    group, O, mark, stig, uni, sten, MAT, H0,
    detail(k: number) { gras.g.instanceCount = Math.floor(gras.n * (.32 + .68 * k)); fin.g.instanceCount = Math.floor(fin.n * (.3 + .7 * k)); },
    /** Vägen från en plats till ett mål, i steg om ungefär step meter. */
    vag(x: number, z: number, to: P2, step: number, max: number) { const f = field(to); let i = narm(x, z), l = 0; const out: P2[] = [[x, z]]; let last = pts[i]; for (let k = 0; k < 600 && out.length < max; k++) { let b = -1; for (const j of ed[i]) if (f[j] < f[i] && (b < 0 || f[j] < f[b])) b = j; if (b < 0) { out.push([...to]); break; } i = b; l += Math.hypot(pts[i][0] - last[0], pts[i][1] - last[1]); last = pts[i]; if (l > step) { l = 0; out.push(pts[i]); } } return out; },
    langd(x: number, z: number, to: P2) { const i = narm(x, z); return field(to)[i] + Math.hypot(pts[i][0] - x, pts[i][1] - z); },
    fron(v: P2[] | null, dt: number, px: number) { const A = fu.uA; A.value += ((v ? 1 : 0) - A.value) * (1 - Math.exp(-3 * dt)); fu.uPx.value = px; fro.visible = A.value > .02; if (v) { const u = fu.uV.value as THREE.Vector2[]; for (let i = 0; i < 16; i++) { const p = v[Math.min(i, v.length - 1)]; u[i].x += (p[0] - u[i].x) * Math.min(1, dt * 6); u[i].y += (p[1] - u[i].y) * Math.min(1, dt * 6); } } },
  };
}
