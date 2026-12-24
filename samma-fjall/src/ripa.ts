import * as THREE from 'three';
import type { Steg } from './jamn';
import { Build, type Cone, type V3 } from './rav';

/* Ripa i höstdräkt, formad som en enda mjuk kropp. Framåt är -z, fötterna står på y = 0. Mått i meter.
   Brunspräcklig, vita vingar, svart stjärt, röd kam över ögat och fjädrar ända ner på tårna. */
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const BRUN: V3 = [.250, .135, .066], MORK: V3 = [.105, .060, .036], ROST: V3 = [.300, .135, .052], VIT: V3 = [.70, .67, .63], SVART: V3 = [.022, .019, .018];

const KROPP: Cone[] = [
  [[0, .122, .080], [0, .132, -.030], .060, .070, 0, .04], [[0, .132, -.030], [0, .165, -.070], .070, .048, 0, .04], [[0, .122, .080], [0, .134, .142], .052, .020, 0, .04],
  [[0, .165, -.070], [0, .232, -.096], .044, .0265, 0, .04], [[0, .244, -.098], [0, .243, -.118], .0265, .0215, 0, .02],
];
for (const s of [-1, 1]) KROPP.push([[s * .034, .088, -.002], [s * .035, .040, .004], .030, .0135, 1, .025], [[s * .035, .038, .004], [s * .035, .014, -.002], .0125, .0115, 1, .010], [[s * .035, .011, .006], [s * .037, .009, -.036], .0110, .0085, 1, .008]);

export function* ripform(): Steg<THREE.BufferGeometry> {
  const B = new Build();
  yield* B.skin(KROPP, .0072, (p, n) => {
    const [x, y, z] = p, hals = ss(.165, .205, y - (z + .07) * .4); let c = mix3(BRUN, MORK, ss(.3, .95, n[1]) * .6 * (1 - hals)); c = mix3(c, ROST, hals * .75);
    c = mix3(c, VIT, ss(-.30, -.62, n[1] + (z < -.05 ? (y - .10) * 6 : 0)) * ss(.150, .115, y)); /* vit buk */ c = mix3(c, VIT, ss(.084, .066, y)); /* vita byxor och tår */
    c = mix3(c, MORK, ss(.255, .268, y) * .5); c = mix3(c, mix3(ROST, VIT, .45), ss(.236, .222, y) * ss(-.100, -.118, z) * .7); void x;
    return { c, len: 0, d: [0, 0, 1] };
  });
  const ingen = 0;
  for (const s of [-1, 1]) {
    // hopfälld vinge: bruna täckare upptill, vita pennor som ligger omlott nertill
    B.grid(14, 8, (u, v) => {
      const z = mix(-.052, .128, u), hojd = .046 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + u * .90)), .7), q = v * 2 - 1, tagg = v > .9 ? .006 * Math.abs(Math.sin(u * 19)) : 0, y = mix(.150, .134, u) - q * hojd + tagg, ut = Math.sqrt(Math.max(0, 1 - q * q * .8)), R = z < -.030 ? mix(.062, .071, ss(-.07, -.030, z)) : z < .080 ? mix(.071, .061, (z + .030) / .110) : mix(.061, .024, (z - .080) / .062), yk = z < .08 ? .128 : .131, x = Math.sqrt(Math.max(.00008, R * R - (y - yk) * (y - yk))) + .0076 + ut * .0130 * Math.sin(Math.PI * Math.min(1, u + .05));
      const penna = .5 + .5 * Math.sin(u * 40 - v * 5), c = mix3(mix3(BRUN, MORK, .25), mix3(VIT, [.50, .47, .45], penna * .35), ss(.30, .46, v + .10 * Math.sin(u * 23)));
      const nn = new THREE.Vector3(s, -q * -.5, .15 * u).normalize(); return B.vert([s * x, y, z], [nn.x, nn.y, nn.z], c, [0], [1], ingen, [0, 0, 1]);
    }, false);
    // öga med ljus ring och en liten glimt, och den röda kammen
    B.ball([s * .0222, .2475, -.1115], [.0040, .0072, .0072], () => [.62, .52, .43], 0, 0, 0, 10, 7); B.ball([s * .0238, .2475, -.1120], [.0046, .0056, .0056], () => [.008, .006, .006], 0, 0, 0, 10, 8); B.ball([s * .0278, .2498, -.1138], [.0012, .0014, .0014], () => [1.5, 1.45, 1.4], 0, 0, 0, 6, 5);
    B.grid(8, 3, (u, v) => { const a = mix(-1.0, 1.0, u), b = .0050 * Math.sin(Math.PI * u) + .0004, y = .2545 + Math.cos(a) * .0060 - .0035 + b * v, dy = y - .2435; return B.vert([s * (Math.sqrt(Math.max(0, .0262 * .0262 - dy * dy)) + .0016 + .0016 * Math.sin(Math.PI * v)), y, -.1110 + Math.sin(a) * .0125], [s * .8, .6, 0], [.55, .028, .020], [0], [1], ingen, [0, 0, 1]); }, false);
    // klor
    for (const k of [-1, 0, 1]) B.ball([s * .037 + k * .0062, .0048, -.0445 + Math.abs(k) * .004], [.0020, .0022, .0058], () => SVART, 0, 0, 0, 6, 5);
  }
  // kort, kraftig och böjd näbb
  B.grid(8, 10, (u, v) => { const a = v * 6.2832, w = Math.pow(1 - u, .62), y = .2415 - u * u * .0085, x = Math.cos(a) * .0068 * w; return B.vert([x, y + Math.sin(a) * .0074 * w, -.1355 - u * .0185], [Math.cos(a), Math.sin(a), -.3], mix3(SVART, [.075, .066, .062], u), [0], [1], ingen, [0, 0, 1]); }, false);
  // svart stjärt som en liten solfjäder, med ljus kant och bruna täckare
  for (const under of [0, 1]) B.grid(8, 12, (u, v) => { const a = (v - .5) * .95, r = .020 + u * (.092 + .003 * Math.cos(v * 37)); return B.vert([Math.sin(a) * r, .139 + u * .006 - under * .010 - Math.abs(v - .5) * .014, .118 + Math.cos(a) * r], [0, under ? -1 : 1, 0], mix3(mix3(BRUN, SVART, ss(.12, .34, u)), VIT, ss(.92, 1, u) * .75), [0], [1], ingen, [0, 0, 1]); }, false);
  yield; return ren(B);
}
/** En utfälld vinge: brun skuldra, vita pennor med svag skugga mellan sig. s är sidan. */
export function vinge(s: number) {
  const B = new Build(), n = 16;
  B.grid(n, 7, (u, v) => {
    const lead = -.070 - .022 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + .085 * Math.pow(u, 2.6), bak = mix(.080, .058, u) + (.048 - .058) * Math.pow(u, 6) - .02 * Math.pow(u, 9), flik = v > .8 ? .010 * Math.abs(Math.sin(u * 26)) : 0, z = mix(lead, bak + .018 * u - flik, v), x = u * .315;
    const c = mix3(mix3(BRUN, MORK, .3), mix3(VIT, [.46, .43, .42], (.5 + .5 * Math.sin(u * 52)) * .45 * ss(.3, .9, v)), ss(.16, .40, u + (v - .5) * .28));
    return B.vert([s * x, .016 * Math.sin(v * Math.PI) - .030 * u * u, z], [0, 1, 0], c, [0], [1], 0, [0, 0, 1]);
  }, false);
  return ren(B);
}
/** Bara det som den enkla ytan behöver. */
function ren(B: Build) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.ix); return g; }
