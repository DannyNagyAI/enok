import * as THREE from 'three';
import { COMMON, FRAG } from '../glsl';
import type { Shared } from '../data';

/* Skogens ljus. Samma sol och färgkurva som på fjället, men med solfläckar, grönt återsken och dis mellan stammarna. */
export const LJUS = COMMON + /* glsl */ `
uniform sampler2D tSk, tBoj; uniform mat4 uSk; uniform vec3 uDj, uDjF; uniform float uGr, uHog, uFjall; uniform vec2 uSvaj; uniform vec4 uGran, uOrn; uniform sampler2D tFjall;
/* bara boträdets topp svajar: mest högst upp */
vec2 svaj(vec3 p){ float k = max(0.,(p.y-uGran.y)/uGran.w-.38)/.62; return length(p.xz-uGran.xz) < 3.2 ? uSvaj*k*k*uGr : vec2(0.); }
vec3 skogsdis(vec3 d){ float az = .5+.5*dot(normalize(d.xz+1e-4), normalize(uSun.xz)), sd = max(dot(d,uSun),0.);
  vec3 c = mix(vec3(.150,.205,.170), vec3(.44,.385,.21), smoothstep(.05,.95,az)); c = mix(c, vec3(1.55,.98,.42), pow(az,7.)*.62*smoothstep(-.35,.25,d.y)); c += vec3(1.,.62,.25)*(pow(sd,7.)*.36+pow(sd,60.)*.7);
  c = mix(c, mix(vec3(.34,.45,.46),vec3(1.0,.82,.52),az), smoothstep(.10,.75,d.y)*.8); return uHog > .001 ? mix(c, skyBase(d), uHog) : c; } /* ovanför skogen är himlen fjällets */
/* fjället långt borta, från tools/baka_utsikt.py. Höjden är dragen 1,8 gånger, som när ögat söker sig dit. */
vec3 fjall(vec3 d, vec3 himmel){ float el = degrees(asin(clamp(d.y,-1.,1.)))/1.8, u = fract((287.+degrees(atan(d.z,d.x)+1.62))/360.); if (el > 7.4) return himmel; vec4 t = textureLod(tFjall, vec2(u,(7.5-max(el,-3.4))/11.), 0.);
  vec3 a = mix(vec3(.050,.070,.040), vec3(.20,.155,.125), smoothstep(.02,.42,t.b)); a = mix(a, vec3(.80,.82,.88), smoothstep(.46,.78,t.b)); vec3 c = a*(SUNC*t.r*1.15+skyAmb(.8)*1.9); float T = pow(1.-t.g*.985, 1.05)*mix(.52,1.,smoothstep(.05,.42,t.g)); /* kvällsdimma i dalen */ vec3 h = hazeCol(d)*mix(vec3(1.),vec3(.80,.84,1.),smoothstep(.05,.5,t.g)); a = mix(a, a*vec3(.62,1.,.55), smoothstep(.40,.1,t.g)); return mix(himmel, mix(h, c, T), t.a); }
vec3 dis(vec3 c, vec3 wp){ vec3 r = wp-uCam; float d = length(r); vec3 v = r/d; float od = max(d-1.5,0.)*.0128*(1.+.9*exp(-max(wp.y,0.)*.35)); od *= mix(1.,.16,uHog); od *= 1.+.7*pow(max(dot(v,uSun),0.),5.); float T = exp(-od); return c*pow(vec3(T),vec3(.86,1.,1.14))+skogsdis(v)*(1.-T); }
float packat(vec4 v){ return dot(v, vec4(1.,1./255.,1./65025.,0.)); }
float ornsk(vec3 p){ vec3 d = uOrn.xyz-p; float t = dot(d,uSun); return 1.-uOrn.w*.8*step(0.,t)*smoothstep(1.5,.5,length(d-uSun*t)); }
float sol(vec3 p, float b){ if (p.y > uGran.y+15.) return ornsk(p); vec3 q = (uSk*vec4(p,1.)).xyz*.5+.5; if (max(abs(q.x-.5),abs(q.y-.5)) > .495) return .55; vec2 s = q.xy*2048.-.5, f = fract(s); ivec2 i = ivec2(floor(s)); float z = q.z-b;
  #define SK(a,c) step(z, packat(texelFetch(tSk, i+ivec2(a,c), 0)))
  vec4 k = vec4(1.-f.x,1.,1.,f.x)/3.; return mix(dot(k,vec4(SK(-1,0),SK(0,0),SK(1,0),SK(2,0))), dot(k,vec4(SK(-1,1),SK(0,1),SK(1,1),SK(2,1))), f.y); }
/* ekorrens egen skugga, som en liten kapsel längs solens stråle */
float djursk(vec3 p){ vec3 d = p-uDj; float t = -dot(d,uSun); vec3 q = d+uSun*t; vec3 f = uDjF-uSun*dot(uDjF,uSun); float L = length(f); f /= max(L,1e-3); q -= f*clamp(dot(q,f),-.13*L,.09*L); float r = length(q), w = .018+max(t,0.)*.05;
  float a = (1.-smoothstep(.052-w,.052+w,r))*smoothstep(-.05,.0,t)*exp(-max(t,0.)*.35); float n = length(p-uDj); return (1.-a*.85)*(1.-.45*(1.-smoothstep(.03,.15,n))); }
vec3 skyig(float up, float oppen){ return mix(vec3(.105,.120,.080), vec3(.20,.29,.34), up)*mix(.62,1.25,oppen); }
/* grenarnas böjning: x ner i meter ytterst, y sidled */
vec2 boj(float id){ return id < 0. ? vec2(0.) : texelFetch(tBoj, ivec2(int(id+.5),0), 0).xy; }
`;
export const SKUGGA = 'gl_FragColor = vec4(fract(gl_FragCoord.z*vec3(1.,255.,65025.)),1.); gl_FragColor.rgb -= gl_FragColor.gbb*vec3(1./255.,1./255.,0.);';
export const mat = (uni: Shared, vertexShader: string, fragmentShader: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: LJUS + vertexShader, fragmentShader: FRAG + LJUS + fragmentShader, ...o });
