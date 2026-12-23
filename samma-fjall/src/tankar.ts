import * as THREE from 'three';

/** Det örnen berättar om hoten ritas som ljusa streck i luften framför boet, som tankar man kan se. */
export class Thoughts {
  group = new THREE.Group(); private train: THREE.Mesh; private rail: THREE.Mesh; private power: THREE.Mesh; private birds: THREE.Mesh[] = []; private a = { tag: 0, ledning: 0 }; private f = new THREE.Vector3(); private s = new THREE.Vector3();
  constructor() {
    const pic = (w: number, h: number, W: number, H: number, draw: (c: CanvasRenderingContext2D) => void) => {
      const k = document.createElement('canvas'); k.width = w; k.height = h; const c = k.getContext('2d')!; c.strokeStyle = c.fillStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 12; draw(c);
      const t = new THREE.CanvasTexture(k); t.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: t }, uA: { value: 0 }, uR: { value: 1 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform float uA, uR; void main(){ float a = texture2D(t,vU).a; float e = smoothstep(0.,.07,vU.x)*smoothstep(1.,.93,vU.x); float s = uA*e*smoothstep(uR,uR-.12,vU.x); gl_FragColor = vec4(mix(vec3(1.,.86,.62),vec3(.15,.085,.17),smoothstep(.45,.8,a)), smoothstep(.02,.75,a)*s*.94); }' }));
      m.frustumCulled = false; m.renderOrder = 9; m.visible = false; this.group.add(m); return m;
    };
    this.rail = pic(1024, 64, 100, 6.25, c => { c.lineWidth = 3; c.beginPath(); c.moveTo(0, 22); c.lineTo(1024, 22); c.stroke(); c.lineWidth = 2; for (let x = 8; x < 1024; x += 22) { c.beginPath(); c.moveTo(x, 28); c.lineTo(x - 5, 38); c.stroke(); } });
    this.train = pic(1024, 160, 46, 7.2, c => {
      c.lineWidth = 4; const y = 132; // loket går åt höger
      for (let i = 0; i < 3; i++) { const x = 60 + i * 262; c.beginPath(); c.roundRect(x, 48, 246, 74, 12); c.stroke(); for (let k = 0; k < 6; k++) { c.beginPath(); c.roundRect(x + 16 + k * 37, 64, 25, 24, 5); c.fill(); } for (const q of [40, 70, 176, 206]) { c.beginPath(); c.arc(x + q, y, 8, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x + 246, 112); c.lineTo(x + 262, 112); c.stroke(); }
      const x = 846; c.beginPath(); c.moveTo(x, 122); c.lineTo(x, 60); c.quadraticCurveTo(x, 48, x + 12, 48); c.lineTo(x + 76, 48); c.quadraticCurveTo(x + 112, 54, x + 132, 96); c.quadraticCurveTo(x + 140, 122, x + 122, 122); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(x + 76, 60); c.lineTo(x + 92, 62); c.lineTo(x + 112, 86); c.lineTo(x + 76, 86); c.closePath(); c.fill(); for (const q of [26, 56, 96]) { c.beginPath(); c.arc(x + q, y, 8, 0, 7); c.stroke(); }
      c.beginPath(); c.moveTo(x + 20, 48); c.lineTo(x + 38, 28); c.lineTo(x + 22, 12); c.moveTo(x + 8, 12); c.lineTo(x + 40, 12); c.stroke(); c.beginPath(); c.arc(x + 128, 104, 5, 0, 7); c.fill(); });
    this.power = pic(1024, 512, 74, 37, c => {
      const P: [number, number, number][] = [[95, 470, 1.32], [400, 420, 1.0], [640, 384, .76], [830, 356, .58], [975, 336, .45]], arm = [[-62, 210], [62, 210], [-46, 262], [46, 262]];
      for (const [x, y, s] of P) { c.lineWidth = 4.4 * s; const X = (a: number) => x + a * s, Y = (b: number) => y - b * s; c.beginPath(); c.moveTo(X(-34), Y(0)); c.lineTo(X(-9), Y(170)); c.lineTo(X(-7), Y(292)); c.lineTo(X(0), Y(312)); c.lineTo(X(7), Y(292)); c.lineTo(X(9), Y(170)); c.lineTo(X(34), Y(0)); c.stroke();
        c.lineWidth = 2.6 * s; c.beginPath(); for (let k = 0; k < 7; k++) { const w = (b: number) => b < 170 ? 34 - 25 * b / 170 : 9 - 2 * (b - 170) / 122, b0 = k * 41, b1 = b0 + 41, q = k % 2 ? 1 : -1; c.moveTo(X(q * w(b0)), Y(b0)); c.lineTo(X(-q * w(b1)), Y(b1)); } for (const [a, b] of arm) { c.moveTo(X(0), Y(b + 16)); c.lineTo(X(a), Y(b)); c.lineTo(X(0), Y(b)); c.moveTo(X(a), Y(b)); c.lineTo(X(a), Y(b - 16)); } c.stroke(); }
      for (const [a, b] of arm) for (let i = -1; i < P.length - 1; i++) { const q = P[i + 1], p = i < 0 ? [-260, 530, 1.75] : P[i]; c.lineWidth = 2.3 * q[2] + .5; const x0 = p[0] + a * p[2], y0 = p[1] - (b - 16) * p[2], x1 = q[0] + a * q[2], y1 = q[1] - (b - 16) * q[2]; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 74 * q[2], x1, y1); c.stroke(); } });
    const one = pic(256, 112, 1, .4375, c => { c.beginPath(); c.moveTo(128, 30); c.quadraticCurveTo(136, 34, 138, 46); c.bezierCurveTo(168, 34, 205, 30, 232, 40); c.lineTo(250, 34); c.lineTo(241, 46); c.lineTo(252, 47); c.lineTo(238, 55); c.lineTo(244, 60); c.bezierCurveTo(206, 60, 170, 68, 142, 68); c.lineTo(147, 94); c.quadraticCurveTo(128, 102, 109, 94); c.lineTo(114, 68); c.bezierCurveTo(86, 68, 50, 60, 12, 60); c.lineTo(18, 55); c.lineTo(4, 47); c.lineTo(15, 46); c.lineTo(6, 34); c.lineTo(24, 40); c.bezierCurveTo(51, 30, 88, 34, 118, 46); c.quadraticCurveTo(120, 34, 128, 30); c.fill(); });
    for (let i = 0; i < 16; i++) { const m = i ? new THREE.Mesh(one.geometry, (one.material as THREE.ShaderMaterial).clone()) : one; if (i) { (m.material as THREE.ShaderMaterial).uniforms.t.value = (one.material as THREE.ShaderMaterial).uniforms.t.value; m.frustumCulled = false; m.renderOrder = 9; m.visible = false; this.group.add(m); } this.birds.push(m); }
  }
  /** at: örnen. yaw: åt vilket håll den ser ut över dalen. */
  update(dt: number, time: number, line: string | null, t: number, at: THREE.Vector3, yaw: number, cam: THREE.Camera, tall: boolean) {
    this.f.set(-Math.sin(yaw), 0, -Math.cos(yaw)); this.s.set(Math.cos(yaw), 0, -Math.sin(yaw)); const F = this.f, S = this.s;
    const set = (m: THREE.Mesh, d: number, x: number, y: number, a: number, r = 1) => { m.visible = a > .01; if (!m.visible) return; const u = (m.material as THREE.ShaderMaterial).uniforms; u.uA.value = a; u.uR.value = r * 1.13; m.position.copy(at).addScaledVector(F, d).addScaledVector(S, x); m.position.y += y; m.rotation.set(0, yaw, 0); };
    for (const k of ['tag', 'ledning'] as const) this.a[k] += ((line === k && t > .3 ? 1 : 0) - this.a[k]) * (1 - Math.exp(-(line === k ? 2.6 : 3.4) * dt));
    const T = this.a.tag, L = this.a.ledning, w = tall ? .62 : 1, D = 62;
    set(this.rail, D, 0, 1.2, T * .8, Math.min(1, t / 1.6)); set(this.train, D - .3, (-46 + Math.min(t, 8) * 11.5) * w, 4.55, T * .95);
    for (const m of [this.rail, this.train]) m.scale.setScalar(w * 1.0); this.train.position.y -= (1 - w) * 2.6;
    set(this.power, D, tall ? 6 : 0, tall ? 9 : 11, L, Math.min(1, t / 1.9)); this.power.scale.setScalar(tall ? .74 : 1);
    this.birds.forEach((m, i) => {
      const lone = i < 2; let k = 0; if (line === 'forr') { const back = .25 + i * .06, out = 1.6 + (i - 2) * .26; k = Math.min(1, Math.max(0, (t - back) * 1.6)) * (lone ? 1 : 1 - Math.min(1, Math.max(0, (t - out) * 1.5))); } else if (line === 'hopp') k = (lone ? 1 : Math.min(1, Math.max(0, (t - 1.9 - (i - 2) * .2) * 1.4))) * (1 - Math.min(1, Math.max(0, (t - 8.6) * 1.4)));
      const u = (m.material as THREE.ShaderMaterial).uniforms, g = u.uA.value + (k - u.uA.value) * (1 - Math.exp(-5 * dt)), an = time * (.20 + (i % 3) * .03) + i * 2.39996, r = 7 + (i * 5 % 16), sz = 4.4 - (i % 4) * .6;
      set(m, 48 + Math.sin(an) * r * .6, Math.cos(an) * r * (tall ? .62 : 1.35), 7.5 + (i * 7 % 13) * (tall ? 1.05 : .72) + Math.sin(time * .5 + i) * .5, g); m.scale.setScalar(sz); if (m.visible) { m.lookAt(cam.position); m.rotateZ(-Math.cos(an) * .42); }
    });
  }
}
