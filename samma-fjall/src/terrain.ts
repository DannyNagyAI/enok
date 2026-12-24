import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import { FAR, type Land, type Shared } from './data';

const GRID = 24, LEVELS = 9, LEAF = FAR / 256, MAX = 700;

/** Kvadträd med steglös övergång (CDLOD): inga skarvar, inget som poppar, ett ritanrop. */
export class Terrain {
  mesh: THREE.Mesh;
  range = 760;
  private geo = new THREE.InstancedBufferGeometry();
  private nodes = new Float32Array(MAX * 4);
  private attr: THREE.InstancedBufferAttribute;
  private bounds; private fr = new THREE.Frustum(); private m = new THREE.Matrix4(); private box = new THREE.Box3();
  private count = 0; private cam = new THREE.Vector3();
  uni: Shared;

  constructor(land: Land, shared: Shared) {
    this.bounds = land.bounds();
    const v: number[] = [], ix: number[] = [], w = GRID + 1;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) v.push(i, 0, j);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const a = j * w + i;
      if ((i + j) & 1) ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); else ix.push(a, a + w, a + w + 1, a, a + w + 1, a + 1);
    }
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.geo.setIndex(ix);
    this.attr = new THREE.InstancedBufferAttribute(this.nodes, 4); this.attr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('iNode', this.attr);
    this.uni = { ...shared, uRange: { value: 760 }, uBird: { value: new THREE.Vector4(0, 0, 0, 0) }, uBirdDir: { value: new THREE.Vector2(0, 1) }, uDjur: { value: new THREE.Vector4(0, 0, 0, 1) }, uDjurS: { value: new THREE.Vector4(.6, .35, 1.05, 0) } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uni,
      vertexShader: COMMON + /* glsl */ `
        attribute vec4 iNode; uniform float uRange; varying vec3 vP;
        void main(){
          float cell = iNode.z/${GRID}.; vec2 g = position.xz; vec2 p = iNode.xy+g*cell;
          float R = uRange*exp2(iNode.w);
          float d = distance(vec3(p.x, height(p), p.y), uCam);
          float k = clamp((d/R-.72)/.24, 0., 1.);
          p -= mod(g, 2.)*cell*k;
          vP = vec3(p.x, height(p), p.y);
          gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.);
        }`,
      fragmentShader: FRAG + COMMON + /* glsl */ `
        varying vec3 vP; uniform vec4 uBird; uniform vec2 uBirdDir; uniform float uVinter; uniform vec4 uDjur, uDjurS;
        vec2 n2(vec2 p){ return texture2D(tNoise,p).rb; }
        void main(){
          vec2 p = vP.xz; float nw = nearW(p); vec2 u = p/NEAR+.5, uf = p/FAR+.5;
          vec3 r = vP-uCam; float dist = length(r); vec3 v = r/dist;
          vec3 alb = texture2D(tMarkF,uf).rgb, mk = texture2D(tMaskF,uf).rgb; float sun = texture2D(tSunF,uf).r;
          if (nw > 0.) {
            vec2 wob = (texture2D(tNoise,p/170.).gb-.5)*9.;
            alb = mix(alb, texture2D(tMark,u+wob/NEAR).rgb, nw);
            mk = mix(mk, texture2D(tMask,u+wob*.6/NEAR).rgb, nw); sun = mix(sun, texture2D(tSun,u).r, nw);
          }
          alb = earth(alb); if (uVinter > .001) mk.r = max(mk.r, uVinter*(.22+.62*texture2D(tNoise,p/23.).b)); /* första snön, bara hos björnen */
          float lum = dot(alb, vec3(.33)), sat = (max(alb.r,max(alb.g,alb.b))-min(alb.r,min(alb.g,alb.b)))/(lum+.02);
          float veg = smoothstep(.28,.85,sat);

          /* penseldrag på flera avstånd */
          vec2 sd = normalize(uSun.xz);
          float fA = exp(-dist/5200.), fB = exp(-dist/480.), fC = exp(-dist/140.);
          vec2 a0 = n2(p/310.), a1 = n2((p+sd*7.)/310.);
          vec2 b0 = n2(p/57.+.31), b1 = n2((p+sd*1.1)/57.+.31);
          float bump = (a0.y-a1.y)*2.6*fA+(b0.x-b1.x)*.9*fB+(b0.y-b1.y)*1.1*fB;
          float sm = 1.-smoothstep(.30,.55,mk.r+(a0.y-.5)*.34*fA+(b0.y-.5)*.12*fB);
          float snow = 1.-sm;
          float wat = smoothstep(.42,.58,mk.g+(b0.y-.5)*.12*fB);
          vec2 e = vec2(12.,0.); vec2 gr = vec2(height(p+e.xy)-height(p-e.xy), height(p+e.yx)-height(p-e.yx))/24.;
          float steep = smoothstep(.34,.75,length(gr))*(1.-uSkogig*.88);
          alb *= 1.+((a0.y-.5)*.5*fA+(b0.x-.5)*.34*fB+(b0.y-.5)*.30*fB);
          /* klipphyllor och rasbranter: skikt som följer höjden, rännor som följer lutningen */
          vec2 dn = normalize(gr+1e-4); float along = abs(dn.x) > abs(dn.y) ? p.y : p.x;
          float ledge = texture2D(tNoise, vec2(along/900., vP.y/95.+a0.y*.35)).b, gully = texture2D(tNoise, vec2(along/210., vP.y/1500.)).b;
          float rockT = ledge*.55+gully*.45-.5; alb *= 1.+rockT*1.5*steep*exp(-dist/9000.)*(1.-snow); bump += rockT*.9*steep;
          alb = mix(alb, alb*vec3(1.16,.94,.78), smoothstep(.55,.85,a0.y)*veg*fA*.8);
          alb = mix(alb, alb*vec3(.80,1.08,.82), smoothstep(.45,.15,a0.x)*veg*fA*.7);
          if (fC > .02) {
            float fD = exp(-dist/9.); vec2 c0 = n2(p/9.1), c1 = n2((p+sd*.18)/9.1); alb *= 1.+(c0.x-.5)*.9*fC*(1.-fD*.55); bump += (c0.x-c1.x)*1.4*fC*(1.-fD*.7);
            if (fD > .02) {                                                /* tätt inpå: grus, mossa och lav */
              vec2 d0 = n2(p/1.37+.2), d1 = n2((p+sd*.02)/1.37+.2), g0 = n2(p/.47), g1 = n2((p+sd*.008)/.47); 
              float peb = smoothstep(.60,.72,d0.y)*(1.-snow); alb *= 1.+((d0.x-.5)*.7+(g0.x-.5)*.5)*fD*(1.-snow*.8); alb = mix(alb, vec3(.20,.18,.18)*(.7+.7*g0.y), peb*fD*.55*(1.-veg));
              alb = mix(alb, alb*vec3(.62,.80,.55), smoothstep(.55,.7,g0.y+d0.y*.3-.1)*fD*veg*.6); bump += ((d0.x-d1.x)*1.6+(g0.y-g1.y)*1.0)*fD;
            }
          }

          float spark = 0.;
          if (snow > .02 && fC > .02) {
            float fS = exp(-dist/26.); vec2 s0 = n2(p*vec2(.9,.34)/1.9), s1 = n2((p+sd*.03)*vec2(.9,.34)/1.9), k0 = n2(p/.31), k1 = n2((p+sd*.006)/.31); bump += ((s0.y-s1.y)*7.5+(k0.x-k1.x)*2.6)*fS*snow;
            vec2 q = p*46., i = floor(q); float h1 = fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5), h2 = fract(h1*91.7+dot(v,vec3(23.,17.,29.))); spark = step(.975,h1)*smoothstep(.10,0.,abs(h2-.5))*smoothstep(.42,.1,length(fract(q)-.5))*exp(-dist/7.)*snow;
          }
          alb *= mix(vec3(1.), vec3(.80,.72,.62), exp(-dist/110.)*(1.-snow));
          if (uSkogig > .5) { /* Sonfjället: grå blockmark med gulgrön lav på kalfjället, renlav och mossa nära */
            float o = 1.-snow, hog = smoothstep(860.,1010.,vP.y); alb = mix(alb, dot(alb,vec3(.4,.4,.2))*mix(vec3(1.16,1.0,.78),vec3(1.05,1.08,.86),a0.x), o*mix(.42,.80,hog));
            if (fC > .02) { vec2 l0 = n2(p/5.7+.13), l1 = n2(p/.71), l2 = n2(p/.19); float lav = smoothstep(.55,.74,l0.x+(l1.y-.5)*.42)*fC*o*(1.-wat), mo = smoothstep(.52,.68,l0.y+(l1.x-.5)*.5)*fC*o*(1.-wat);
              alb = mix(alb, vec3(.085,.100,.026)*(.45+1.1*l2.x), mo*.72); alb = mix(alb, vec3(.27,.275,.195)*(.6+.75*l2.y), lav*.62); bump += (l1.y-.5)*.9*lav; }
          }
          bump *= 1.-.45*uSkogig*(1.-fC);
          float cs = cloudShadow(p);
          bump = bump/(1.+abs(bump)*1.1); float lit = sun*(1.+bump*mix(1.05,.35,snow))*cs;

          /* örnens egen skugga, utdragen bort från solen */
          if (uBird.w > .01) {
            vec2 q = p-uBird.xy; vec2 f = uBirdDir, s = vec2(-f.y,f.x); vec2 l = vec2(dot(q,s), dot(q,f))/uBird.z;
            float wing = length(vec2(l.x*.88, (l.y-.10*abs(l.x))*3.6)), body = length(vec2(l.x*5.5, l.y*1.9+.1));
            float sh = 1.-smoothstep(.65,1.2,min(wing,body)); lit *= 1.-sh*uBird.w;
          }
          /* björnens skugga: en lång kropp på fyra ben, utdragen bort från solen, och mörkt under tassarna */
          if (uDjurS.w > .01) { vec2 q = p-uDjur.xy; if (dot(q,q) < 90.) { vec2 f = uDjur.zw, d = -normalize(uSun.xz); float L = length(uSun.xz)/uSun.y, u = dot(q,d); vec2 g0 = q-d*clamp(u,uDjurS.y*L,uDjurS.z*L); float w = length(g0-f*clamp(dot(g0,f),-uDjurS.x,uDjurS.x)), l = 9.;
            for (int i = 0; i < 2; i++) { vec2 b = q-f*(i == 0 ? .75 : -.75)*uDjurS.x; b -= d*clamp(dot(b,d),0.,uDjurS.z*L*.7); l = min(l,length(b)); } float sh = max(1.-smoothstep(.20,.46,w),1.-smoothstep(.07,.24,l)); lit *= 1.-sh*uDjurS.w*.9; float c = length(q-f*clamp(dot(q,f),-uDjurS.x*.8,uDjurS.x*.8)); alb *= 1.-.5*uDjurS.w*(1.-smoothstep(.1,.62,c)); } }
          /* vindvågor genom gräset */
          float gust = texture2D(tNoise,(p-uWind*uTime*1.5)/vec2(330.,230.)).g*.6+texture2D(tNoise,(p-uWind*uTime*2.1)/118.).b*.4;
          float wave = smoothstep(.52,.78,gust)*veg*exp(-dist/1500.)*(1.-snow);
          alb = mix(alb, alb*1.22+vec3(.050,.040,.018), wave*.7);

          float back = pow(max(dot(v,uSun),0.),3.);
          alb = mix(alb, vec3(.90,.90,.92)*(.90+.2*a0.x), snow);
          vec3 amb = skyAmb(mk.b)*mix(.42,1.,mk.b); amb = mix(amb, vec3(dot(amb,vec3(.33)))*vec3(1.02,1.02,1.18), snow*.55);
          vec3 c = alb*(SUNC*lit*(1.+back*.45*veg*(1.-snow))+amb);
          c += SUNC*lit*alb*vec3(1.,.72,.35)*back*veg*.3;              /* genomlyst gräs i motljus */

          c += SUNC*spark*lit*2.2;
          if (wat > .01) {
            vec2 w1 = texture2D(tNoise,(p-uWind*uTime*.35)/47.).rb-.5, w2 = texture2D(tNoise,(p+uWind.yx*uTime*.22)/19.).rb-.5;
            float rip = mix(.010,.040,exp(-dist/500.))*(.4+gust);
            vec3 n = normalize(vec3((w1.x+w2.y)*rip, 1., (w1.y+w2.x)*rip)); vec3 rf = reflect(v,n); rf.y = abs(rf.y);
            float fr = .03+.97*pow(1.-max(dot(-v,n),0.),4.);
            vec3 deep = vec3(.012,.035,.055)+alb*.05;
            vec3 wc = mix(deep*(.6+cs), skyBase(rf)*.92, clamp(fr*1.15,0.,1.));
            float g = max(dot(rf,uSun),0.);
            wc += vec3(3.4,1.9,.8)*(pow(g,420.)*2.2+pow(g,40.)*.16)*cs*smoothstep(.02,.2,sun+.1);
            c = mix(c, wc, wat);
          }
          gl_FragColor = vec4(finish(haze(c, vP)), 1.);
        }`,
    });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }

  private visit(l: number, i: number, j: number, inside: boolean) {
    const b = this.bounds[l], k = j * b.n + i, s = LEAF * (1 << l), x = i * s - FAR / 2, z = j * s - FAR / 2;
    this.box.min.set(x, b.lo[k], z); this.box.max.set(x + s, b.hi[k], z + s);
    if (!inside && !this.fr.intersectsBox(this.box)) return;
    if (l > 0 && this.box.distanceToPoint(this.cam) < this.range * (1 << (l - 1))) {
      for (let q = 0; q < 4; q++) this.visit(l - 1, i * 2 + (q & 1), j * 2 + (q >> 1), inside);
      return;
    }
    if (this.count >= MAX) return;
    const o = this.count++ * 4; this.nodes[o] = x; this.nodes[o + 1] = z; this.nodes[o + 2] = s; this.nodes[o + 3] = l;
  }
  update(camera: THREE.PerspectiveCamera) {
    this.uni.uRange.value = this.range; this.cam.copy(camera.position);
    this.fr.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.count = 0; this.visit(LEVELS - 1, 0, 0, false);
    this.geo.instanceCount = this.count; this.attr.needsUpdate = true;
  }
}
