import * as THREE from 'three';
import type { Shared } from '../data';
import type { Sound } from '../sound';
import { bild } from '../jamn';
import { Ekorre, MARD } from './ekorre';
import type { Gnistor } from './gnistor';
import { mat } from './ljus';
import { mix, ss, type Gren, type Skog } from './skog';
import type { Spel } from './spel';

/* Mården. Den följer ekorrens eget spår genom träden, gren för gren, och den är alltid lite efter. Ingen blir fången:
   kommer den riktigt nära skuttar ekorren undan av sig själv, och till slut är en gren för tunn för mården. */
type Prov = { p: THREE.Vector3; u: THREE.Vector3; f: THREE.Vector3; /** så långt in i spåret */ l: number; luft: number; g: Gren | null; s: number };
type Fas = 'borta' | 'syns' | 'jagar' | 'faller' | 'ner' | 'gar';
const V = () => new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0), G = 7.4;

export class Jakt {
  djur!: Ekorre; group = new THREE.Group(); fas: Fas = 'borta'; t = 0; /** meter mellan dem, längs spåret */ gap = 99; hopp = 0; nara = 0; /** varv i skogen */ antal = 0; stampat = 0; /** sekunder tills den visar sig */ om = -1;
  ny: (h: 'syns' | 'stamp' | 'jagar' | 'nara' | 'faller' | 'gar' | 'borta') => void = () => {};
  private spar: Prov[] = []; private i = 0; private l = 0; private pos = V(); private up = V(); private fr = V(); private hast = V(); private v = 0; private a = V(); private b = V(); private c = V(); private M = new THREE.Matrix4(); private sista: Gren | null = null; private vanta = 0; private flack: THREE.Mesh; private fr2 = new THREE.Frustum(); private sf = new THREE.Sphere(); private slag = 0; private laddar = false; private uni: Shared;
  constructor(private skog: Skog, private spel: Spel, shared: Shared, private ljud: Sound, private gn: Gnistor) {
    this.uni = { ...shared, uLit: { value: 1 } }; this.group.visible = false; const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.flack = new THREE.Mesh(g, mat(shared, 'varying vec2 vU; void main(){ vU = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'varying vec2 vU; void main(){ gl_FragColor = vec4(.02,.03,.02,.55*smoothstep(1.,.1,length(vU))); }', { transparent: true, depthWrite: false })); this.flack.scale.set(.42, 1, .72); this.group.add(this.flack);
  }
  /** Byggs i förväg medan man klättrar, så att det inte hackar när den dyker upp. */
  async ladda(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera) { if (this.laddar) return; this.laddar = true; await bild(); this.djur = new Ekorre(this.uni, 9, MARD); this.djur.onSteg = () => this.ljud.krafs(0, .05 * ss(8, 1, this.gap)); this.group.add(this.djur.group); scene.add(this.group); this.group.visible = true; await r.compileAsync(this.group, cam, scene); this.group.visible = false; }
  get plats() { return this.djur.pos; } get aktiv() { return this.fas !== 'borta'; } get tyst() { return this.fas === 'syns' || this.fas === 'faller' || this.fas === 'ner' && this.t < 1.7 || this.vingel > 0; }
  private prov(p: THREE.Vector3, u: THREE.Vector3, f: THREE.Vector3, luft = 0, g: Gren | null = null, s = 0) { const e = this.spar.at(-1), d = e ? e.p.distanceTo(p) : 0; if (e && d < .03) return; this.spar.push({ p: p.clone(), u: u.clone(), f: f.clone().normalize(), l: (e?.l ?? 0) + d, luft, g, s }); }
  /** Mården kommer in under ekorren och ställer sig på marken där man ser den. */
  borja() {
    const S = this.skog, E = this.spel; if (!this.djur || E.lage !== 'gren' && E.lage !== 'stam' || !E.t) { this.om = 1; return; } const t = E.t, y0 = Math.atan2(-E.fram.x, -E.fram.z); let b = -1, vi = 0;
    for (let i = 0; i < 24; i++) { const v = i * .2618, x = t.x + Math.cos(v) * 3.6, z = t.z + Math.sin(v) * 3.6; let n = 3; this.a.set(x, S.hojd(x, z), z); for (const q of S.trad) if (q !== t) n = Math.min(n, Math.hypot(q.x - x, q.z - z)); this.b.set(x - E.pos.x, 0, z - E.pos.z); const fri = this.fri(E.pos, this.a), k = n * .35 + fri * 1.6 + .35 * Math.cos(Math.atan2(-this.b.x, -this.b.z) - y0) - Math.max(0, Math.hypot(x, z) - 17); if (k > b) { b = k; vi = v; } }
    this.spar = []; this.i = 0; this.l = 0; const n = V(), f = V(), p = V(), R = S.radie(t, .1), up = E.lage === 'gren' ? E.g!.h + .1 : Math.max(.5, E.h - .5), th = E.lage === 'gren' ? E.g!.az : E.th;
    for (let k = 0; k <= 40; k++) { const r = mix(3.6, R + .1, k / 40); p.set(t.x + Math.cos(vi) * r, 0, t.z + Math.sin(vi) * r); p.y = S.hojd(p.x, p.z); this.prov(p, UPP, f.set(-Math.cos(vi), 0, -Math.sin(vi))); }
    const dv = Math.atan2(Math.sin(th - vi), Math.cos(th - vi)); for (let k = 1; k <= 60; k++) { const h = mix(.12, up, k / 60), v = vi + dv * ss(.1, 1, k / 60), q = S.radie(t, h) * 1.02; S.axel(t, h, p); n.set(Math.cos(v), 0, Math.sin(v)); p.addScaledVector(n, q); this.prov(p, n, UPP); }
    if (E.lage === 'gren') { const g = E.g!; for (let s = S.radie(t, g.h); s < E.s; s += .08) { S.punkt(g, s, p); S.tangent(g, s, f); n.copy(UPP).addScaledVector(f, -f.y).normalize(); p.addScaledVector(n, S.grad(g, s)); this.prov(p, n, f, 0, g, s); } }
    this.pos.copy(this.spar[0].p); this.fr.copy(this.spar[0].f); this.up.copy(UPP); this.v = 0; this.hopp = this.nara = this.stampat = 0; this.sista = null; this.vingel = 0; this.gavUpp = false; this.dy = 0; this.luftNyss = false; this.vanta = .5; this.antal++; this.djur.pos.copy(this.pos); this.djur.q.copy(this.vand()); this.djur.group.quaternion.copy(this.djur.q); this.byt('syns'); this.ljud.krafs(0, .10);
  }
  private fri(a: THREE.Vector3, b: THREE.Vector3) { let m = 1; const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz; for (const t of this.skog.trad) { const u = ((t.x - a.x) * dx + (t.z - a.z) * dz) / l; if (u < .12 || u > .98) continue; m = Math.min(m, ss(t.R + .05, t.R + .5, Math.hypot(a.x + dx * u - t.x, a.z + dz * u - t.z))); } return m; }
  private byt(f: Fas) { this.fas = f; this.t = 0; if (f !== 'ner') this.ny(f); }
  private vand() { this.a.copy(this.fr).addScaledVector(this.up, -this.fr.dot(this.up)).normalize().negate(); this.b.crossVectors(this.up, this.a); return new THREE.Quaternion().setFromRotationMatrix(this.M.makeBasis(this.b, this.up, this.a)); }
  /** Ekorren trummar med alla fötter mot barken. Det hörs långt. */
  stampa() { if (this.fas !== 'syns' || this.stampat || this.t < 1.6) return; this.stampat = .001; this.ny('stamp'); }
  landat() { if (this.fas === 'jagar') this.hopp++; }
  private brott = 0; /** så länge den har vinglat på den tunna grenen */ private vingel = 0; private dy = 0; gavUpp = false;
  /** Ekorren tar sats. Efter några hopp är grenen den lämnar den som inte håller för mården. */
  hoppat(g: Gren | null) { const s = this.spel.s; if (this.fas !== 'jagar' || this.sista || this.hopp < 4 || !g || s < g.L * (this.hopp > 7 ? .2 : .45)) return; const p = this.spar[this.i], b = Math.max(Math.min(g.L * .72, s - .12), p?.g === g ? p.s + .1 : 0); if (b < s - .04) { this.sista = g; this.brott = b; } }
  /** när kameran ska visa mården på nära håll */ get film() { return this.fas === 'syns' ? this.t > .15 && this.t < 2.1 && !this.stampat : this.vingel > .05 || this.fas === 'faller' || this.fas === 'ner' && this.t < 1.5; }
  get slutet() { return !!this.sista; }
  steg(dt: number, igang: boolean) {
    const E = this.spel, S = this.skog; if (!igang) return;
    if (this.fas === 'borta') { if (this.om > 0 && this.djur && !E.pratar && (this.om -= dt) <= 0) { if ((E.lage === 'gren' || E.lage === 'stam' && E.h < E.t!.topp) && !E.bo.bar) this.borja(); else this.om = 1; } return; }
    this.t += dt; const e = this.djur; let v = 0, luft = 0; e.sit = 0; e.look = E.e.pos; e.ata = 0;
    if (this.fas === 'syns') {
      e.sit = this.t > .5 ? 1 : 0; if (!this.stampat && this.t > 6) this.stampa();
      if (this.stampat) { this.stampat += dt; const n = Math.floor(this.stampat / .13); if (n !== this.slag && n < 11) { this.slag = n; E.e.huk = .75; this.ljud.tramp(); this.ljud.krafs(0, .07); if (n % 2) this.gn.flis(E.pos, 3, .4); if (E.g) E.g.bv += .10; } E.e.stamp = ss(1.7, 1.3, this.stampat); if (this.stampat > 1.7) { E.e.stamp = 0; this.stampat = 0; this.slag = 0; this.byt('jagar'); } }
    } else if (this.fas === 'jagar') {
      if (E.lage !== 'topp') this.prov(this.c.copy(E.e.pos), E.upp, E.fram, E.lage === 'luft' ? 1 : 0, E.lage === 'gren' ? E.g : null, E.s); const slut = this.spar.at(-1)!.l; this.gap = slut - this.l; this.vanta -= dt;
      const haller = this.sista && this.spar[this.i]?.g === this.sista && this.spar[this.i].s > this.brott - .06; if (haller && E.lage !== 'luft') this.vingel += dt; const mal = haller ? 0 : this.sista ? 5.4 : this.vanta > 0 ? 0 : mix(1.0, 4.7, ss(.6, 7, this.gap)) * mix(.8, 1, ss(0, 4, this.hopp)) * .9 ** Math.min(4, this.nara); this.v = haller ? 0 : this.v + (mal - this.v) * (1 - Math.exp(-5 * dt)); const nu = this.spar[this.i]; const fart = nu?.luft ? Math.max(this.v, 3.2) : this.v; this.l = Math.min(slut - .7, this.l + fart * dt); while (this.i < this.spar.length - 2 && this.spar[this.i + 1].l <= this.l) this.i++;
      const p = this.spar[this.i], q = this.spar[this.i + 1], u = Math.min(1, Math.max(0, (this.l - p.l) / Math.max(1e-4, q.l - p.l))); this.pos.lerpVectors(p.p, q.p, u); this.up.lerpVectors(p.u, q.u, u).normalize(); this.fr.lerpVectors(p.f, q.f, u).normalize(); luft = p.luft && (E.lage === 'luft' || slut - this.l > .8) ? 1 : 0; v = luft ? 0 : fart;
      if (p.g && !luft) { S.punkt(p.g, mix(p.s, q.g === p.g ? q.s : p.s, u), this.a); const tung = .42 * (p.s / p.g.L) ** 2; p.g.last = Math.max(p.g.last, tung); this.dy += (Math.max(-.8, Math.min(.8, this.a.y + S.grad(p.g, p.s) - this.pos.y)) - this.dy) * (1 - Math.exp(-14 * dt)); if (p.g !== E.g) p.g.last = tung + (haller ? .45 + .10 * Math.sin(this.t * 17) : 0); } else this.dy *= Math.exp(-10 * dt); this.pos.y += this.dy;
      if (luft) { let a = this.i, b = this.i; while (a > 0 && this.spar[a - 1].luft) a--; while (b < this.spar.length - 1 && this.spar[b].luft) b++; e.fas = Math.min(1, (this.l - this.spar[a].l) / Math.max(.1, this.spar[b].l - this.spar[a].l)); } else if (this.luftNyss) { e.huk = 1; this.ljud.tramp(); this.gn.barr(this.pos, 8); if (p.g) p.g.bv += .7; } this.luftNyss = !!luft;
      /* grenen som är för tunn */ if (this.sista && p.g === this.sista && this.vingel > 1.35) { const g = p.g; g.bv += 2.2; g.last = 0; this.hast.copy(this.fr).multiplyScalar(.9); this.hast.y = -.2; this.ljud.gnag(); this.ljud.krafs(0, .14); this.gn.barr(this.pos, 26); this.gn.flis(this.pos, 12, 1); this.vingel = 0; this.byt('faller'); }
      else if (!luft && this.gap < 1.25 && E.lage !== 'luft' && this.pos.distanceTo(E.pos) < 1.3 && E.undan(this.pos)) { this.nara++; this.vanta = 1.9; this.v = 0; this.ny('nara'); }
      /* den som håller sig på marken eller stammarna: mården tröttnar till slut */ if (this.fas === 'jagar' && !this.sista && !luft && this.t > 42 && this.gap > 1.6 && E.lage !== 'topp') { this.gavUpp = true; this.hast.copy(this.up).multiplyScalar(this.up.y > .7 ? 0 : 1.2).addScaledVector(this.fr, .5); this.hast.y = this.up.y > .7 ? .6 : 0; this.byt('faller'); }
      if (this.sista && !this.spar.slice(this.i).some(q => q.g === this.sista)) this.sista = null, this.vingel = 0; /* den tog sig över ändå */
      if (this.i > 900) { this.spar.splice(0, 600); this.i -= 600; }
    } else if (this.fas === 'faller') {
      this.hast.y -= G * dt; if (this.hast.y < -4.2) this.hast.y = -4.2; this.pos.addScaledVector(this.hast, dt); this.up.lerp(UPP, 1 - Math.exp(-5 * dt)).normalize(); this.fr.set(this.hast.x, -.25, this.hast.z).normalize(); luft = 1; e.fas = Math.min(.95, .35 + this.t * .7); const y = S.hojd(this.pos.x, this.pos.z); if (this.pos.y <= y) { this.pos.y = y; this.up.copy(UPP); this.fr.y = 0; this.fr.normalize(); e.huk = 1; this.ljud.poff(); this.gn.barr(this.pos, 26); this.byt('ner'); }
    } else if (this.fas === 'ner') { e.sit = this.t > .5 ? 1 : 0; this.b.copy(E.pos).sub(this.pos).setY(0).normalize(); if (this.t > .3) this.fr.lerp(this.b, 1 - Math.exp(-4 * dt)).normalize(); if (this.t > 2.2) { this.v = 0; this.byt('gar'); } }
    else { /* den lunkar bort mellan träden */ e.look = null; const r = Math.hypot(this.pos.x, this.pos.z) + 1e-6; this.b.set(this.pos.x / r, 0, this.pos.z / r); for (const t of S.trad) { const dx = this.pos.x - t.x, dz = this.pos.z - t.z, d = Math.hypot(dx, dz); if (d < 1.1) { this.b.x += dx / d * (1.1 - d) * 3; this.b.z += dz / d * (1.1 - d) * 3; } } this.b.normalize(); this.fr.lerp(this.b, 1 - Math.exp(-2.6 * dt)).setY(0).normalize(); this.v += (2.3 - this.v) * (1 - Math.exp(-2 * dt)); this.pos.addScaledVector(this.fr, this.v * dt); this.pos.y = S.hojd(this.pos.x, this.pos.z); v = this.v; if (r > 27) { this.byt('borta'); this.om = 75; } }
    e.v = v; e.luft = luft; e.huk *= Math.exp(-6 * dt); e.pos.copy(this.pos); e.q.copy(this.vand()); e.lit = mix(.16, 1.05, S.ljus(this.pos)); e.rund = this.fas === 'jagar' && !luft && this.up.y < .5 ? 3 : 0; e.update(dt); const mk = S.hojd(this.pos.x, this.pos.z); this.flack.position.set(this.pos.x, mk + .02, this.pos.z); this.flack.rotation.y = Math.atan2(-this.fr.x, -this.fr.z); this.flack.visible = this.pos.y - mk < .3;
  }
  private luftNyss = false;
  /** Ritas bara när den är i bild. Svaret säger om man ser den. */
  synlig(cam: THREE.PerspectiveCamera) { if (!this.aktiv) return this.group.visible = false; this.fr2.setFromProjectionMatrix(this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.sf.center.copy(this.pos); this.sf.center.y += .1; this.sf.radius = .7; const syns = this.fr2.intersectsSphere(this.sf); this.group.visible = syns; this.sf.radius = -.05; if (syns) { this.sf.radius = .05; return this.fr2.intersectsSphere(this.sf); } return false; }
}

/** Den lilla runda rutan: så att man ser mården även när den är bakom. */
export class Ruta {
  private rt = new THREE.WebGLRenderTarget(200, 200, { type: THREE.HalfFloatType }); private cam = new THREE.PerspectiveCamera(34, 1, .05, 60); private s2 = new THREE.Scene(); private o = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); private q: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private n = 0; fram = 0; private d = V();
  constructor() { this.q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: this.rt.texture }, uR: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D t; uniform float uR; varying vec2 vU; void main(){ vec2 p = vU*2.-1.; float r = length(p), w = fwidth(r); vec4 c = texture2D(t,vU); vec3 b = mix(vec3(.24,.30,.20),vec3(.62,.60,.38),smoothstep(-.7,.9,p.y+p.x*.3)); vec3 k = mix(b,c.rgb/max(c.a,1e-3),c.a); vec3 ring = mix(vec3(1.,.98,.94),vec3(.96,.45,.20),uR); k = mix(k,ring,smoothstep(.86-w,.86+w,r)); k = mix(k,vec3(.12,.25,.13),smoothstep(.95-w,.95+w,r)); gl_FragColor = vec4(k,smoothstep(1.,1.-2.*w,r)); }' })); this.q.frustumCulled = false; this.s2.add(this.q); }
  rita(r: THREE.WebGLRenderer, J: Jakt, vis: boolean, dt: number) {
    this.fram += ((vis ? 1 : 0) - this.fram) * (1 - Math.exp(-9 * dt)); if (this.fram < .02) return; const e = J.djur, u = this.q.material.uniforms, auto = r.autoClear, info = r.info.autoReset; r.autoClear = false; r.info.autoReset = false;
    if (this.n++ % 2 === 0) { const f = this.d.set(0, 0, -1).applyQuaternion(e.group.quaternion), c = this.cam, a = Math.atan2(f.x, f.z) + .75; c.position.set(e.pos.x + Math.sin(a) * 1.15, e.pos.y + .30 - f.y * .5, e.pos.z + Math.cos(a) * 1.15); c.up.copy(UPP); c.lookAt(e.pos.x + f.x * .06, e.pos.y + .12 + f.y * .06, e.pos.z + f.z * .06); const x = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), g = J.group.visible, p = g; J.group.visible = true; c.updateMatrixWorld(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); e.fit(1.15, 2 * Math.tan(.297) / 200); r.render(e.group, c); r.setRenderTarget(null); r.setClearColor(x, al); J.group.visible = p; }
    const w = innerWidth, h = innerHeight, D = Math.min(112, w * .27) * (.6 + .4 * this.fram); this.o.right = w; this.o.top = h; this.o.updateProjectionMatrix(); this.q.scale.set(D, D, 1); this.q.position.set(16 + D / 2, h - 134 - D / 2, 0); u.uR.value = ss(4, 1.2, J.gap) * (.75 + .25 * Math.sin(performance.now() * .012)); this.q.material.opacity = this.fram; r.render(this.s2, this.o); r.autoClear = auto; r.info.autoReset = info;
  }
}
