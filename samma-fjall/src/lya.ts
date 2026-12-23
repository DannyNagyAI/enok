import * as THREE from 'three';
import type { Steg } from './jamn';
import { COMMON, FRAG, DEN_AT } from './glsl';
import { Shape, type V3 } from './props';
import type { Land, Shared } from './data';

/* Lyan: en låg kulle med flera öppningar och frodigt gräs, för att många rävar har bott och gödslat där. Mått i meter. */
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const R = 4.7, TOP = 1.05;
/** öppningar: [riktning, avstånd från mitten, storlek]. Den första är ingången valparna använder. */
const HOLES: [number, number, number][] = [[Math.PI + .25, 2.35, 1.15], [Math.PI * .56, 2.6, .8], [Math.PI * 1.52, 2.7, .75], [.2, 2.5, .85]];
const rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export class Den {
  group = new THREE.Group(); /** framför ingången */ front = new THREE.Vector3(); mouth = new THREE.Vector3(); out = new THREE.Vector2(); y = 0;
  constructor(private shared: Shared, private land: Land) {}
  *bygg(): Steg {
    const { shared, land } = this;
    const [X, Z] = DEN_AT, before = land.extra; this.y = land.ground(X, Z);
    land.extra = (x, z, h) => { const dx = x - X, dz = z - Z; return dx * dx + dz * dz < R * R ? h + this.bump(dx, dz) : before ? before(x, z, h) : h; };
    const [a0, d0] = HOLES[0]; this.out.set(Math.cos(a0), Math.sin(a0)); this.mouth.set(X + this.out.x * d0, 0, Z + this.out.y * d0); this.front.set(X + this.out.x * (d0 + 1.9), 0, Z + this.out.y * (d0 + 1.9)); for (const v of [this.mouth, this.front]) v.y = land.ground(v.x, v.z);
    // kullens yta: samma färg som marken i kanten, grönare och jordigare inåt
    const N = 120, g = new Shape(), q = rnd(91), at = (i: number) => (i / N * 2 - 1) * (R + .3);
    yield* g.grids(N, N, (u, v) => { const x = at(Math.round(u * N)), z = at(Math.round(v * N)), r = Math.hypot(x, z), b = this.bump(x, z), dirt = this.dirt(x, z), k = Math.max(0, Math.min(1, b * 2.2)); void r; return g.vert(X + x, land.ground(X + x, Z + z) + (b > .004 ? 0 : -.05), Z + z, [k * (1 - dirt), dirt, q()]); });
    const m = new THREE.Mesh(g.geo(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: COMMON + 'attribute vec3 aC; varying vec3 vC, vN, vW; varying float vL; void main(){ vW = position; vC = aC; vN = normal; vL = smoothstep(.02,.13,textureLod(tSun,vW.xz/NEAR+.5,0.).r)*cloudShadow(vW.xz); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vC, vN, vW; varying float vL; void main(){ vec3 v = normalize(vW-uCam), n = normalize(vN); if (n.y < 0.) n = -n; vec3 q = vW; vec2 t1 = texture2D(tNoise,q.xz/1.37+q.y*.6).rb, t2 = texture2D(tNoise,q.xz/.47+q.y*1.3).rb;
        vec3 a = earth(texture2D(tMark,q.xz/NEAR+.5).rgb); a = mix(a, vec3(.085,.095,.028), clamp(vC.r*1.4,0.,1.)*.85); a = mix(a, vec3(.155,.105,.070)*(.7+.6*t1.x), smoothstep(.15,.75,vC.g+(t1.y-.5)*.5)); a *= .55+.55*t1.x+.45*t2.y;
        n = normalize(n+vec3(t1.x-.5,0.,t2.x-.5)*.8); float d = max(dot(n,uSun)*.85+.15,0.); gl_FragColor = vec4(finish(haze(a*(SUNC*1.05*d*vL+skyAmb(.5+.5*n.y)),vW)),1.); }` }));
    this.add(m);
    // hålen: mörkt inre med en krans av jord och sten
    const h = new Shape(), r = rnd(407);
    for (const [a, d, s] of HOLES) { yield;
      const ox = Math.cos(a), oz = Math.sin(a), tx = -oz, tz = ox, bx = X + ox * (d + .14), bz = Z + oz * (d + .14), by = land.ground(X + ox * (d + .25), Z + oz * (d + .25)), w = .23 * s, hh = .36 * s;
      h.grid(6, 24, (u, v) => { const an = v * 6.2832, k = u, x = Math.cos(an) * w * k, y = Math.max(-.05, hh * .46 + Math.sin(an) * hh * .56 * k), c: V3 = u > .75 ? [.030, .019, .013] : [.006, .004, .004]; return h.vert(bx + tx * x - ox * (1 - k) * .0, by + y, bz + tz * x - oz * (1 - k) * .0, c); });
      for (let i = 0; i < 95; i++) { const an = -.35 + r() * (Math.PI + .7), sp = 1.02 + r() * r() * .35, jx = Math.cos(an) * w * 1.08 * sp, jy = hh * .46 + Math.sin(an) * hh * .60 * sp, z = .010 + r() * r() * .034, k = r(); h.ball([bx + tx * jx + ox * .02, by + Math.max(.0, jy), bz + tz * jx + oz * .01], [z * (1 + r() * .7), z * .75, z * (1 + r() * .5)], n => { const l = .75 + .35 * n.y; return k < .22 ? [.17 * l, .155 * l, .15 * l] : [(.10 + k * .05) * l, (.066 + k * .03) * l, (.042 + k * .02) * l]; }, 7, 6, r()); }
      for (let i = 0; i < 40; i++) { const x = (r() * 2 - 1) * w * 1.25, f = .02 + r() * .10, z = .010 + r() * r() * .030, px = bx + tx * x + ox * f, pz = bz + tz * x + oz * f, k = r(); h.ball([px, land.ground(px, pz) + z * .1, pz], [z * (1 + r()), z * .8, z * (1 + r())], n => { const l = .75 + .35 * n.y; return [(.10 + k * .05) * l, (.066 + k * .03) * l, (.042 + k * .02) * l]; }, 6, 5, r()); }
    }
    this.add(new THREE.Mesh(h.geo(), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: COMMON + 'attribute vec3 aC; varying vec3 vC, vN, vW; void main(){ vW = position; vC = aC; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }',
      fragmentShader: FRAG + COMMON + 'varying vec3 vC, vN, vW; void main(){ vec3 n = normalize(vN), v = normalize(vW-uCam); if (dot(n,v) > 0.) n = -n; float k = step(.02,vC.r); vec3 a = vC*(.7+.6*texture2D(tNoise,vW.xz*.9+vW.y).b); gl_FragColor = vec4(finish(haze(a*mix(vec3(.25),SUNC*max(dot(n,uSun)*.8+.2,0.)+skyAmb(.5+.5*n.y),k),vW)),1.); }' })));
    // frodigt gräs
    const M = 9500, ip = new Float32Array(M * 3), ir = new Float32Array(M * 4), bl = new THREE.InstancedBufferGeometry(), v: number[] = []; let n = 0;
    for (const [i, t] of [[0, 0], [1, .5], [2, 1]] as const) { void i; const w = .0042 * (1 - t * .85); v.push(-w, t, 0, w, t, 0); }
    let kast = 0; while (n < M) { if (++kast % 700 === 0) yield; const a = r() * 6.2832, d = Math.sqrt(r()) * (R + .9), x = Math.cos(a) * d, z = Math.sin(a) * d, k = 1 - this.dirt(x, z) * 1.25; if (r() > k * ss(R + .9, R - .8, d)) continue; ip.set([X + x, land.ground(X + x, Z + z) - .01, Z + z], n * 3); ir.set([r(), r(), r(), (.10 + .17 * r()) * (.55 + .45 * k) * (.6 + .4 * ss(R + .9, R - 1, d))], n * 4); n++; }
    bl.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); bl.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); bl.setAttribute('iP', new THREE.InstancedBufferAttribute(ip, 3)); bl.setAttribute('iR', new THREE.InstancedBufferAttribute(ir, 4)); bl.instanceCount = M;
    this.grass = new THREE.Mesh(bl, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: shared,
      vertexShader: COMMON + /* glsl */ `attribute vec3 iP; attribute vec4 iR; varying vec3 vC, vW; varying float vL; void main(){ float an = iR.x*6.283, y = position.y; vec2 d = vec2(cos(an),sin(an)); float g = textureLod(tNoise,(iP.xz-uWind*uTime*2.1)/118.,0.).b;
        float nr = smoothstep(.25,1.1,distance(iP,uCam)); vec3 l = vec3(d.x*position.x*(1.+iR.y)*nr,y*iR.w*mix(.4,1.,nr),d.y*position.x*(1.+iR.y)*nr); vec2 b = vec2(-d.y,d.x)*(iR.z-.3)*.55; l.xz += (b*iR.w+normalize(uWind)*(smoothstep(.3,.8,g)*.05+sin(uTime*(4.+iR.y*4.)+iR.z*40.)*.008))*y*y; vW = iP+l;
        vL = smoothstep(.02,.13,textureLod(tSun,iP.xz/NEAR+.5,0.).r)*cloudShadow(iP.xz); vC = mix(vec3(.050,.065,.018), mix(vec3(.155,.190,.048),vec3(.33,.27,.10),iR.y*iR.y*.8), y); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: FRAG + COMMON + 'varying vec3 vC, vW; varying float vL; void main(){ vec3 v = normalize(vW-uCam); float b = pow(max(dot(v,uSun),0.),3.); gl_FragColor = vec4(finish(haze(vC*(SUNC*vL*(.85+b*1.7)+skyAmb(.8)),vW)),1.); }' })); this.add(this.grass);
  }
  grass!: THREE.Mesh;
  private add(m: THREE.Mesh) { m.frustumCulled = false; this.group.add(m); }
  detail(k: number) { (this.grass.geometry as THREE.InstancedBufferGeometry).instanceCount = Math.floor(9500 * (.4 + .6 * k)); }
  private dirt(x: number, z: number) { let d = 0; for (const [a, r, s] of HOLES) { const ox = Math.cos(a), oz = Math.sin(a), l = x * ox + z * oz - r, w = -x * oz + z * ox; d = Math.max(d, ss(-.15, .05, l) * ss(2.3 * s, .5, l) * ss(.75 + l * .35, .25 + l * .2, Math.abs(w) / s)); } return d; }
  /** kullens höjd över den riktiga marken, med en utgrävd plats framför varje hål */
  private bump(x: number, z: number) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), w = 1 + .07 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 5); let h = TOP * ss(R * w, .7, r) * (1 + .10 * Math.sin(x * 1.7 + 1) * Math.cos(z * 1.4));
    for (const [b, d, s] of HOLES) { const ox = Math.cos(b), oz = Math.sin(b), l = x * ox + z * oz - d, q = Math.abs(-x * oz + z * ox); if (l > 0) h *= 1 - ss(.62 * s, .30 * s, q) * ss(0, .05, l) * .94; }
    return h * ss(R, R - .5, r);
  }
  /** Valparnas golv: gången leder rakt in under kullen. */
  floor = (x: number, z: number) => {
    const dx = x - DEN_AT[0], dz = z - DEN_AT[1], l = dx * this.out.x + dz * this.out.y, q = Math.abs(-dx * this.out.y + dz * this.out.x);
    return q < .40 && l > .4 && l < HOLES[0][1] + .12 ? this.land.ground(this.mouth.x + this.out.x * .22, this.mouth.z + this.out.y * .22) : this.land.ground(x, z);
  };
}
