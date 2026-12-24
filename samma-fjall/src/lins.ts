import * as THREE from 'three';

/** Örnens öga: en rund lins på himlen som visar det skarpa ögat ser långt bort. Världen omkring är orörd, så varken örnen eller bytet byter storlek. */
export class Lins {
  cam = new THREE.PerspectiveCamera(15, 1, .5, 60000); private rt: THREE.WebGLRenderTarget; private s = new THREE.Scene(); private c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private m: THREE.ShaderMaterial; private t = new THREE.Vector3(); private ny = true; private tand = 0;
  constructor(r: THREE.WebGLRenderer) {
    const px = 440; this.rt = new THREE.WebGLRenderTarget(px, px, { samples: r.capabilities.isWebGL2 ? 4 : 0, stencilBuffer: false });
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { tB: { value: this.rt.texture }, uR: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector2() }, uV: { value: new THREE.Vector2() }, uP: { value: 1 } },
      vertexShader: `uniform vec2 uS; varying vec2 vP; void main(){ vP = (position.xy*.5+.5)*uS; gl_Position = vec4(position.xy,0.,1.); }`,
      /* uR: mitt, radie, synlighet. uV: platsen i landskapet som linsen visar. */
      fragmentShader: `uniform sampler2D tB; uniform vec4 uR; uniform vec2 uV; uniform float uP; varying vec2 vP;
        void main(){ vec2 q = vP-uR.xy; float d = length(q), R = uR.z, e = 1.5*uP; vec2 v = uV-uR.xy; float L = length(v); vec2 n = v/max(L,1.), t = vec2(-n.y,n.x); float u = dot(q,n), w = abs(dot(q,t));
          float bred = mix(R*.20, 1.*uP, clamp((u-R*.9)/max(L-R*.9,1.),0.,1.)), svans = smoothstep(bred+e,bred-e,w)*step(R*.9,u)*smoothstep(L,L-3.*uP,u)*mix(.62,.18,clamp((u-R)/max(L-R,1.),0.,1.));
          float inne = smoothstep(R+e,R-e,d), kant = smoothstep(R-3.2*uP-e,R-3.2*uP+e,d); vec3 b = texture2D(tB,q/R*.5+.5).rgb; b = pow(b,vec3(.84))*1.08; b *= mix(1.,.74,smoothstep(.62,1.,d/R)); b = mix(b, vec3(1.,.945,.83), kant);
          float skugga = smoothstep(R*1.22,R*.95,length(q+vec2(0.,R*.05)))*.30; vec4 o = vec4(vec3(.10,.05,.10), skugga); o = mix(o, vec4(1.,.945,.83,1.), max(svans,0.)); if (svans > 0.) o.a = max(skugga,svans); o = mix(o, vec4(b,1.), inne); gl_FragColor = vec4(o.rgb, o.a*uR.w); if (o.a < .004) discard; }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.s.add(q);
  }
  /** Ögat ställer sig nära målet, på linjen från örnen. */
  sikta(dt: number, fran: THREE.Vector3, mal: THREE.Vector3, mark: (x: number, z: number) => number) {
    if (this.ny) { this.ny = false; this.t.copy(mal); } else this.t.lerp(mal, 1 - Math.exp(-2.2 * dt)); const T = this.t, dx = fran.x - T.x, dz = fran.z - T.z, l = Math.hypot(dx, dz) || 1, A = 5.6, y = Math.max(.2, Math.min(.42, (fran.y - T.y) / l));
    const c = this.cam; c.position.set(T.x + dx / l * A, T.y + y * A, T.z + dz / l * A); const g = mark(c.position.x, c.position.z) + .9; if (c.position.y < g) c.position.y = g; c.up.set(0, 1, 0); c.lookAt(T.x, T.y + .16, T.z); c.updateMatrixWorld();
  }
  slut() { this.ny = true; this.tand = 0; }
  /** Rita världen genom ögat. Varannan bild räcker. */
  bild(r: THREE.WebGLRenderer, scene: THREE.Scene, fore: () => void) { if (this.tand++ % 2) return; fore(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam); r.setRenderTarget(null); }
  /** Lägg linsen på bilden. Mitt, radie och pekspets i css-punkter uppifrån. */
  visa(r: THREE.WebGLRenderer, x: number, y: number, R: number, k: number, vx: number, vy: number) {
    const u = this.m.uniforms, el = r.domElement, p = el.width / innerWidth, H = innerHeight; u.uS.value.set(el.width, el.height); u.uP.value = p; u.uR.value.set(x * p, (H - y) * p, R * p, k); u.uV.value.set(vx * p, (H - vy) * p); const a = r.autoClear; r.autoClear = false; r.render(this.s, this.c); r.autoClear = a;
  }
}
