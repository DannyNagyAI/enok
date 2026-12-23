import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import type { Shared } from './data';

/* Kungsörn, byggd fjäder för fjäder. Framåt är -z, höger +x. Mått i meter.
   Ben: 0 kropp, 1 huvud, 2 stjärt, 3-5 höger arm/underarm/hand, 6-8 vänster. */
const ELBOW = .30, WRIST = .55;
type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

class Builder {
  p: number[] = []; c: number[] = []; b: number[] = []; w: number[] = []; f: number[] = []; ix: number[] = [];
  /** f: (längs fjädern, tvärs, fjäder-id, böjlighet) */
  vert(p: V3, c: V3, b: number[], w: number[], f: number[]) {
    this.p.push(...p); this.c.push(...c); this.b.push(b[0], b[1], b[2] ?? 0); this.w.push(w[0], w[1], w[2] ?? 0); this.f.push(...f);
    return this.p.length / 3 - 1;
  }
  grid(nu: number, nv: number, fn: (u: number, v: number) => number, flip = false) {
    const id: number[][] = [];
    for (let i = 0; i <= nu; i++) { id.push([]); for (let j = 0; j <= nv; j++) id[i].push(fn(i / nu, j / nv)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]];
      if (flip) this.ix.push(a, c, b, a, d, c); else this.ix.push(a, b, c, a, c, d);
    }
  }
}

const DARK: V3 = [.034, .021, .015], BROWN: V3 = [.062, .040, .027], TAWNY: V3 = [.175, .116, .068], GOLD: V3 = [.30, .175, .075], GREY: V3 = [.085, .070, .060];
const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function geometry() {
  const B = new Builder();
  // --- kropp och huvud: mjuka tvärsnitt [z, y, bredd, höjd]
  const S = [[-.505, -.030, .004, .006], [-.490, -.012, .011, .017], [-.462, .003, .018, .024], [-.445, .010, .027, .030], [-.415, .017, .042, .041], [-.375, .018, .051, .048],
    [-.325, .010, .055, .054], [-.27, .000, .066, .064], [-.20, -.006, .087, .080], [-.11, -.012, .102, .094], [0, -.014, .100, .090], [.11, -.008, .080, .070], [.21, 0, .055, .046], [.30, .004, .036, .022], [.37, .004, .016, .008]];
  const sec = (t: number) => {
    const x = t * (S.length - 1), i = Math.min(S.length - 2, x | 0), f = x - i;
    const g = (k: number) => { const a = S[Math.max(0, i - 1)][k], b = S[i][k], c = S[i + 1][k], d = S[Math.min(S.length - 1, i + 2)][k]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
    return [g(0), g(1), g(2), g(3)];
  };
  B.grid(42, 16, (u, v) => {
    const [z, y, rx, ry] = sec(u), a = v * Math.PI * 2, sx = Math.sin(a), cy = Math.cos(a);
    const head = ss(-.20, -.36, z);
    let c: V3 = lerp3(BROWN, DARK, ss(.3, -.6, cy) * .5);
    c = lerp3(c, GOLD, ss(-.15, -.31, z) * ss(-.55, .5, cy) * (1 - ss(-.385, -.425, z) * .75)); // guldnacke, mörkare ansikte
    if (z < -.45) c = lerp3(c, [.42, .27, .06], ss(-.455, -.459, z)); // vaxhud
    if (z < -.464) c = lerp3(c, [.022, .022, .028], ss(-.464, -.469, z)); // näbb
    return B.vert([sx * rx, y + cy * ry, z], c, [0, 1, 0], [1 - head, head, 0], [u * 15, v * 12, -1, 0]);
  });
  // ögon under ett bestämt ögonbryn
  for (const s of [-1, 1]) {
    const o: V3 = [s * .0365, .030, -.418];
    B.grid(6, 5, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI; return B.vert([o[0] + Math.cos(e) * Math.cos(a) * .0085, o[1] + Math.sin(e) * .0085, o[2] + Math.cos(e) * Math.sin(a) * .0085], [.03, .016, .008], [1, 0, 0], [1, 0, 0], [0, 0, -2, 0]); });
    B.grid(4, 1, (u, v) => { const z = mix(-.442, -.385, u); return B.vert([s * mix(.018, .0405, v), mix(.052, .0385, v) - .010 * ss(.55, 0, u), z], lerp3(BROWN, GOLD, .25), [1, 0, 0], [1, 0, 0], [u, v, -1, 0]); }, s > 0);
  }
  // fjäder: böjd skiva med skaft i mitten
  const feather = (root: V3, dir: number, len: number, wid: number, lift: number, id: number, flex: number, col: (t: number, c: number) => V3, bw: (x: number) => [number[], number[]], side: number, slot = 0, curve = 0) => {
    B.grid(8, 2, (u, v) => {
      const c = v * 2 - 1, t = u;
      let hw = wid * Math.pow(Math.sin(Math.PI * mix(.16, 1, Math.pow(t, 1.25))), .5) * (t > .97 ? .55 : 1);
      if (slot) hw *= mix(1, .60, ss(.40, .62, t)); // handpennornas "fingrar"
      const a = dir + curve * t * t, lx = Math.cos(a), lz = Math.sin(a);
      const x = root[0] + lx * len * t - lz * hw * c, z = root[2] + lz * len * t + lx * hw * c;
      const y = root[1] + lift * t - Math.abs(c) * hw * .16 + c * hw * .10;
      const [bi, we] = bw(side === 2 ? x : root[0] + lx * len * t * .15);
      return B.vert([side === 2 ? x : side * x, y, z], col(t, c), bi, we, [t, c, id, flex * t * t]);
    }, side === -1);
  };
  // --- stjärt: tolv pennor, svagt kilformad
  for (let i = 0; i < 12; i++) {
    const k = (i - 5.5) / 5.5, a = Math.PI / 2 - k * .30;
    feather([k * .030, .006 - Math.abs(k) * .006 + (i % 2) * .0012, .26], a, .335 - Math.abs(k) * .03, .034, 0, 40 + i, .25, (t) => lerp3(lerp3([.17, .14, .11], GREY, ss(0, .4, t)), DARK, ss(.55, .78, t)), () => [[2, 0, 0], [1, 0, 0]], 2);
  }
  // --- vingar
  for (const s of [1, -1]) {
    const o = s === 1 ? 3 : 6;
    const bw = (x: number): [number[], number[]] => { const e = ss(ELBOW - .11, ELBOW + .11, x), w = ss(WRIST - .09, WRIST + .09, x), r = ss(.10, .02, x) * .7; return [[o, o + 1, o + 2], [(1 - e) + r * 0, e * (1 - w), e * w]]; };
    const lead = (x: number) => mix(-.135, -.175, ss(0, .16, x)) - .055 * ss(.22, WRIST, x) + .16 * Math.pow(Math.max(0, x - WRIST - .02) / .3, 1.5);
    // armens ovan- och undersida med täckfjädrar
    for (const up of [1, -1]) B.grid(22, 8, (u, v) => {
      const x = mix(.015, .80, u), ch = mix(.235, .175, ss(.05, .5, x)) * (1 - .86 * ss(.60, .80, x));
      const tip = 1 - ss(.60, .80, x), thick = (.10 + .90 * tip) * mix(.034, .012, Math.pow(u, .7)) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, .72) * .98 + .001)), .9);
      const z = lead(x) + ch * v, y = .018 + thick * (up > 0 ? 1 : -.40) + .020 * tip * Math.sin(v * 2.2) + (up > 0 ? .002 : -.002);
      let c: V3 = up > 0 ? lerp3(BROWN, TAWNY, ss(.25, .55, v) * ss(.95, .72, v) * ss(.62, .3, x) * .95) : lerp3(BROWN, DARK, v * .5);
      if (up > 0) c = lerp3(c, DARK, ss(.45, .75, x) * .55);
      const [bi, we] = bw(x);
      return B.vert([s * x, y, z], c, bi, we, [v * 6, u * 20, up > 0 ? -1 : -3, 0]);
    }, (up > 0) !== (s > 0));
    // armpennor
    for (let i = 0; i < 15; i++) {
      const x = mix(.03, .60, i / 14), z = lead(x) + .12;
      const len = mix(.255, .27, Math.sin(i / 14 * 3.1)) - .03 * ss(3, 0, i);
      feather([x, .020 - i * .0007, z], Math.PI / 2 - mix(-.10, .16, i / 14), len, .031, -.022, i, .10,
        (t, c) => lerp3(lerp3(TAWNY, GREY, ss(.1, .5, t)), DARK, Math.max(ss(.62, .85, t), ss(.4, 1, c) * .3)), bw, s);
    }
    // handpennor: korta bakåt, långa utåt som fingrar
    for (let i = 0; i < 10; i++) {
      const k = i / 9, x = mix(.60, .735, Math.pow(k, .8)), z = lead(x) + mix(.115, .012, k);
      const a = mix(1.36, .12, Math.pow(k, .82)), len = [.275, .31, .35, .395, .435, .465, .475, .455, .405, .32][i];
      feather([x, .014 - i * .0004, z], a, len, mix(.040, .036, k), 0, 20 + i, mix(.35, 1, k), (t) => lerp3(lerp3([.16, .135, .11], GREY, ss(.12, .42, t)), [.022, .015, .013], ss(.42, .66, t)), bw, s, i > 3 ? 1 : 0, mix(.0, .16, k));
    }
    // vinglov
    feather([.60, .030, lead(.60) + .012], .22, .15, .018, .006, 33, .2, () => DARK, bw, s);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 3));
  g.setAttribute('aB', new THREE.Float32BufferAttribute(B.b, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(B.w, 3));
  g.setAttribute('aF', new THREE.Float32BufferAttribute(B.f, 4)); g.setIndex(B.ix); g.computeVertexNormals();
  return g;
}

export type Pose = { flap: number; amp: number; fold: number; turn: number; lookYaw: number; lookPitch: number; tail: number; load: number; time: number };

export class Eagle {
  mesh: THREE.Mesh;
  private rig = Array.from({ length: 9 }, () => new THREE.Object3D());
  private mats = Array.from({ length: 9 }, () => new THREE.Matrix4());
  private rest: THREE.Matrix4[] = [];
  private uni: Shared;

  constructor(shared: Shared) {
    const r = this.rig;
    r[1].position.set(0, .0, -.24); r[2].position.set(0, .004, .26);
    for (const [o, s] of [[3, 1], [6, -1]]) {
      r[o].position.set(s * .045, .018, -.06); r[o + 1].position.set(s * (ELBOW - .045), 0, 0); r[o + 2].position.set(s * (WRIST - ELBOW), 0, -.03);
      r[0].add(r[o]); r[o].add(r[o + 1]); r[o + 1].add(r[o + 2]); r[o].rotation.order = r[o + 1].rotation.order = r[o + 2].rotation.order = 'YZX';
    }
    r[0].add(r[1], r[2]); r[1].rotation.order = 'YXZ'; r[0].updateMatrixWorld(true);
    this.rest = r.map(o => o.matrixWorld.clone().invert());
    this.uni = { ...shared, uB: { value: this.mats }, uFlex: { value: new THREE.Vector4() }, uSpread: { value: 0 }, uLit: { value: 1 } };
    this.mesh = new THREE.Mesh(geometry(), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: this.uni,
      vertexShader: COMMON + /* glsl */ `
        attribute vec3 aC, aB, aW; attribute vec4 aF; uniform mat4 uB[9]; uniform vec4 uFlex; uniform float uSpread;
        varying vec3 vC, vN, vW; varying vec4 vF; varying float vUp;
        void main(){
          vec3 p = position, n = normal; float id = aF.z;
          if (id >= 20. && id < 33.) {                                   /* fingrarna fjädrar och darrar */
            float k = (id-20.)/9.; float side = sign(p.x);
            p.y += aF.w*(uFlex.x*(.35+.65*k)+sin(uTime*(17.+k*9.)+id*2.1+side)*.008*uFlex.y);
            p.z += aF.x*aF.x*uSpread*(.5-k)*.05;
          } else if (id >= 0. && id < 20.) p.y += aF.w*(uFlex.x*.4+sin(uTime*13.+id*.9+p.x*3.)*.03*uFlex.y);
          else if (id >= 40.) { float k = (id-45.5)/5.5; float an = k*uFlex.z*aF.x; p.x += an*.20; p.z -= abs(an)*.05; p.y += k*k*.012*aF.x; }
          mat4 M = uB[int(aB.x)]*aW.x+uB[int(aB.y)]*aW.y+uB[int(aB.z)]*aW.z;
          vec4 w = modelMatrix*(M*vec4(p,1.)); vW = w.xyz; vN = normalize(mat3(modelMatrix)*(mat3(M)*n)); vUp = n.y; vC = aC; vF = aF;
          gl_Position = projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `
        varying vec3 vC, vN, vW; varying vec4 vF; varying float vUp; uniform float uLit;
        void main(){
          vec3 v = normalize(vW-uCam), n = normalize(vN); bool flight = vF.z >= 0.; bool eye = vF.z < -1.5 && vF.z > -2.5;
          if (dot(n,v) > 0. ) n = -n;
          vec3 a = vC;
          if (flight) {                                                   /* skaft, strålar och vattrade band */
            float c = abs(vF.y); a *= 1.+.22*sin((vF.x*1.6+c*.55)*46.)*(1.-c*.5);
            a = mix(a, a*1.6, smoothstep(.09,.02,c)); a *= mix(1.,.55,smoothstep(.70,1.,c));
          } else if (!eye) {                                              /* fjällmönster av täckfjädrar */
            vec2 q = vF.xy; q.y += .5*mod(floor(q.x),2.); vec2 f = fract(q)-vec2(0.,.5); float e = f.x+f.y*f.y*1.5;
            float edge = smoothstep(.55,.98,e)*(1.-smoothstep(.98,1.12,e)); a *= .80+.32*fract(sin(dot(floor(q),vec2(12.99,78.2)))*437.5); a = mix(a, a*1.5, edge*.6);
          }
          float nl = dot(n,uSun), dif = max(nl*.86+.14,0.); dif *= dif*.35+.65;
          float ndv = max(dot(-v,n),0.), sd = max(dot(v,uSun),0.);
          vec3 c = a*(SUNC*1.12*dif*uLit+skyAmb(.5+.5*n.y)*1.25);
          c += a*vec3(.30,.17,.08)*max(-n.y,0.)*uLit;                      /* studs från marken */
          c += SUNC*uLit*pow(1.-ndv,3.5)*(.05+.30*sd)*(.25+a*3.);          /* solkant */
          if (flight) c += SUNC*uLit*(a*1.5+vec3(.035,.016,.004))*pow(sd,2.)*max(-nl,0.)*1.3; /* ljus genom fjädrarna */
          if (eye) { vec3 h = normalize(uSun-v); c = vec3(.02)+a*.6+pow(max(dot(normalize(vN),h),0.),60.)*2.5; }
          gl_FragColor = vec4(finish(haze(c,vW)),1.);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -1;
  }

  pose(p: Pose, lit: number) {
    const r = this.rig, s = Math.sin, f = p.flap, A = p.amp, F = p.fold;
    const down = s(f), up01 = .5 - .5 * Math.cos(f); void up01;
    const rise = Math.max(0, Math.cos(f)); // vingen på väg upp: knyt handen
    // vila: svagt V, vingarna bågnar mer när de bär mer
    const breathe = s(p.time * .9) * .012;
    for (const [o, sg] of [[3, 1], [6, -1]]) {
      const t = p.turn * sg; // + = ytterving vid högersväng är vänster
      const sh = .13 + breathe + .10 * p.load + down * A * .62 + F * .10 - t * .05;
      const el = -.05 + .03 * p.load + s(f - .55) * A * .30 - rise * A * .16 - F * .22;
      const ha = .015 + .08 * p.load + s(f - 1.05) * A * .46 - rise * A * .30 - F * .10 - t * .04;
      r[o].rotation.set(-.03 - Math.cos(f) * A * .20 + t * .10, sg * (F * .42 + rise * A * .06), sg * sh);
      r[o + 1].rotation.set(-Math.cos(f) * A * .10 + t * .05, sg * (-F * .95 - rise * A * .20), sg * el);
      r[o + 2].rotation.set(-Math.cos(f) * A * .16, sg * (-F * 1.05 - rise * A * .34), sg * ha);
      r[o].position.y = .018;
    }
    r[1].rotation.set(p.lookPitch, p.lookYaw, p.lookYaw * -.12);
    r[2].rotation.set(-.03 + p.load * -.05, 0, p.tail);
    r[0].position.y = -down * A * .055; r[0].rotation.x = Math.cos(f) * A * .035;
    r[0].updateMatrixWorld(true);
    for (let i = 0; i < 9; i++) this.mats[i].multiplyMatrices(r[i].matrixWorld, this.rest[i]);
    (this.uni.uFlex.value as THREE.Vector4).set(.13 + .12 * p.load - Math.cos(f) * A * .10 + Math.max(0, -Math.cos(f)) * A * .16, 1, mix(.9, .1, F) + Math.abs(p.turn) * .5, 0);
    this.uni.uSpread.value = 1 - F; this.uni.uLit.value = lit;
  }
}
