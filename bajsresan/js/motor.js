/* Motor: rendering, efterbehandling, kamera, vatten, partiklar. */
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),C=c=>new THREE.Color(c),cv=$('c'),TID={value:0};
const lugn=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rend=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
/* felkontrollen tvingar telefonen att vänta på varje shader: av */rend.debug.checkShaderErrors=false;rend.shadowMap.enabled=true;rend.shadowMap.type=THREE.PCFSoftShadowMap;
const kam=new THREE.PerspectiveCamera(32,1,.1,400);

/* ---------- material och former ---------- */
/* alla material delar samma kantljus-kod, färgen är en uniform. En egen kod per färg gav 96 grafikprogram och en laddning som aldrig tog slut på telefoner. */
const mats={},KANTKOD=s=>s.replace('#include <common>','#include <common>\nuniform vec3 kant;').replace('#include <opaque_fragment>','outgoingLight+=kant*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);\n#include <opaque_fragment>');
function mat(c,o={}){const k=c+JSON.stringify(o);if(mats[k])return mats[k];const{blank,kant,...p}=o,m=blank?new THREE.MeshPhysicalMaterial({color:c,roughness:.32,clearcoat:1,clearcoatRoughness:.12,...p}):new THREE.MeshStandardMaterial({color:c,roughness:.5,...p});
  const kf={value:C(kant||'#000')};m.onBeforeCompile=s=>{s.uniforms.kant=kf;s.fragmentShader=KANTKOD(s.fragmentShader)};m.customProgramCacheKey=()=>'kant';
  return mats[k]=m}
function mesh(g,m,par,p=[0,0,0],s,r){const o=new THREE.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(...p);if(s)typeof s==='number'?o.scale.setScalar(s):o.scale.set(...s);if(r)o.rotation.set(...r);o.castShadow=o.receiveShadow=true;par?.add(o);return o}
const grp=(par,p=[0,0,0],s=1)=>{const g=new THREE.Group;g.position.set(...p);g.scale.setScalar(s);par?.add(g);return g};
const KLOT=new THREE.SphereGeometry(1,32,20),SMAKLOT=new THREE.SphereGeometry(1,12,8),RULLE=new THREE.CylinderGeometry(1,1,1,28),HALV=new THREE.SphereGeometry(1,28,12,0,TAU,0,Math.PI/2);
const klot=(par,m,p,s,r)=>mesh(KLOT,m,par,p,s,r),cyl=(par,m,p,r,h,rot)=>mesh(RULLE,m,par,p,[r,h,r],rot);
/* låda med runda hörn */
const lador={};function lada(par,m,p,[w,h,d],r=.1,rot){const k=[w,h,d,r]+'';let g=lador[k];if(!g){g=lador[k]=new THREE.BoxGeometry(1,1,1,7,7,7);r=Math.min(r,w/2,h/2,d/2);const P=g.attributes.position,N=g.attributes.normal,v=V();for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const s=[Math.sign(v.x),Math.sign(v.y),Math.sign(v.z)];v.set(Math.pow(Math.abs(v.x)*2,2.2)*s[0],Math.pow(Math.abs(v.y)*2,2.2)*s[1],Math.pow(Math.abs(v.z)*2,2.2)*s[2]).normalize();N.setXYZ(i,v.x,v.y,v.z);P.setXYZ(i,(w/2-r)*s[0]+v.x*r,(h/2-r)*s[1]+v.y*r,(d/2-r)*s[2]+v.z*r)}g.computeBoundingSphere()}return mesh(g,m,par,p,null,rot)}
const svarv=(par,m,pts,p,s,n=40)=>mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(a=>new THREE.Vector2(...a))).getPoints(pts.length*7).map(v=>(v.x=Math.max(0,v.x),v)),n),m,par,p,s);
const slang=(par,m,pts,r,o={})=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),!!o.sluten,'catmullrom',o.t??.5),o.n||pts.length*10,r,o.m||10,!!o.sluten),m,par);
/* spänn en cylinder mellan två punkter */
const UPP=V(0,1,0),_d=V();function spann(o,a,b,r){_d.subVectors(b,a);const l=_d.length()||.001;o.position.addVectors(a,b).multiplyScalar(.5);o.scale.set(r,l,r);o.quaternion.setFromUnitVectors(UPP,_d.divideScalar(l))}
/* slå ihop allt stillastående per material: färre ritanrop */
function baka(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map,bort=[];g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.rorlig)return;const k=o.material.uuid+o.castShadow;(by.get(k)||by.set(k,[]).get(k)).push(o);bort.push(o)});
  for(const L of by.values()){let n=0,m=0;for(const o of L){n+=o.geometry.attributes.position.count;m+=(o.geometry.index||o.geometry.attributes.position).count}const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),I=new Uint32Array(m);let a=0,b=0;const v=V(),nm=new THREE.Matrix3,M=new THREE.Matrix4;
    for(const o of L){const q=o.geometry,p=q.attributes.position,t=q.attributes.normal,u=q.attributes.uv;M.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(M);const flip=M.determinant()<0;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M).toArray(P,(a+i)*3);v.fromBufferAttribute(t,i).applyMatrix3(nm).normalize().toArray(N,(a+i)*3);if(u){U[(a+i)*2]=u.getX(i);U[(a+i)*2+1]=u.getY(i)}}
      const c=q.index?q.index.count:p.count;for(let i=0;i<c;i++){const j=flip?i-i%3+[0,2,1][i%3]:i;I[b++]=a+(q.index?q.index.getX(j):j)}a+=p.count}
    const G=new THREE.BufferGeometry;G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.setIndex(new THREE.BufferAttribute(I,1));const o=new THREE.Mesh(G,L[0].material);o.castShadow=L[0].castShadow;o.receiveShadow=true;g.add(o)}
  for(const o of bort)o.parent.remove(o);return g}
/* målad yta */
function duk(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
function skylt(par,text,p,[w,h],{bg='#fff',fg='#17324a',typ='"Titan One"',rot,r=.3,glod}={}){const t=duk(w*160|0,h*160|0,(x,W,H)=>{x.fillStyle=bg;x.beginPath();x.roundRect(0,0,W,H,H*r);x.fill();x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';let s=H*.62;do x.font=`800 ${s}px ${typ},"Baloo 2",sans-serif`;while(x.measureText(text).width>W*.88&&(s*=.94)>9);x.fillText(text,W/2,H*.54)});
  const m=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.5,emissive:glod?'#fff':'#000',emissiveMap:glod?t:null,emissiveIntensity:.5}),par,p,null,rot);m.castShadow=false;m.userData.rorlig=1;return m}

/* ---------- ljus ---------- */
const miljo=(()=>{const s=new THREE.Scene,b=(c,i,p,q)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...q),new THREE.MeshBasicMaterial({color:C(c).multiplyScalar(i)}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 a=vec3(.42,.72,.95),b=vec3(.95,.93,.88),c=vec3(.42,.3,.26);gl_FragColor=vec4(p.y>0.?mix(b,a,pow(p.y,.6)):mix(b*.7,c,pow(-p.y,.4)),1.);}'})));
  b('#fff',9,[-9,14,10],[9,7,.1]);b('#fff4dd',6,[14,9,4],[3,12,.1]);b('#d8f4ff',5,[0,18,-6],[14,5,.1]);b('#fff',4,[-16,4,2],[2,9,.1]);
  const P=new THREE.PMREMGenerator(rend),t=P.fromScene(s,.03).texture;P.dispose();return t})();
function scen(bg,{sol=[4,9,7],yta=7,styrka=2.4,himmel='#dff4ff',mark='#c9a58a',fyll=.75,env=.5}={}){const s=new THREE.Scene;s.background=C(bg);s.fog=new THREE.Fog(bg,1e5,2e5);/* dimma överallt, annars dubbla shaders */s.environment=miljo;s.userData.env=env;
  s.add(new THREE.HemisphereLight(himmel,mark,fyll));const l=new THREE.DirectionalLight('#fff1da',styrka);l.position.set(...sol);l.castShadow=true;l.shadow.mapSize.set(1536,1536);l.shadow.radius=5;l.shadow.bias=-.0004;l.shadow.normalBias=.03;const k=l.shadow.camera;k.left=k.bottom=-yta;k.right=k.top=yta;k.far=60;s.add(l,l.target);s.sol=l;s.solAv=V(...sol);return s}
/* three r160 har ingen scene.environmentIntensity: sätt den på materialen */
const envNiva=s=>s.traverse(o=>{if(o.material?.isMeshStandardMaterial&&!o.material.userData.e){o.material.userData.e=1;o.material.envMapIntensity=s.userData.env}});

/* ---------- vatten ---------- */
const VORO=`vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vor(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);d=min(d,length(g+.5+.45*sin(t+6.28*h2(i+g))-f));}return d;}`;
/* yta: ljusnät, glitter, himmel i sned vinkel */
function vattenyta({c1='#0fa3c4',c2='#6ee9ef',skala=1.1,fart=[0,0],himmel='#d9f7ff',virvel=0,vag=.05,alfa=1}={}){return new THREE.ShaderMaterial({transparent:alfa<1,uniforms:{t:TID,c1:{value:C(c1)},c2:{value:C(c2)},hi:{value:C(himmel)},f:{value:new THREE.Vector2(...fart)},k:{value:skala},vi:{value:virvel},vg:{value:vag},al:{value:alfa}},
  vertexShader:`uniform float t,vg;varying vec3 w,o;varying vec2 u;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);p.y+=vg*(sin(p.x*2.1+t*2.3)+sin(p.z*2.7-t*1.9+p.x));w=p.xyz;o=position;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform float t,k,vi,al;uniform vec3 c1,c2,hi;uniform vec2 f;varying vec3 w,o;varying vec2 u;${VORO}
  void main(){vec2 p=w.xz;if(vi>0.){float r=length(o.xy),a=atan(o.y,o.x)+t*vi*1.6-vi*1.3/(r+.16);p=vec2(cos(a),sin(a))*r*1.6+vec2(0.,t*.1);}p=p*k+f*t;
  float a=vor(p,t*1.2),b=vor(p*1.9+3.,-t*1.5);float n=pow(a,2.6)*1.5+pow(b,3.)*.6;vec3 v=normalize(cameraPosition-w);vec2 g=vec2(a-vor(p+vec2(.08,0.),t*1.2),a-vor(p+vec2(0.,.08),t*1.2))*2.2;vec3 N=normalize(vec3(g.x,1.,g.y));
  float fr=pow(1.-clamp(dot(v,N),0.,1.),3.);vec3 H=normalize(v+normalize(vec3(.35,.8,.45)));float s=pow(max(dot(N,H),0.),160.);
  vec3 c=mix(c1,c2,clamp(n,0.,1.));c+=vec3(1.)*smoothstep(.92,1.25,n)*.8;c=mix(c,hi,fr*.65)+s*3.;gl_FragColor=vec4(c,al);}`})}
/* snitt: vattnet sett genom en glasvägg, med vågig kant */
function vattensnitt(par,x,y0,z,w,h,{c1='#0b86b8',c2='#58dcec',alfa=.5}={}){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:TID,c1:{value:C(c1)},c2:{value:C(c2)},niva:{value:y0+h*.8},y0:{value:y0},al:{value:alfa}},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform float t,niva,y0,al;uniform vec3 c1,c2;varying vec3 w;${VORO}
  void main(){float y=niva+.05*sin(w.x*2.3+t*2.4)+.03*sin(w.x*5.1-t*3.1),d=y-w.y;if(d<0.)discard;float g=clamp(d/(niva-y0+.01),0.,1.);
  float l=pow(vor(vec2(w.x*.9+d*.35,w.y*.45)+vec2(t*.12,0.),t),3.);vec3 c=mix(c2,c1,g);c+=l*(1.-g)*.55;float k=smoothstep(.1,.05,d);gl_FragColor=vec4(mix(c,vec3(1.),k*.9),mix(al+g*.18+l*.1,.95,k));}`});
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h+1),m);o.position.set(x,y0+h/2+.5,z);o.renderOrder=5;o.userData.rorlig=1;par.add(o);return o}

/* ---------- partiklar ---------- */
const stank=(()=>{const N=420,m=new THREE.InstancedMesh(SMAKLOT,new THREE.MeshStandardMaterial({roughness:.15,envMap:miljo}),N),L=[];m.frustumCulled=false;m.castShadow=false;for(let i=0;i<N;i++){L.push({l:0,p:V(),v:V()});m.setColorAt(i,C('#fff'))}let n=0;const M=new THREE.Matrix4,q=new THREE.Quaternion,s=V();
  return{m,till(p,o){const a=L[n];a.p.copy(p);a.v.copy(o.v);a.r=o.r;a.l=a.m=o.l;a.g=o.g??9;a.vax=o.vax||0;a.br=o.br||0;m.setColorAt(n,C(o.c));m.instanceColor.needsUpdate=true;n=(n+1)%N},
    steg(dt){for(let i=0;i<N;i++){const a=L[i];if(a.l>0){a.l-=dt;a.v.y-=a.g*dt;if(a.br)a.v.multiplyScalar(Math.exp(-a.br*dt));a.p.addScaledVector(a.v,dt);a.r+=a.vax*dt}s.setScalar(a.l>0?a.r*Math.min(1,a.l/a.m*3):0);m.setMatrixAt(i,M.compose(a.p,q,s))}m.instanceMatrix.needsUpdate=true},tom(){for(const a of L)a.l=0}}})();
const spruta=(p,n,c,fart=4,r=.08,o={})=>{for(let i=0;i<n;i++){const v=V(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(rnd(.3,1)*fart);v.y=Math.abs(v.y)+fart*(o.upp??.4);stank.till(p,{v,r:r*rnd(.5,1.2),l:rnd(.5,1.1)*(o.liv||1),c:Array.isArray(c)?pick(c):c,g:o.g,vax:o.vax,br:o.br})}};
const pruttmoln=(p,s=1)=>{for(let i=0;i<9;i++)stank.till(p.clone().add(V(rnd(-.15,.15)*s,rnd(-.1,.1)*s,rnd(-.1,.1)*s)),{v:V(rnd(-1,1),rnd(.2,1.2),rnd(-.4,.4)).multiplyScalar(s),r:rnd(.05,.1)*s,vax:.28*s,l:rnd(.4,.8),g:-1,br:2,c:pick(['#d6f07a','#eaf9a6','#c2e55c'])})};
const VATTEN=['#bff4ff','#7fe3f5','#ffffff','#4fc9e6'],KONFETTI=['#ffd02e','#ff5a36','#ff5c93','#38d6c4','#ffffff','#8f6bff'];

/* ---------- efterbehandling: glöd, färg, spolövergång ---------- */
const post=(()=>{const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),s=new THREE.Scene,q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;s.add(q);const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false});
  const o={type:THREE.HalfFloatType},A=new THREE.WebGLRenderTarget(4,4,{...o,samples:4}),B=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{...o,depthBuffer:false}));
  const ljus=M({a:{value:A.texture},px:{value:new THREE.Vector2}},`uniform sampler2D a;uniform vec2 px;varying vec2 u;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 d=min(texture2D(a,u+px*(vec2(i%2,i/2)*2.-1.)).rgb,vec3(6.));float l=max(d.r,max(d.g,d.b));c+=d*smoothstep(1.1,2.2,l);}gl_FragColor=vec4(c*.25,1.);}`);
  const sudd=M({a:{value:null},d:{value:new THREE.Vector2}},`uniform sampler2D a;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(a,u).rgb*.2;for(int i=1;i<6;i++){float w=.4*exp(-float(i*i)*.11)*.48;c+=(texture2D(a,u+d*float(i)).rgb+texture2D(a,u-d*float(i)).rgb)*w;}gl_FragColor=vec4(c,1.);}`);
  const slut=M({a:{value:A.texture},b:{value:null},w:{value:0},t:TID,as:{value:1},ce:{value:new THREE.Vector2(.5,.5)},lu:{value:lugn?1:0},blixt:{value:0}},`uniform sampler2D a,b;uniform float w,t,as,lu,blixt;uniform vec2 ce;varying vec2 u;
  vec3 ton(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
  void main(){vec2 q=(u-ce)*vec2(as,1.);float r=length(q),R=length(vec2(as,1.))*.75;vec2 z=u;float k=w*w;if(w>0.&&lu<.5){float g=k*5.*exp(-r*1.6);q=mat2(cos(g),-sin(g),sin(g),cos(g))*q*(1.+k*.8);z=ce+q/vec2(as,1.);}
  vec3 c=texture2D(a,z).rgb+texture2D(b,z).rgb*.4;c=ton(pow(c*.98,vec3(1.1)));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.1);c*=1.-.2*smoothstep(.45,1.05,length((u-.5)*vec2(1.,1.1)));c+=blixt;
  if(w>0.){if(lu>.5)c=mix(c,vec3(.02,.2,.27),w);else{float e=R*(1.-k)*1.05,an=atan(u.y-ce.y,(u.x-ce.x)*as);float sp=sin(an*3.+log(r+.02)*7.-t*9.);vec3 v=mix(vec3(.01,.24,.36),vec3(.06,.52,.62),smoothstep(-.3,.3,sp));v=mix(v,vec3(.75,.97,1.),smoothstep(.86,.97,sp));v=mix(v,vec3(.9,1.,1.),smoothstep(.05,.0,r-e)*step(e,r));c=mix(c,v,smoothstep(e-.004,e+.004,r));}}
  c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(fract(sin(dot(u,vec2(12.98,78.2)))*43758.5)-.5)/255.,1.);}`);
  const kor=(m,t)=>{q.material=m;rend.setRenderTarget(t);rend.render(s,cam)};
  return{slut,storlek(w,h){A.setSize(w,h);B.forEach(b=>b.setSize(Math.max(2,w>>2),Math.max(2,h>>2)));ljus.uniforms.px.value.set(1/w,1/h);slut.uniforms.as.value=w/h},
    /* rita allt en gång i förväg: då är shaders, former och bilder redan på plats i grafikkortet */forbered(sc,k){rend.setRenderTarget(A);return rend.compileAsync(sc,k)},varm(sc,k){const L=[];sc.traverse(o=>{L.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});rend.setRenderTarget(A);rend.render(sc,k);for(const[o,v,f]of L){o.visible=v;o.frustumCulled=f}},
    rita(sc,k){if(slut.uniforms.w.value>=1&&!lugn){kor(slut,null);return}rend.setRenderTarget(A);rend.render(sc,k);kor(ljus,B[0]);const[x,y]=[1.6/B[0].width,1.6/B[0].height];for(const g of[1,2.2]){sudd.uniforms.a.value=B[0].texture;sudd.uniforms.d.value.set(x*g,0);kor(sudd,B[1]);sudd.uniforms.a.value=B[1].texture;sudd.uniforms.d.value.set(0,y*g);kor(sudd,B[0])}slut.uniforms.b.value=B[0].texture;kor(slut,null)}}})();

/* ---------- storlek och kamera ---------- */
let W=1,H=1,kval=1;
function storlek(){W=innerWidth;H=innerHeight;let d=Math.min(devicePixelRatio||1,2)*kval;d=Math.min(d,Math.sqrt(2.1e6/(W*H)));rend.setPixelRatio(d);rend.setSize(W,H,false);post.storlek(Math.max(2,W*d|0),Math.max(2,H*d|0));kam.aspect=W/H}
storlek();addEventListener('resize',storlek);
/* bild: titta på en punkt från ett håll så att w × h alltid får plats */
const bild={mal:V(),hall:V(0,.2,1),w:6,h:6,oy:0,ox:0,fov:32,k:3,_p:V(),_l:V(),_oy:0,_ox:0,skak:0};
function tagning(o,direkt){if(o.mal)bild.mal.set(...o.mal);if(o.hall)bild.hall.set(...o.hall).normalize();for(const k of['w','h','oy','fov','k'])if(o[k]!=null)bild[k]=o[k];bild.ox=o.ox||0;bild.fri=null;if(direkt)bild.nu=1}
function kamera(dt){const b=bild;if(b.fri)b.fri(dt);else{const t=Math.tan(b.fov*Math.PI/360),d=Math.max(b.h/2/t,b.w/2/(t*kam.aspect)),a=b.nu?1:1-Math.exp(-dt*b.k),sv=lugn?0:1,p=b.hall.clone().multiplyScalar(d).add(b.mal);p.x+=sin(T*.5)*.018*d*sv;p.y+=sin(T*.37)*.012*d*sv;b._p.lerp(p,a);b._l.lerp(b.mal,a);kam.fov+=(b.fov-kam.fov)*a;kam.position.copy(b._p);kam.up.set(0,1,0);kam.lookAt(b._l);b._oy+=(b.oy-b._oy)*a;b._ox+=(b.ox-b._ox)*a;b.nu=0}
  b.skak=Math.max(0,b.skak-dt*1.6);if(b.skak&&!lugn){const s=b.skak*b.skak*.25;kam.position.x+=rnd(-s,s);kam.position.y+=rnd(-s,s);kam.rotateZ(rnd(-s,s)*.08)}
  if((b._oy||b._ox)&&!b.fri)kam.setViewOffset(W,H,b._ox*W,b._oy*H,W,H);else kam.clearViewOffset();kam.updateProjectionMatrix();kam.updateMatrixWorld()}
const _v=V(),skarm=p=>{_v.copy(p).project(kam);return[(_v.x+1)/2*W,(1-_v.y)/2*H]};
const varlds=o=>o.getWorldPosition(V());
/* fingret i världen, på ett plan med fast z */
function peka(x,y,z){_v.set(x/W*2-1,1-y/H*2,.5).unproject(kam).sub(kam.position);return kam.position.clone().addScaledVector(_v,(z-kam.position.z)/_v.z)}
const narmast=(L,x,y,max=Math.max(64,Math.min(W,H)*.17))=>{let b=null,m=max;for(const o of L){const[a,c]=skarm(varlds(o.g||o)),d=Math.hypot(a-x,c-y);if(d<m){m=d;b=o}}return b};
let T=0;
