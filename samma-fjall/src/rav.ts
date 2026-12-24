import * as THREE from 'three';
import { direkt, type Steg } from './jamn';
import { COMMON, FRAG } from './glsl';
import type { Land, Shared } from './data';

/* Fjällräv i sommardräkt. En mjuk kropp formad ur runda volymer, med skelett, tassar som står på marken
   och päls i lager som solen lyser igenom. Framåt är -z, höger +x. Mått i meter. */
export type V3 = [number, number, number];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ben: 0 kors, 1 rygg, 2 bringa, 3 hals, 4 huvud, 5 käke, 6-7 öron, 8-10 vänster fram, 11-13 höger fram, 14-17 vänster bak, 18-21 höger bak, 22-26 svans */
export const BONES = 27, HEAD: V3 = [0, .342, -.262], NECK: V3 = [0, .262, -.160], TAIL: V3 = [0, .262, .190], TSEG = .080;
const EAR: V3 = [.0235, .029, .008], JAW: V3 = [0, -.014, -.012];
const F: V3[] = [[.046, .228, -.140], [.052, .148, -.100], [.048, .058, -.142], [.048, .014, -.150]];
const H: V3[] = [[.044, .238, .140], [.058, .158, .096], [.050, .086, .204], [.050, .016, .176]];

/** Rundade koner: [från, till, radie, radie, ben, hur mjukt den växer ihop] */
export type Cone = [V3, V3, number, number, number, number];
const side = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];
const BODY: Cone[] = [
  [[0, .232, -.140], [0, .236, -.040], .062, .066, 2, .03], [[0, .238, -.040], [0, .254, .100], .064, .054, 1, .03], [[0, .252, .095], [0, .248, .160], .058, .050, 0, .03],
  [NECK, [0, .328, -.240], .050, .038, 3, .03], [[0, .215, -.170], [0, .270, -.205], .036, .034, 3, .03],
];
for (const [s, f, h] of [[-1, 8, 14], [1, 11, 18]]) {
  BODY.push([side(F[0], s), side(F[1], s), .036, .022, f, .022], [side(F[1], s), side(F[2], s), .0205, .0135, f + 1, .010], [side(F[2], s), side(F[3], s), .0138, .0130, f + 2, .008], [side(F[3], s), [F[3][0] * s, .013, F[3][2] - .026], .0155, .0150, f + 2, .008]);
  BODY.push([side(H[0], s), side(H[1], s), .046, .030, h, .024], [side(H[1], s), side(H[2], s), .027, .0128, h + 1, .012], [side(H[2], s), side(H[3], s), .0126, .0122, h + 2, .008], [side(H[3], s), [H[3][0] * s, .013, H[3][2] - .034], .0150, .0148, h + 3, .008]);
}
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z];
const SKULL: Cone[] = [
  [h(0, .004, .012), h(0, .005, -.012), .039, .036, 4, .02], [h(0, -.005, -.024), h(0, -.0135, -.086), .0215, .0082, 4, .018], [h(0, -.010, .02), h(0, -.030, .045), .036, .036, 4, .02],
  [h(-.020, -.010, -.002), h(-.026, -.012, .014), .0245, .026, 4, .016], [h(.020, -.010, -.002), h(.026, -.012, .014), .0245, .026, 4, .016],
  [h(-.013, .017, -.022), h(-.016, .018, -.012), .014, .016, 4, .012], [h(.013, .017, -.022), h(.016, .018, -.012), .014, .016, 4, .012],
];
const TAILS: Cone[] = Array.from({ length: 5 }, (_, i): Cone => { const r = [.018, .029, .035, .033, .024, .009]; return [[0, TAIL[1], TAIL[2] + i * TSEG], [0, TAIL[1], TAIL[2] + (i + 1) * TSEG], r[i], r[i + 1], 22 + i, .02]; });

/** hur högt över marken varje svansled vilar */ const TJOCK = [.036, .044, .044, .036, .022];

const cone = (c: Cone, x: number, y: number, z: number) => {
  const [a, b, r0, r1] = c, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (r0 + (r1 - r0) * t);
};
const field = (cs: Cone[]) => (x: number, y: number, z: number) => { let d = 1; for (const c of cs) { const e = cone(c, x, y, z), k = c[5], q = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - q * q * k * .25; } return d; };

/** Ytnät runt en mjuk volym: en punkt per ruta som ytan går igenom. */
export function* nets(f: (x: number, y: number, z: number) => number, lo: V3, hi: V3, q: number, vert: (p: V3, n: V3) => number, tri: (a: number, b: number, c: number) => void): Steg {
  const [X, Y, Z] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / q) + 1), v = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), at = (i: number, j: number, k: number) => (k * Y + j) * X + i;
  for (let k = 0; k < Z; k++, yield) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) v[at(i, j, k)] = f(lo[0] + i * q, lo[1] + j * q, lo[2] + k * q);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = .001;
  for (let k = 0; k < Z - 1; k++, yield) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const s = [0, 1, 2, 3, 4, 5, 6, 7].map(m => v[at(i + (m & 1), j + (m >> 1 & 1), k + (m >> 2))]); let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of E) if (s[a] < 0 !== s[b] < 0) { const t = s[a] / (s[a] - s[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
    if (!n) continue; const P: V3 = [lo[0] + (i + x / n) * q, lo[1] + (j + y / n) * q, lo[2] + (k + z / n) * q], N = new THREE.Vector3(f(P[0] + e, P[1], P[2]) - f(P[0] - e, P[1], P[2]), f(P[0], P[1] + e, P[2]) - f(P[0], P[1] - e, P[2]), f(P[0], P[1], P[2] + e) - f(P[0], P[1], P[2] - e)).normalize();
    id[at(i, j, k)] = vert(P, [N.x, N.y, N.z]);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } };
  for (let k = 1; k < Z - 1; k++, yield) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) {
    const s = v[at(i, j, k)] < 0; if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
}

export class Build {
  p: number[] = []; n: number[] = []; c: number[] = []; b: number[] = []; w: number[] = []; l: number[] = []; d: number[] = []; k: number[] = []; ix: number[] = []; fur: number[] = [];
  vert(p: V3, n: V3, c: V3, b: number[], w: number[], len: number, d: V3, k = 0) { this.p.push(...p); this.n.push(...n); this.c.push(...c); this.b.push(...[0, 1, 2, 3].map(i => b[i] ?? 0)); this.w.push(...[0, 1, 2, 3].map(i => w[i] ?? 0)); this.l.push(len); this.d.push(...d); this.k.push(k); return this.p.length / 3 - 1; }
  tri(a: number, b: number, c: number, fur: boolean) { this.ix.push(a, b, c); if (fur) this.fur.push(a, b, c); }
  grid(nu: number, nv: number, f: (u: number, v: number) => number, fur: boolean) { const id: number[][] = []; for (let i = 0; i <= nu; i++) { id.push([]); for (let j = 0; j <= nv; j++) id[i].push(f(i / nu, j / nv)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [a, b, c, d] = [id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]]; this.tri(a, b, c, fur); this.tri(a, c, d, fur); } }
  ball(o: V3, r: V3, c: (n: V3) => V3, bone: number, len: number, k = 0, nu = 14, nv = 10) { this.grid(nu, nv, (u, v) => { const a = u * 6.2832, b = v * Math.PI, n: V3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], m = new THREE.Vector3(n[0] / r[0], n[1] / r[1], n[2] / r[2]).normalize(); return this.vert([o[0] + n[0] * r[0], o[1] + n[1] * r[1], o[2] + n[2] * r[2]], [m.x, m.y, m.z], c(n), [bone], [1], len, [0, -.3, 1], k); }, len > 0); }
  *skin(cs: Cone[], q: number, paint: (p: V3, n: V3) => { c: V3; len: number; d: V3 }, extra = 0): Steg {
    const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9]; for (const c of cs) for (const [a, r] of [[c[0], c[2]], [c[1], c[3]]] as [V3, number][]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i] - r - q * 2 - extra); hi[i] = Math.max(hi[i], a[i] + r + q * 2 + extra); }
    yield* nets(field(cs), lo, hi, q, (P, nn) => {
      const near = cs.map(c => [cone(c, ...P), c[4]]).sort((a, b) => a[0] - b[0]), bs: number[] = [], ws: number[] = []; for (const [d, b] of near) { const w = Math.exp(-(d - near[0][0]) / .011), o = bs.indexOf(b); if (o >= 0) ws[o] += w; else if (bs.length < 4) { bs.push(b); ws.push(w); } } const sum = ws.reduce((a, b) => a + b);
      const g = paint(P, nn); return this.vert(P, nn, g.c, bs, ws.map(w => w / sum), g.len, g.d);
    }, (a, b, c) => this.tri(a, b, c, true));
  }
  geo(ix: number[]) { const g = new THREE.BufferGeometry(), A = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); A('position', this.p, 3); A('normal', this.n, 3); A('aC', this.c, 3); A('aB', this.b, 4); A('aW', this.w, 4); A('aL', this.l, 1); A('aD', this.d, 3); A('aK', this.k, 1); g.setIndex(ix); return g; }
}

const BACK: V3 = [.076, .052, .040], DARK: V3 = [.030, .022, .019], CREAM: V3 = [.300, .262, .212], SAND: V3 = [.165, .120, .085];
const speck = (p: V3) => Math.sin(p[0] * 91 + p[2] * 57) * Math.sin(p[1] * 83 - p[2] * 41) * .5 + Math.sin(p[2] * 143 + p[1] * 71) * .3;

let made: { skin: THREE.BufferGeometry; fur: THREE.BufferGeometry } | null = null;
/** Rävens form. Byggs en gång och delas av alla rävar. */
export function* form(): Steg<NonNullable<typeof made>> {
  if (made) return made; const B = new Build();
  yield* B.skin(BODY, .0085, (p, n) => {
    const s = speck(p), leg = ss(.165, .125, p[1]), inner = ss(-.1, .5, -n[0] * Math.sign(p[0]));
    const up = ss(-.42, .10, n[1] + (p[1] - .232) * 5 + s * .16); let c = mix3(CREAM, mix3(SAND, BACK, ss(-.05, .55, n[1] + (p[1] - .24) * 5 + s * .2)), up); // mörk rygg, ljus mage
    const br = ss(-.150, -.185, p[2]) * ss(.26, .20, p[1]); c = mix3(c, CREAM, br * .8); // ljus bringa
    c = mix3(c, mix3(mix3(BACK, SAND, .35), CREAM, inner * .55), leg); c = mix3(c, mix3(SAND, CREAM, .35), ss(.040, .018, p[1]));
    const neck = ss(-.150, -.200, p[2]) * ss(.20, .24, p[1]);
    let len = mix(.0225, .0060, ss(.195, .110, p[1])); len = mix(len, .0265, neck); len *= 1 + .25 * ss(.0, -.8, n[1]) * (1 - leg); if (p[1] < .03) len = .0065; if (p[2] < -.232 && p[1] > .30) len *= .7;
    if (p[1] < .03 && n[1] < -.4) len = .001;
    return { c, len, d: leg > .5 ? [0, -1, .15] : neck > .3 ? [0, -.75, .65] : [0, -.30 - .45 * ss(.2, .9, Math.abs(n[0])), .9] };
  });
  yield* B.skin(SKULL, .0046, (p, n) => {
    const x = p[0], y = p[1] - HEAD[1], z = p[2] - HEAD[2], ax = Math.abs(x), muz = ss(-.028, -.050, z), s = speck([p[0] * 2, p[1] * 2, p[2] * 2]);
    let c = mix3(BACK, SAND, .78 + .2 * s); /* ljusa kinder som går upp i en spets under örat, och vit nossida: rävens mask */ const low = ss(.006, -.009, y - ss(.020, .040, ax) * .012 + s * .002); c = mix3(c, CREAM, low * .92); c = mix3(c, SAND, ss(.022, .036, ax) * ss(-.02, .012, z) * (1 - low) * .55);
    c = mix3(c, CREAM, muz * ss(.003, -.006, y) * .92); c = mix3(c, mix3(BACK, DARK, .5), muz * ss(.72, .97, n[1]) * .55);
    const eye = Math.hypot(ax - .0225, (y - .0045) * 1.15, z + .036); c = mix3(c, DARK, ss(.0142, .0112, eye) * .85); /* mörk strimma från ögat mot nosen */ c = mix3(c, mix3(BACK, DARK, .6), ss(.0075, .002, Math.abs(y + .0015 + (z + .036) * -.16)) * ss(-.030, -.040, z) * ss(-.062, -.050, z) * ss(.004, .010, ax) * .55); c = mix3(c, CREAM, ss(.010, .002, Math.hypot(ax - .0165, y - .0190, z + .034)) * .75);
    let len = mix(.0080, .0018, ss(-.014, -.040, z)); len = mix(len, .0200, ss(.018, .034, ax) * ss(-.018, .012, z) * ss(.014, -.010, y)); len = mix(len, .020, ss(.018, .040, z)); len *= ss(.0098, .0135, eye) * .95 + .05;
    return { c, len, d: [Math.sign(x) * .35 * ss(.006, .02, ax), -.25, 1] };
  });
  yield* B.skin(TAILS, .0105, (p, n) => { const t = (p[2] - TAIL[2]) / (TSEG * 5), s = speck(p); return { c: mix3(mix3(CREAM, SAND, .25), BACK, ss(-.45, .25, n[1] + s * .2)), len: .020 + .038 * ss(0, .28, t) * ss(1.15, .75, t), d: [0, -.12, 1] }; });
  for (const s of [-1, 1]) {
    // öron: korta och rundade
    const o = h(EAR[0] * s, EAR[1], EAR[2]), up = new THREE.Vector3(s * .20, 1, .06).normalize(), rt = new THREE.Vector3(1, 0, .28 * s).normalize(), fw = up.clone().cross(rt).normalize(); if (fw.z > 0) fw.negate();
    for (const back of [0, 1]) B.grid(9, 10, (u, v) => {
      const q = v * 2 - 1, w = .0255 * Math.pow(Math.max(0, 1 - Math.pow(u, 1.55)), .72), cup = -.0115 * (1 - q * q) * (1 - u * .45) - back * .0040 * (1 - q * q) * (1 - u * u), a = new THREE.Vector3(...o).addScaledVector(up, u * .061 - .008).addScaledVector(rt, q * w).addScaledVector(fw, cup), n = fw.clone().multiplyScalar(back ? -1 : 1).addScaledVector(rt, (back ? 1 : -1) * q * .8).normalize();
      return B.vert([a.x, a.y, a.z], [n.x, n.y, n.z], back ? mix3(mix3(BACK, SAND, .35), DARK, .45 * u * u) : mix3([.200, .125, .095], mix3(SAND, CREAM, .6), ss(.72, 1, Math.max(Math.abs(q), u * .9))), [s < 0 ? 6 : 7], [1], back ? .0062 : mix(.0085, .003, ss(.3, .9, Math.abs(q) < .4 ? .9 : .2)), [up.x, up.y, up.z]);
    }, true);
    // öga: bärnstensbrunt, runt
    const e = h(.0228 * s, .0050, -.0325), f = new THREE.Vector3(s * .60, .10, -.80).normalize(), er = new THREE.Vector3(0, 1, 0).cross(f).normalize(), eu = f.clone().cross(er); { const l = -s * .30; /* yttre ögonvrån upp */ er.applyAxisAngle(f, l); eu.applyAxisAngle(f, l); }
    B.grid(18, 8, (u, v) => { const a = u * 6.2832, b = v * 1.45, n = f.clone().multiplyScalar(Math.cos(b)).addScaledVector(er, Math.sin(b) * Math.cos(a)).addScaledVector(eu, Math.sin(b) * Math.sin(a)); return B.vert([e[0] + n.x * .0105, e[1] + n.y * .0105, e[2] + n.z * .0105], [n.x, n.y, n.z], [.135, .062, .018], [4], [1], 0, [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), 0], 1); }, false);
  }
  B.ball(h(0, -.0098, -.0945), [.0066, .0054, .0058], n => n[1] > .2 ? [.030, .026, .028] : [.014, .012, .013], 4, 0, 2);
  B.ball(h(0, -.0210, -.050), [.0090, .0050, .0280], () => [.10, .022, .022], 4, 0, 2);
  B.ball(h(0, -.0258, -.043), [.0105, .0056, .0300], n => mix3(CREAM, SAND, ss(-.2, .8, n[1]) * .5), 5, .0022);
  B.ball(h(0, -.0220, -.047), [.0062, .0027, .0240], () => [.46, .15, .14], 5, 0, 2);
  yield; const skin = B.geo(B.ix); yield; return made = { skin, fur: B.geo(B.fur) };
}

const SKIN = /* glsl */ `attribute vec3 aC, aD; attribute vec4 aB, aW; attribute float aL, aK; uniform mat4 uB[${BONES}]; uniform float uLit, uInne; uniform vec4 uCoat; varying vec3 vC, vO;
  vec3 coat(vec3 c){ float l = dot(c,vec3(.35,.5,.15)); vec3 k = mix(vec3(l)*vec3(1.05,.97,.92)*.85, c, 1.-uCoat.x); return mix(k, mix(vec3(.24,.055,.010),vec3(.30,.25,.205),smoothstep(.13,.19,l)), uCoat.y*.999); }
  /* rödräven: svarta strumpor och öronbaksidor, vit svansspets */ vec3 rod(vec3 c, vec3 p){ if (uCoat.y < .5) return c; c = mix(c, vec3(.026,.018,.016), max(smoothstep(.165,.105,p.y)*step(p.z,.24), smoothstep(.384,.410,p.y)*.9*step(dot(c,vec3(1.)),.42))); return mix(c, vec3(.36,.32,.28), smoothstep(.500,.545,p.z)); }
  vec3 shade(vec3 n, vec3 v, float h){ float nl = dot(n,uSun), d = max(nl*.72+.28,0.); d *= d*.45+.55; float sd = max(dot(v,uSun),0.), rim = pow(1.-abs(dot(v,n)),2.);
    return SUNC*uLit*(d+rim*(.10+1.25*sd*sd)*h)+mix(skyAmb(.5+.5*n.y)*1.2, vec3(1.02,.70,.46)*(.72+.38*n.y), uInne)+vec3(.30,.20,.13)*max(-n.y,0.)*uLit; }`;

/** Hud, ögon och nos. */
export const skinMat = (uni: Shared) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: uni,
      vertexShader: COMMON + SKIN + /* glsl */ `varying vec3 vN, vW, vE; varying float vK;
        void main(){ mat4 M = uB[int(aB.x)]*aW.x+uB[int(aB.y)]*aW.y+uB[int(aB.z)]*aW.z+uB[int(aB.w)]*aW.w; vec4 w = modelMatrix*(M*vec4(position,1.)); vW = w.xyz; vN = normalize(mat3(modelMatrix)*(mat3(M)*normal)); vK = aK; vE = aD; vO = position; vC = aK > .5 ? aC : rod(coat(aC),position); gl_Position = projectionMatrix*modelViewMatrix*(M*vec4(position,1.)); }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vN, vW, vE, vC, vO; varying float vK; uniform float uLit, uBlink, uInne, uPrick; uniform vec3 uLock; /* ögonlockens egen färg, annars mörka */
        void main(){ vec3 v = normalize(vW-uCam), n = normalize(vN); if (vK < .5 && dot(n,v) > 0.) n = -n; vec3 a = vC; float nl = dot(n,uSun), d = max(nl*.75+.25,0.);
          vec3 L = SUNC*uLit*d+mix(skyAmb(.5+.5*n.y)*1.2, vec3(.95,.65,.43), uInne), c;
          if (vK > .5 && vK < 1.5) {
            vec2 e = vE.xy; float q = length(e), w = fwidth(q)+.01, an = atan(e.y,e.x); vec3 I = a*(.75+.5*smoothstep(.2,-.6,e.y))*(.9+.16*sin(an*19.+sin(an*5.)*2.));
            I = mix(I, vec3(.010,.007,.006), max(1.-smoothstep(.47-w,.47+w,q), smoothstep(.70-w,.80+w,q)));
            float up = mix(.70,-.18,uBlink)-e.x*e.x*.35, lo = mix(-.78,-.18,uBlink)+e.x*e.x*.25; float lid = max(smoothstep(up-w,up+w,e.y), smoothstep(lo+w,lo-w,e.y));
            vec3 h = normalize(uSun-v), k = normalize(normalize(vec3(uSun.x*.4,1.,uSun.z*.4))-v);
            vec3 g = I*(L*1.2+.25)+(pow(max(dot(n,h),0.),160.)*2.6*uLit+smoothstep(.955,.98,dot(n,k))*.95+/* en ljusprick som alltid syns, hur huvudet än vrids */ uPrick*smoothstep(.962,.978,dot(n,normalize(-v+vec3(0.,.38,0.)+vec3(-v.z,0.,v.x)*.22)))*.95)*vec3(1.,.96,.9)+skyBase(reflect(v,n))*.035;
            c = mix(g, (vec3(.030,.021,.017)+uLock*smoothstep(.05,.13,abs(e.y+.18-e.x*e.x*.25)))*L, lid);
          } else if (vK > 1.5) { vec3 h = normalize(uSun-v); c = a*L+(pow(max(dot(n,h),0.),38.)*.55*uLit+pow(1.-abs(dot(n,v)),4.)*.12)*vec3(1.,.9,.8)*step(a.r,.05); }
          else c = a*.50*L;
          gl_FragColor = vec4(finish(haze(c,vW)),1.); }` });
/** Päls i lager. */
export const furMat = (uni: Shared) => new THREE.ShaderMaterial({ side: THREE.FrontSide, uniforms: uni, alphaToCoverage: true, /* genomskinligheten får inte hamna i själva bilden, då lyser sidans bakgrund igenom */ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: COMMON + SKIN + /* glsl */ `uniform float uN, uLong, uSnow, uDw; varying vec3 vS; varying vec4 vH; 
        void main(){ float h = (float(gl_InstanceID)+1.)/uN; mat4 M = uB[int(aB.x)]*aW.x+uB[int(aB.y)]*aW.y+uB[int(aB.z)]*aW.z+uB[int(aB.w)]*aW.w; float l = aL*uLong;
          vec3 n = normalize(normal), d = normalize(aD-n*dot(aD,n)+1e-4), q = position+n*l*h*.80+d*l*h*h*.62; vec4 m = M*vec4(q,1.), w = modelMatrix*m; vec3 wn = normalize(mat3(modelMatrix)*(mat3(M)*n));
          float gu = sin(uTime*5.3+w.x*7.+position.z*18.)*.5+sin(uTime*8.7+position.y*31.); vec3 dw = vec3(uWind.x,0.,uWind.y)*(.010+.012*gu)*h*h*l; dw.y -= l*h*h*.10; dw *= uDw; w.xyz += dw;
          vec3 v = normalize(w.xyz-uCam); vO = position; vC = rod(coat(aC),position); vH = vec4(h, step(.0006,l), smoothstep(.006,.02,l), smoothstep(.15,.9,wn.y)*uSnow); vS = shade(wn,v,h);
          gl_Position = projectionMatrix*(modelViewMatrix*m+vec4(mat3(viewMatrix)*dw,0.)); }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `uniform float uFq, uFar; varying vec3 vS, vC, vO; varying vec4 vH;
        float hs(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
        void main(){ float h = vH.x; /* snett rutnät, så att stråna aldrig lägger sig i rader */ vec3 q = mat3(.612,.354,-.707, -.500,.866,0., .612,.354,.707)*vO*mix(620.,430.,vH.z)*uFq, i = floor(q), f = fract(q)-.5; float r = hs(i+7.); f += (vec3(hs(i+19.),hs(i+31.),r)-.5)*.62*(1.-vH.z); /* kort päls får inte stå i rutor */ float cl = texture2D(tNoise,vec2(vO.z*2.6+vO.x*9.,vO.y*9.-vO.x*6.)).b;
          float len = (.42+.58*r)*(.76+.38*cl), e = len-h; float a = clamp(e*7.+.2,0.,1.)*smoothstep(.66,.30,length(f)*(.62+.55*h))*vH.y; if (a < .06) discard;
          vec3 c = vC*mix(.78+.50*r,.97+.10*r,uFar)*mix(mix(.40,.72,uFar),1.16,smoothstep(0.,.85,h))*(.86+.28*cl); c = mix(c, vec3(.80,.82,.88), vH.w*smoothstep(.12,.62,cl+h*.25));
          gl_FragColor = vec4(finish(c*vS), a); }` });

export type Coat = 'vuxen' | 'valp' | 'rod';
export class Fox {
  group = new THREE.Group(); pos = new THREE.Vector3(); yaw = 0;
  /** meter per sekund */ v = 0; crouch = 0; sit = 0; /** 0 mark, 1 i luften */ air = 0; lift = 0; pitch = 0; shake = 0; kick = 0; mouth = 0; /** huvudet på sned, för att höra bättre */ luta = 0; wag = 0; nod = 0; wiggle = 0; lay = 0;
  /** dit räven tittar, och dit öronen riktas */ look: THREE.Vector3 | null = null; hear: THREE.Vector3 | null = null;
  /** när en tass sätts ner */ onStep: (x: number, z: number, yaw: number) => void = () => {};
  /** munnen i världen, för det räven bär */ carry = new THREE.Matrix4();
 /** ögonen slutna, 0 till 1 */ blund = 0; size: number; /** eget golv, till exempel nere i lyan */ floor: ((x: number, z: number) => number) | null = null;
  private m = Array.from({ length: BONES }, () => new THREE.Matrix4()); private uni: Shared; private furs: THREE.InstancedMesh | null = null; private skin: THREE.Mesh; private fur: THREE.Mesh; private fg: THREE.InstancedBufferGeometry;
  private ph = Math.random(); private down = [true, true, true, true]; private ty = [0, 0, 0, 0, 0]; private tp = [0, 0, 0, 0, 0]; private pyaw = 0; private rate = 0; private hy = 0; private hp = 0; private ey = [0, 0]; private slope = 0; private lean = 0; private t = Math.random() * 9; private tilt = 0; private s = { crouch: 0, sit: 0, lay: 0, v: 0 };

  constructor(shared: Shared, private land: Land, private kind: Coat = 'vuxen', public layers = 14) {
    const g = direkt(form()); this.size = kind === 'valp' ? .50 : kind === 'rod' ? 1.32 : 1;
    this.uni = { ...shared, uPrick: { value: 1 }, uB: { value: this.m }, uLit: { value: 1 }, uN: { value: layers }, uBlink: { value: 0 }, uCoat: { value: new THREE.Vector4(kind === 'valp' ? .55 : 0, kind === 'rod' ? 1 : 0, 0, 0) }, uSnow: { value: 0 }, uFq: { value: 1 }, uFar: { value: 0 }, uInne: { value: 0 }, uDw: { value: 1 }, uLong: { value: kind === 'valp' ? 1.15 : kind === 'rod' ? .85 : 1 } };
    this.skin = new THREE.Mesh(g.skin, skinMat(this.uni));
    this.fg = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(g.fur.attributes)) this.fg.setAttribute(k, a as THREE.BufferAttribute); this.fg.setIndex(g.fur.index); this.fg.instanceCount = layers;
    const fm = furMat(this.uni);
    this.fur = new THREE.Mesh(this.fg, fm); for (const m of [this.skin, this.fur]) { m.frustumCulled = false; this.group.add(m); } this.fur.renderOrder = 2; void this.furs;
  }
  set inne(v: number) { this.uni.uInne.value = v; }
  set lit(v: number) { this.uni.uLit.value = v; } set snow(v: number) { this.uni.uSnow.value = v; } get snow() { return this.uni.uSnow.value; }
  /** Hårstråna görs lagom grova för avståndet, så att pälsen aldrig flimrar. d: avstånd, px: en bildpunkts bredd på en meters håll */
  fit(d: number, px: number) { const f = Math.min(1, 1 / (Math.max(.05, d) * px * 1.9 * 430 / this.size)); this.uni.uFq.value = Math.max(.12, Math.pow(1.35, Math.floor(Math.log(f) / Math.log(1.35)))); this.uni.uFar.value = ss(1, .35, f); }
  detail(n: number) { this.uni.uN.value = this.fg.instanceCount = this.layers = Math.max(3, Math.round(n)); }

  private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private d = new THREE.Vector3(); private e = new THREE.Vector3(); private q = new THREE.Quaternion(); private eu = new THREE.Euler(); private M = new THREE.Matrix4(); private T = new THREE.Matrix4(); private B = new THREE.Matrix4();
  /** vridning kring en led, i modellens eget läge */
  private hinge(o: THREE.Matrix4, base: THREE.Matrix4, at: V3, rx: number, ry: number, rz: number, sc = 1) { this.M.makeRotationFromEuler(this.eu.set(rx, ry, rz, 'YXZ')); if (sc !== 1) this.M.scale(this.e.set(sc, sc, sc)); this.M.setPosition(at[0], at[1], at[2]); this.T.makeTranslation(-at[0], -at[1], -at[2]); return o.copy(base).multiply(this.M).multiply(this.T); }
  private seg(o: THREE.Matrix4, a: V3, b: V3, s: number, A: THREE.Vector3, B: THREE.Vector3) { this.c.set((b[0] - a[0]) * s, b[1] - a[1], b[2] - a[2]).normalize(); this.d.copy(B).sub(A).normalize(); o.makeRotationFromQuaternion(this.q.setFromUnitVectors(this.c, this.d)); o.setPosition(A); return o.multiply(this.T.makeTranslation(-a[0] * s, -a[1], -a[2])); }
  private J = Array.from({ length: 4 }, () => new THREE.Vector3());

  update(dt: number) {
    const S = this.size, land = this.floor ?? ((x: number, z: number) => this.land.ground(x, z)), m = this.m, k = this.s, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), P = this.pos; this.t += dt; const t = this.t;
    k.crouch = damp(k.crouch, this.crouch, 7, dt); k.sit = damp(k.sit, this.sit, 4.5, dt); k.lay = damp(k.lay, this.lay, 4, dt); k.v = damp(k.v, this.v, 12, dt);
    const v = k.v / S, walk = ss(.02, .35, v), trot = ss(.9, 1.7, v), run = ss(2.6, 4.4, v), fq = v < 1.2 ? mix(1.15, 2.1, v / 1.2) : mix(2.1, 3.3, ss(1.2, 6.5, v)); if (v > .03) this.ph = (this.ph + fq * dt) % 1; const ph = this.ph;
    const dy = turn(this.yaw - this.pyaw); this.pyaw = this.yaw; this.rate = damp(this.rate, dt > 0 ? Math.max(-6, Math.min(6, dy / dt)) : 0, 8, dt); this.lean = damp(this.lean, -this.rate * Math.min(1, v / 4) * .055, 6, dt);
    const wx = (x: number, z: number) => P.x + (x * cs + z * sn) * S, wz = (x: number, z: number) => P.z + (-x * sn + z * cs) * S, g0 = land(P.x, P.z), G = (x: number, z: number) => (land(wx(x, z), wz(x, z)) - g0) / S;
    P.y = g0; const gf = G(0, -.15), gh = G(0, .17); this.slope = damp(this.slope, Math.atan2(gf - gh, .32), 10, dt); this.tilt = damp(this.tilt, Math.atan2(G(.05, 0) - G(-.05, 0), .1) * .5, 8, dt);
    const on = 1 - this.air, tr2 = Math.sin(ph * 12.566), gal = Math.sin(ph * 6.2832);
    const bob = (Math.abs(tr2) * .008 * trot * (1 - run) + (gal * .030 + .012) * run + Math.sin(ph * 12.566) * .003 * walk) * on + Math.sin(t * 2.3) * .0012;
    const flex = (gal * .30 * run) * on, sit = k.sit, cr = k.crouch, wig = Math.sin(t * 13) * this.wiggle, shk = Math.sin(t * 47) * this.shake, lay = k.lay;
    const high = (gf + gh) / 2 - cr * .072 - sit * .066 - lay * .150 + bob + this.lift / S, pit = (this.slope * on + this.pitch + sit * .60 - cr * .05 + Math.cos(ph * 6.2832) * .10 * run * on);
    this.B.makeRotationFromEuler(this.eu.set(pit, 0, this.lean + shk * .30 + this.tilt * on, 'YXZ')); this.B.setPosition(0, .245 + high, 0); this.B.multiply(this.T.makeTranslation(0, -.245, 0));
    const bend = Math.max(-.5, Math.min(.5, this.rate * .09));
    m[1].copy(this.B); this.hinge(m[0], this.B, [0, .25, .05], -flex - cr * .10 + sit * .22, -bend * .7 + wig * .16, wig * .10); this.hinge(m[2], this.B, [0, .25, -.02], flex * .8 + cr * .06, bend * .7, 0);
    // blicken: hela vägen i världen, så att huvudet hålls stadigt medan kroppen rör sig
    let ty = 0, tp = -.04 - cr * .10 + run * .05; if (this.look) { this.a.copy(this.look).sub(P); this.a.y -= (HEAD[1] + high) * S; const lx = this.a.x * cs - this.a.z * sn, lz = this.a.x * sn + this.a.z * cs; ty = Math.atan2(-lx, -lz); if (Math.abs(ty) > 2) ty = Math.sign(ty) * 1.2; ty = Math.max(-1.25, Math.min(1.25, ty)); tp = Math.atan2(this.a.y, Math.hypot(lx, lz)); tp = Math.max(-1.1, Math.min(.7, tp)); }
    else ty = bend * 1.2; this.hy = damp(this.hy, ty, 6, dt); this.hp = damp(this.hp, tp - this.nod, 6, dt); const dive = this.air * .8;
    this.hinge(m[3], m[2], NECK, (this.hp - pit) * .45 * (1 - dive) + (sit * -.15 - cr * .62 - this.nod * .55 + (cr + this.nod) * .1 - run * .34) * (1 - dive) - dive * .55, this.hy * .5, 0);
    const hs = this.kind === 'valp' ? 1.42 : this.kind === 'rod' ? .94 : 1.04;
    this.b.set(...HEAD).applyMatrix4(m[3]); this.q.setFromRotationMatrix(this.B); // huvudets riktning i förhållande till marken, eller kroppen när räven är i luften
    this.eu.set(this.hp * (1 - dive) + (pit - .25) * dive + this.mouth * .05, this.hy, this.hy * -.12 - shk * .8 + this.luta, 'YXZ'); m[4].makeRotationFromEuler(this.eu).scale(this.e.set(hs, hs * (this.kind === 'valp' ? 1.12 : 1), hs * (this.kind === 'valp' ? .86 : this.kind === 'rod' ? 1.22 : 1))); m[4].setPosition(this.b); m[4].multiply(this.T.makeTranslation(-HEAD[0], -HEAD[1], -HEAD[2]));
    this.hinge(m[5], m[4], h(...JAW), -this.mouth * .50, 0, 0);
    for (const i of [0, 1]) { const s = i ? 1 : -1; let e = 0; if (this.hear) { this.a.copy(this.hear).sub(P); const w = Math.atan2(-(this.a.x * cs - this.a.z * sn), -(this.a.x * sn + this.a.z * cs)); e = Math.max(-.7, Math.min(.7, turn(w - this.hy))); } else e = -s * .2 * Math.max(0, Math.sin(t * .9 + i * 2.4) - .8) * 5; this.ey[i] = damp(this.ey[i], e, 11, dt); const flick = Math.max(0, Math.sin(t * .53 + i * 1.7) - .985) * 40 * Math.sin(t * 40); this.hinge(m[6 + i], m[4], h(EAR[0] * s, EAR[1], EAR[2]), .10 + run * .75 + flick * .15 - (this.hear ? .16 : 0) + cr * .05, this.ey[i], -s * (.05 + run * .25), this.kind === 'valp' ? .80 : this.kind === 'rod' ? 1.18 : .90); }
    // svans: varje led följer den förra, lite efter
    const droop = mix(.62, .22 + run * .12, Math.max(trot, this.air * .6)) - cr * .22 - Math.min(1, this.wag) * .55 + sit * .55 + (sit > .5 ? 0 : this.slope * on) - this.kick * 1.1 + lay * .1, wag = Math.sin(t * (6 + this.wag * 7)) * (.05 + .42 * Math.min(1, this.wag)) + this.kick * Math.sin(t * 11) * .3 + wig * .3;
    this.ty[0] = damp(this.ty[0], -this.rate * .10 + wag + sit * .5, 13, dt); this.tp[0] = damp(this.tp[0], droop, 7, dt); for (let i = 1; i < 5; i++) { this.ty[i] = damp(this.ty[i], this.ty[i - 1] * .75 + sit * .22, 12, dt); this.tp[i] = damp(this.tp[i], (i < 3 ? .02 : -.16) - this.tp[0] * .13 + Math.sin(t * 1.7 - i * .8) * .04, 9, dt); }
    let base = m[0]; for (let i = 0; i < 5; i++) { const led: V3 = [0, TAIL[1], TAIL[2] + i * TSEG]; this.hinge(m[22 + i], base, led, this.tp[i], this.ty[i], 0);
      /* svansen vilar på marken i stället för att gå igenom den: leden rätas upp tills spetsen ligger ovanpå */ if (this.air < .5) for (let n = 0; n < 3; n++) { this.a.set(0, TAIL[1], led[2] + TSEG).applyMatrix4(m[22 + i]); const djup = G(this.a.x, this.a.z) + TJOCK[i] - this.a.y; if (djup < .002) break; this.tp[i] -= Math.min(.9, djup / TSEG * 1.1); this.hinge(m[22 + i], base, led, this.tp[i], this.ty[i], 0); }
      base = m[22 + i]; }
    // ben
    const st = mix(.66, mix(.50, .34, run), trot), reach = Math.min(.27, v * st / fq), OF = [mix(mix(.25, .5, trot), .46, run), mix(mix(.75, 1, trot), .60, run), 0, mix(.5, .12, run)], J = this.J;
    for (let i = 0; i < 4; i++) {
      const fr = i < 2, s = i % 2 ? 1 : -1, R = fr ? F : H, o = fr ? 8 + (i % 2) * 3 : 14 + (i % 2) * 4, body = fr ? m[2] : m[0], p = (ph + OF[i]) % 1, sw = p >= st, u = sw ? (p - st) / (1 - st) : p / st;
      const uu = u * u * (3 - 2 * u), nz = R[3][2] + (fr ? 0 : -.006) + (fr ? sit * -.004 : sit * -.105) + (fr ? -lay * .05 : -lay * .06), z = nz + (sw ? mix(.5, -.5, uu) : u - .5) * reach * walk, x = R[3][0] * s * (1 - .22 * trot) + (fr ? 0 : s * (sit + lay) * .022), up = sw ? Math.sin(u * Math.PI) * mix(.022, .062, trot) * walk : 0;
      const set = !sw && this.air < .5 && v > .05; if (set && !this.down[i]) this.onStep(wx(x, z), wz(x, z), this.yaw); this.down[i] = set;
      J[0].set(R[0][0] * s, R[0][1], R[0][2]).applyMatrix4(body); J[3].set(x, G(x, z) + R[3][1] + up, z);
      let fp = sw ? Math.sin(u * Math.PI) * (fr ? 1.0 : .8) * walk * (1 - .4 * run) : ss(.75, 1, u) * .35 * walk; // tassen viker sig när den lyfts
      if (this.air > 0) { const kk = this.kick * Math.sin(t * 15 + i * 2.6) * .05; this.a.set(R[3][0] * s * .8, fr ? .085 : .080 + kk, fr ? -.215 : .285 + kk).applyMatrix4(this.B); J[3].lerp(this.a, this.air); fp = mix(fp, fr ? .3 : 1.35 + pit, this.air); }
      const flat = fr ? 0 : sit * .95 + lay * 1.1; if (fr) this.a.set(0, .044, .008); else this.a.set(0, .070, .028);
      const an = -(fp * (fr ? 1 : -.75)) + flat, ca = Math.cos(an), sa = Math.sin(an); J[2].set(J[3].x, J[3].y + this.a.y * ca - this.a.z * sa, J[3].z + this.a.y * sa + this.a.z * ca);
      const l1 = fr ? .0897 : .0921, l2 = fr ? .0994 : .1299, D = this.a.copy(J[2]).sub(J[0]), l = Math.min(D.length(), (l1 + l2) * .998), dl = D.length(); if (dl > l) { D.multiplyScalar(l / dl); J[2].copy(J[0]).add(D); }
      const c1 = (l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), q = Math.max(-1, Math.min(1, c1)), n = D.normalize(), w = this.b.set(s * .12, 0, fr ? 1 : -1); w.addScaledVector(n, -w.dot(n)).normalize(); J[1].copy(J[0]).addScaledVector(n, l1 * q).addScaledVector(w, l1 * Math.sqrt(1 - q * q));
      this.seg(m[o], R[0], R[1], s, J[0], J[1]); this.seg(m[o + 1], R[1], R[2], s, J[1], J[2]);
      if (fr) this.pawMat(m[o + 2], R[3], s, J[3], -fp * 1.0 + this.slope * on * .8); else { this.seg(m[o + 2], R[2], R[3], s, J[2], J[3]); this.pawMat(m[o + 3], R[3], s, J[3], -fp * .8 + this.slope * on * .8); }
    }
    const G0 = this.group; G0.position.copy(P); G0.rotation.set(0, this.yaw, 0); G0.scale.set(S, S * (this.kind === 'valp' ? .88 : 1), S); G0.updateMatrixWorld(true);
    this.carry.copy(G0.matrixWorld).multiply(m[4]).multiply(this.T.makeTranslation(...h(0, -.026, -.070)));
    const bl = t % 3.9; this.uni.uBlink.value = bl < .17 ? Math.sin(Math.PI * bl / .17) : this.blund;
  }
  private pawMat(o: THREE.Matrix4, r: V3, s: number, at: THREE.Vector3, rx: number) { o.makeRotationX(rx); o.setPosition(at); o.multiply(this.T.makeTranslation(-r[0] * s, -r[1], -r[2])); }
  /** huvudets plats i världen */ head(o: THREE.Vector3) { return o.set(0, HEAD[1], HEAD[2]).applyMatrix4(this.m[4]).applyMatrix4(this.group.matrixWorld); }
}
