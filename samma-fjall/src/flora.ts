import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import type { Shared } from './data';

/* Allt växer i en ruta som följer kameran: varje planta har en fast plats i världen. */
const PLACE = /* glsl */ `
attribute vec4 iP; uniform float uBox;
varying vec3 vC, vW; varying float vL;
vec2 place(){ vec2 b = iP.xy*uBox; return b+floor((uCam.xz-b)/uBox+.5)*uBox; }
vec3 ground(vec2 p){ vec3 a = textureLod(tMark, p/NEAR+.5, 1.).rgb; return earth(a); }
float inside(vec2 p){ vec2 n = abs(p/NEAR); return step(max(n.x,n.y),.485); }
float satOf(vec3 a){ float mx=max(a.r,max(a.g,a.b)), mn=min(a.r,min(a.g,a.b)); return (mx-mn)/((a.r+a.g+a.b)*.33+.02); }
`;

function seeds(n: number, seed: number) {
  const a = new Float32Array(n * 4); let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < a.length; i++) a[i] = r();
  return new THREE.InstancedBufferAttribute(a, 4);
}

export class Flora {
  group = new THREE.Group();
  density = 1;
  private grass: THREE.Mesh; private bush: THREE.Mesh; private rock: THREE.Mesh; private shade: THREE.Mesh;
  private gN = 20000; private bN = 1700;

  constructor(shared: Shared) {
    // --- grästuvor
    const g = new THREE.InstancedBufferGeometry(), v: number[] = [];
    for (let b = 0; b < 4; b++) {
      const a = b * 2.4, r = .05 + b * .035, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .035, dx = Math.cos(a + 1.3) * w, dz = Math.sin(a + 1.3) * w;
      const h = .75 + (b * 37 % 10) / 28, lx = Math.cos(a) * .22, lz = Math.sin(a) * .22;
      v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx * .35 + dx * .7, h * .6, z + lz * .35 + dz * .7);
      v.push(x - dx, 0, z - dz, x + lx * .35 + dx * .7, h * .6, z + lz * .35 + dz * .7, x + lx, h, z + lz);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('iP', seeds(this.gN, 11));
    this.grass = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...shared, uBox: { value: 150 } },
      vertexShader: COMMON + PLACE + /* glsl */ `
        void main(){
          vec2 p = place(); vec3 a = ground(p); vec4 m = textureLod(tMask, p/NEAR+.5, 0.);
          float d = distance(p, uCam.xz);
          float k = smoothstep(.30,.6,satOf(a))*(1.-step(.2,m.r))*(1.-step(.25,m.g))*inside(p);
          k *= smoothstep(uBox*.5,uBox*.36,d)*(.55+.9*iP.z);
          vec2 q = (p-uWind*uTime*1.5); float gu = textureLod(tNoise,q/vec2(330.,230.),0.).g*.6+textureLod(tNoise,(p-uWind*uTime*2.1)/118.,0.).b*.4;
          float sway = smoothstep(.35,.8,gu); float an = iP.w*6.283; mat2 R = mat2(cos(an),sin(an),-sin(an),cos(an));
          vec3 l = position*vec3(1.35,.82,1.35)*k; l.xz = R*l.xz; float y = position.y;
          l.xz += normalize(uWind)*(sway*.55+sin(uTime*(4.+iP.z*3.)+iP.w*40.)*.07)*y*y*k; l.y *= 1.-sway*.25;
          vW = vec3(p.x,height(p)-.04,p.y)+l;
          vL = textureLod(tSun,p/NEAR+.5,0.).r*cloudShadow(p);
          vec3 tip = mix(a*1.35+vec3(.03,.022,.008), vec3(.42,.29,.12), iP.z*.55);
          vC = mix(a*.75, tip, y);
          gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.);
        }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vC, vW; varying float vL;
        void main(){ vec3 v = normalize(vW-uCam); float b = pow(max(dot(v,uSun),0.),3.);
          vec3 c = vC*(SUNC*vL*(1.+b*1.6)+skyAmb(.8)); gl_FragColor = vec4(finish(haze(c,vW)),1.); }`,
    }));

    // --- videbuskar av lövknippen och block av sten, med långa skuggor
    const sd = seeds(this.bN, 77), bg = new THREE.InstancedBufferGeometry(), bp: number[] = [], bn: number[] = [];
    for (let i = 0; i < 34; i++) {
      const y = 1 - (i + .5) / 34 * 1.12, r = Math.sqrt(Math.max(0, 1 - y * y)), an = i * 2.39996, n = new THREE.Vector3(Math.cos(an) * r, Math.max(y, -.1) + .02, Math.sin(an) * r).normalize();
      const k = .70 + (i * 29 % 13) / 40, c = n.clone().multiplyScalar(k), t = new THREE.Vector3(Math.sin(i * 7.7), Math.cos(i * 3.1), Math.sin(i * 5.3 + 1)).cross(n).normalize(), u = n.clone().cross(t).lerp(n, .45).normalize(), w = .20 + (i * 17 % 7) / 38;
      const q = [[-.5, -.7], [.5, -.7], [.85, .35], [0, 1.15], [-.85, .35]].map(([x, z]) => c.clone().addScaledVector(t, x * w).addScaledVector(u, z * w));
      for (const j of [0, 1, 2, 0, 2, 4, 4, 2, 3]) { bp.push(q[j].x, q[j].y, q[j].z); bn.push(n.x, n.y, n.z); }
    }
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); bg.setAttribute('iP', sd);
    const ico = new THREE.IcosahedronGeometry(1, 1), rg = new THREE.InstancedBufferGeometry();
    rg.setAttribute('position', ico.getAttribute('position')); rg.setAttribute('normal', ico.getAttribute('position')); rg.setAttribute('iP', sd);
    const KIND = /* glsl */ `
      /* x: storlek, y: 1 = buske, 0 = block */
      vec2 kind(vec2 p, vec3 a, float h){
        vec4 m = textureLod(tMask,p/NEAR+.5,0.); float s = satOf(a), cl = textureLod(tNoise,p/420.,0.).b;
        float bush = step(.38,s)*smoothstep(1130.,960.,h)*step(.52,cl);
        float rock = (1.-bush)*step(iP.w, mix(.16,.6,step(s,.34)));
        float sz = bush*(.45+1.0*iP.z)+rock*(.35+2.1*pow(iP.z,3.));
        sz *= (1.-step(.2,m.r))*(1.-step(.12,m.g))*inside(p)*smoothstep(uBox*.5,uBox*.40,distance(p,uCam.xz));
        return vec2(sz,bush); }`;
    const clump = (g: THREE.BufferGeometry, bush: boolean) => new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...shared, uBox: { value: 860 } }, side: bush ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: COMMON + PLACE + KIND + /* glsl */ `varying vec3 vN;
        void main(){
          vec2 p = place(); float h = height(p); vec3 a = ground(p); vec2 k = kind(p,a,h); k.x *= step(.5, ${bush ? 'k.y' : '1.-k.y'});
          float an = iP.w*40.; mat2 R = mat2(cos(an),sin(an),-sin(an),cos(an)); vec3 l = position, n = normal; 
          ${bush ? `l *= vec3(1.25,.72,1.); l.xz = R*l.xz; n.xz = R*n.xz; float g = sin(uTime*2.1+p.x*.05+position.x*3.+iP.w*20.); l.xz += uWind*.010*l.y*(1.+g); l.y += .06;
            vC = mix(vec3(.105,.125,.060), mix(vec3(.19,.135,.050), vec3(.16,.075,.040), iP.z), smoothstep(.5,1.,iP.w))*(.22+1.0*max(position.y,0.))*(.8+.5*fract(position.x*7.+position.z*5.));`
    : `float lump = textureLod(tNoise,normal.xy*.21+normal.z*.13+iP.zw,0.).b-.5; l *= 1.+lump*.8; l.y *= .66; l.x *= 1.3; l.xz = R*l.xz; n.xz = R*n.xz; n = normalize(n+lump*.8); vC = vec3(.23,.21,.21)*(.7+.6*iP.w);`}
          vN = n; vW = vec3(p.x,h,p.y)+l*k.x;
          vL = cloudShadow(p)*smoothstep(.0,.12,textureLod(tSun,p/NEAR+.5,0.).r);
          gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.);
        }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec3 vC, vW, vN; varying float vL;
        void main(){ ${bush ? 'vec3 n = normalize(vN);' : 'vec3 n = normalize(mix(normalize(cross(dFdx(vW),dFdy(vW))), normalize(vN), .35));'} vec3 v = normalize(vW-uCam); float nl = max(dot(n,uSun)*.85+.15,0.);
          float thru = pow(max(dot(v,uSun),0.),3.)*${bush ? '.75' : '0.'};
          vec3 c = vC*(${bush ? '1.' : '.65+.7*texture2D(tNoise,vW.xz*.31+vW.y*.23).r'})*(SUNC*vL*(nl+thru)+skyAmb(.5+.5*n.y)*(.6+.4*n.y));
          gl_FragColor = vec4(finish(haze(c,vW)),1.); }`,
    }));
    this.bush = clump(bg, true); this.rock = clump(rg, false);
    const sg = new THREE.InstancedBufferGeometry(), sp: number[] = [], si: number[] = [];
    for (let i = 0; i <= 4; i++) sp.push(-1, i / 4, 0, 1, i / 4, 0);
    for (let i = 0; i < 4; i++) { const a = i * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.setAttribute('iP', sd);
    this.shade = new THREE.Mesh(sg, new THREE.ShaderMaterial({
      uniforms: { ...shared, uBox: { value: 860 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: COMMON + PLACE + KIND + /* glsl */ `varying vec2 vU;
        void main(){ vec2 p = place(); vec2 k = kind(p,ground(p),height(p));
          vec2 d = -normalize(uSun.xz), s = vec2(-d.y,d.x); vU = position.xy;
          vec2 q = p+d*(position.y*k.x*5.2-.3*k.x)+s*position.x*k.x*1.15;
          vL = smoothstep(.02,.25,textureLod(tSun,q/NEAR+.5,0.).r)*cloudShadow(p)*step(.01,k.x); vC = vec3(0.);
          vW = vec3(q.x,height(q)+.22+distance(q,uCam.xz)*.0022,q.y); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `varying vec2 vU; varying vec3 vC, vW; varying float vL;
        void main(){ float w = mix(.9,.45,vU.y); float a = smoothstep(w,w*.35,abs(vU.x))*smoothstep(1.,.25,vU.y)*vL*.62;
          gl_FragColor = vec4(.07,.055,.10,a*.85*exp(-distance(vW,uCam)/900.)); }`,
    }));
    for (const m of [this.grass, this.bush, this.rock, this.shade]) { m.frustumCulled = false; this.group.add(m); }
    this.bush.renderOrder = this.rock.renderOrder = 0; this.grass.renderOrder = 0; this.shade.renderOrder = 2;
  }
  update(agl: number) {
    const G = this.grass.geometry as THREE.InstancedBufferGeometry;
    this.grass.visible = agl < 75; G.instanceCount = Math.floor(this.gN * this.density);
    this.bush.visible = this.rock.visible = this.shade.visible = agl < 700;
    const n = Math.floor(this.bN * Math.min(1, .4 + this.density * .6));
    for (const m of [this.bush, this.rock, this.shade]) (m.geometry as THREE.InstancedBufferGeometry).instanceCount = n;
  }
}
