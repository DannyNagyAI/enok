import * as THREE from 'three';
import type { Steg } from './jamn';
import { COMMON, FRAG } from './glsl';
import { Shape, type V3 } from './props';
import type { Shared } from './data';

/* Lämmelns bo under stenen: en liten håla i jorden, en skål av gräs och mossa, och ljuset som faller in genom gången. */
const RX = .25, RY = .135, RZ = .20, GOLV = -.075;
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export class Bohal {
  group = new THREE.Group(); readonly o: THREE.Vector3; private glod!: THREE.Points; private uPx = { value: 1 }; /** Hur mycket is som har växt på väggarna, 0 till 1. */ is = { value: 0 }; /** 1 = vinter: boet ligger på marken under snön, med väggar av snö */ sno = { value: 0 };
  /** skålens mitt, från hålans mitt */ readonly skal = [-.075, .01] as const;
  constructor(private shared: Shared, o: THREE.Vector3) { this.o = o.clone().add(new THREE.Vector3(0, -60, 0)); }
  *bygg(): Steg {
    const { shared } = this; const u = { ...shared, uKam: { value: new THREE.Vector3() }, uPx: this.uPx, uIs: this.is, uSno: this.sno }; this.kam = u.uKam.value; const r = rnd(812), S = new Shape();
    const wob = (a: number, b: number) => 1 + .05 * Math.sin(a * 5 + b * 3) + .035 * Math.sin(a * 11 - b * 7) + .02 * Math.sin(a * 23 + b * 17);
    yield* S.grids(90, 56, (p, q) => { const a = p * 6.2832, b = q * Math.PI, k = wob(Math.round(p * 90) % 90 / 90 * 6.2832, b), x = Math.sin(b) * Math.cos(a) * RX * k, z = Math.sin(b) * Math.sin(a) * RZ * k; let y = Math.cos(b) * RY * k; if (y < GOLV) y = GOLV + (y - GOLV) * .06; let X = x; const m = Math.hypot(z / .050, (y + .032) / .046); if (x > .1 && m < 1.0) X = x + .16 * (1 - m * m * .35); return S.vert(X, y, z, [.150, .098, .062]); });
    // stenar och rötter i väggarna
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, b = .4 + r() * 1.5, R = .004 + r() * r() * .017, x = Math.sin(b) * Math.cos(a) * RX * 1.02, z = Math.sin(b) * Math.sin(a) * RZ * 1.02, y = Math.max(GOLV, Math.cos(b) * RY * 1.02); if (x > .12 && Math.abs(z) < .07) continue; const f = .8 + r() * .5; S.ball([x, y, z], [R * 1.3, R, R], () => [.16 * f, .13 * f, .115 * f], 10, 7, r()); }
    for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .17, x = Math.cos(a) * d, z = Math.sin(a) * d * .8; let p = new THREE.Vector3(x, RY * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (z / RZ) ** 2)) + .004, z); for (let k = 0; k < 4; k++) { const q = p.clone().add(new THREE.Vector3((r() - .5) * .022, -.006 - r() * .014, (r() - .5) * .022)); S.stick(p, q, .0014 * (1 - k * .2), [.20, .115, .060]); p = q; } }
    // skålen: strån i ringar, mjuk mossa i mitten
    const [bx, bz] = this.skal; for (let i = 0; i < 1500; i++) { if (i % 150 === 0) yield; const a = r() * 6.2832, t = r(), R = .035 + t * .072, up = t * t * .042 + r() * .006, l = .035 + r() * .05, da = l / R * .5, k = r(), c: V3 = k < .55 ? [.46, .32, .115] : k < .85 ? [.33, .20, .070] : [.15, .19, .045]; const A = new THREE.Vector3(bx + Math.cos(a - da) * R, GOLV + up + r() * .006, bz + Math.sin(a - da) * R * .92), M = new THREE.Vector3(bx + Math.cos(a) * (R + .004), GOLV + up + .004 + r() * .005, bz + Math.sin(a) * (R + .004) * .92), B = new THREE.Vector3(bx + Math.cos(a + da) * R * (1 + (r() - .4) * .25), GOLV + up + r() * .012, bz + Math.sin(a + da) * R * .92); S.stick(A, M, .0010, c); S.stick(M, B, .0009, c); }
    for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .05, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d, p = new THREE.Vector3(x, GOLV - .002, z); S.stick(p, p.clone().add(new THREE.Vector3((r() - .5) * .03, .004 + r() * .010, (r() - .5) * .03)), .0011, r() < .5 ? [.17, .23, .050] : [.40, .29, .11]); }
    for (let i = 0; i < 90; i++) { const x = -.05 + r() * .30, z = (r() - .5) * .16, p = new THREE.Vector3(x, GOLV + .001, z), a = r() * 6.28; S.stick(p, p.clone().add(new THREE.Vector3(Math.cos(a) * .03, .002, Math.sin(a) * .03)), .0008, [.34, .235, .10]); }
    const sg = yield* S.geos(); yield; const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: COMMON + 'attribute vec3 aC; varying vec3 vC, vN, vP; void main(){ vP = position; vC = aC; vN = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: FRAG + COMMON + /* glsl */ `uniform vec3 uKam; uniform float uIs, uSno; varying vec3 vC, vN, vP; void main(){ if (uSno > .5 && (vC.r > .1501 || vC.r < .1499) && vP.y > -.045 && length(vP/vec3(.25,.135,.20)) > (vP.y > .03 ? .5 : .82)) discard; /* stenar och rötter hör till sommarboet */ vec3 v = normalize(vP-uKam), n = normalize(vN); if (dot(n,v) > 0.) n = -n;
        float a = texture2D(tNoise,vP.xz/.21+vP.y*3.).b, b = texture2D(tNoise,vP.zy/.047+vP.x*9.).r, c = texture2D(tNoise,vP.xy/.019+vP.z*21.).b; float jord = step(vC.r,.1501)*step(.1499,vC.r); n = normalize(n+vec3(a-.5,b-.5,c-.5)*(.5+jord*.9)); vec3 al = vC*mix(.8+.4*b,(.78+.2*a+.2*b+.16*c),jord);
        vec3 l = vec3(.235,-.03,0.)-vP; float d = length(l); l /= d; float sol = max(dot(n,l)*.8+.2,0.)*.021/(d*d+.012); vec3 col = al*(vec3(4.6,2.75,1.35)*sol+vec3(1.0,.72,.48)*(.34+.22*n.y)*smoothstep(-.10,.08,vP.y+.09+.03)+vec3(.12,.075,.05));
        col += vec3(3.0,1.75,.78)*smoothstep(.245,.36,vP.x)*1.2; { vec3 q = vP-vec3(.235,.02,-.02), r = normalize(vec3(-.075,-.075,.01)-vec3(.235,.02,-.02)); float t = dot(q,r), w = length(q-r*t); col += al*vec3(2.5,1.55,.78)*smoothstep(.105,.0,w)*max(dot(n,-r)*.75+.25,0.)*smoothstep(.0,.1,t); } col *= mix(.42,1.,smoothstep(.30,.10,length(vP.xz)));
        if (uSno > .001) { /* snön: ljuset sipprar in blått uppifrån, och väggen är mjukt tryckt av små tassar */
          float vagg = smoothstep(.80,.92,length(vP/vec3(.25,.135,.20)))*smoothstep(-.074,-.050,vP.y+(b-.5)*.020), k = smoothstep(0.,.25,vagg*uSno*1.25-(1.-uSno)*(.2+a*.8)); vec3 m = normalize(vN); if (dot(m,v) > 0.) m = -m; float g = texture2D(tNoise,vP.xz*2.1+vP.y*2.7).g; m = normalize(m+vec3(g-.5,a-.5,b-.5)*.55);
          float s2 = max(dot(m,l)*.75+.25,0.)*.021/(d*d+.012); vec3 sn = vec3(.80,.88,.98)*(vec3(.20,.31,.50)*(.62+.75*smoothstep(-.06,.12,vP.y)+.30*m.y)+vec3(2.5,2.05,1.65)*s2)*(.80+.40*g); sn += vec3(.9,1.,1.1)*pow(c,14.)*2.2*(.25+s2*4.); sn += vec3(1.5,1.55,1.6)*smoothstep(.245,.36,vP.x);
          col = mix(col*mix(vec3(1.),vec3(.80,.92,1.12),uSno), sn, k); }
        if (uIs > .001) { float f = b*.45+a*.35+c*.2, h = smoothstep(-.085,.07,vP.y)*.7+smoothstep(.08,.26,vP.x)*.5, k = smoothstep(0.,.16,h+f*.9-1.50+uIs*1.05)*jord+(1.-jord)*uIs*.25; float g = pow(max(dot(reflect(v,n),l),0.),18.); col = mix(col,vec3(.20,.36,.56)*(.10+.42*f*f+sol*5.)+vec3(.70,.86,1.)*(g*.7+pow(c,9.)*.55),k*.78); col *= mix(vec3(1.),vec3(.56,.70,.95),uIs); } gl_FragColor = vec4(finish(col),1.); }` })); m.frustumCulled = false; m.position.copy(this.o); this.group.add(m);
    const n = 46, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3).map(() => r()); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.glod = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + 'uniform float uPx; uniform vec3 uKam; varying float vA; void main(){ vec3 q = vec3(fract(position.x+uTime*.013),fract(position.y-uTime*.021),fract(position.z+uTime*.009)); vec3 p = vec3(mix(-.05,.24,q.x),mix(-.07,.05,q.y),mix(-.07,.07,q.z)); float e = distance(p,uKam); vA = smoothstep(0.,.2,q.y)*smoothstep(1.,.8,q.y)*(.3+.7*q.x)*smoothstep(.06,.16,e); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize = clamp(uPx*.0016/e,1.5,14.); }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(1.,.72,.40)*smoothstep(.5,.0,length(gl_PointCoord-.5))*vA*.55,1.); }' })); this.glod.frustumCulled = false; this.glod.position.copy(this.o); this.group.add(this.glod);
  }
  private kam!: THREE.Vector3;
  update(c: THREE.Vector3, px: number) { this.kam.copy(c).sub(this.o); this.uPx.value = px; }
  put(v: THREE.Vector3, x: number, z: number, h = 0) { return v.set(this.o.x + x, this.o.y + GOLV + h, this.o.z + z); }
  golv = (x: number, z: number) => { const a = x - this.o.x - this.skal[0], b = z - this.o.z - this.skal[1], d = Math.hypot(a, b); return this.o.y + GOLV + .004 + (d < .12 ? .030 * Math.exp(-(((d - .082) / .022) ** 2)) : 0); };
  /** Hur starkt dagsljuset är här nere. */
  ljus(x: number) { return .10 + .5 * Math.min(1, Math.max(0, (x - this.o.x + .20) / .30)); }
  keep(p: THREE.Vector3, m = .05) { const x = p.x - this.o.x, z = p.z - this.o.z, a = RX * .93 - m, b = RZ * .93 - m, l = Math.hypot(x / a, z / b); if (l > 1 && !(x > .1 && Math.abs(z) < .02)) { p.x = this.o.x + x / l; p.z = this.o.z + z / l; } }
}
