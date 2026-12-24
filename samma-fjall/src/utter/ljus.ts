import * as THREE from 'three';
import { COMMON, FRAG } from '../glsl';
import type { Shared } from '../data';

/* Vintermorgon vid Höga kusten. Samma sol och färgkurva som på fjället, men med snö, blå skuggor och ett grönt hav under isen. */
export const LJUS = COMMON + /* glsl */ `
uniform sampler2D tLjus; uniform vec4 uLjR; uniform vec3 uDj, uVak; uniform float uKann;
const vec3 SOLC = vec3(3.0,1.95,1.12);
vec3 amb(float up){ return mix(vec3(.17,.17,.25), vec3(.25,.35,.62), up)*.82; }
float ljusv(vec2 p){ vec2 u = (p-uLjR.xy)*uLjR.zw; return max(abs(u.x-.5),abs(u.y-.5)) > .498 ? 1. : texture2D(tLjus,u).r; }
float ljusl(vec2 p){ vec2 u = (p-uLjR.xy)*uLjR.zw; return max(abs(u.x-.5),abs(u.y-.5)) > .498 ? 1. : textureLod(tLjus,u,1.).r; }
/* morgondis: tunt nära, blått och rosa långt bort */
vec3 disf(vec3 v){ float a = pow(max(dot(normalize(v.xz+1e-4),normalize(uSun.xz)),0.),5.); return mix(vec3(.50,.55,.80), vec3(1.02,.74,.60), a*.8); }
vec3 dis(vec3 c, vec3 wp){ vec3 r = wp-uCam; float d = length(r); vec3 v = r/d; float od = d*.00062*(1.+1.0*exp(-max(wp.y,0.)*.06)); od *= 1.+.5*pow(max(dot(v,uSun),0.),6.); float T = exp(-od); return c*pow(vec3(T),vec3(.86,1.,1.16))+disf(v)*(1.-T); }
float hx(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
/* snö: mjukt ljus som läcker in i skuggan, och korn som glimmar till när man rör sig */
vec3 sno(vec3 n, vec3 wp, float L, float ren){ vec3 v = normalize(wp-uCam); float nl = dot(n,uSun), d = max(nl*.80+.20,0.); d *= .35+.65*smoothstep(-.1,.35,nl); vec3 c = vec3(.90,.91,.95)*(SOLC*L*d*1.05+amb(.5+.5*n.y)+vec3(.05,.10,.22)*(1.-L)*.25);
  float fr = pow(1.-max(dot(n,-v),0.),4.); c += SOLC*L*fr*pow(max(dot(v,uSun),0.),3.)*.55; float a = distance(wp,uCam); if (a < 16.) { vec3 gp = wp*70., g = h3(floor(gp)); float gr = smoothstep(.34,.10,length(fract(gp)-.5)); float s = max(dot(normalize(g-.5),normalize(uSun-v)),0.); c += SOLC*L*ren*gr*step(.86,g.x)*pow(s,24.)*9.*smoothstep(16.,3.,a); } return c; }
/* under isen: allt drar mot grönt, och ljuset kommer från vaken */
vec3 vfarg(vec3 v){ float u = v.y*.5+.5; vec3 c = mix(vec3(.012,.062,.068), vec3(.050,.215,.190), smoothstep(.15,1.,u)); vec3 t = normalize(uVak-uCam); c += vec3(.10,.34,.26)*pow(max(dot(v,t),0.),10.)*.55; return c*mix(1.,.55,uKann); }
vec3 vatten(vec3 c, vec3 wp){ vec3 r = wp-uCam; float d = length(r); vec3 T = exp(-d*vec3(.125,.046,.056)); return c*T+vfarg(r/d)*(1.-T); }
/* ljuset under isen vid en punkt: kägla från vaken plus lite genom isen */
vec3 undl(vec3 p, vec3 n){ vec2 q = p.xz-uVak.xz; float r = length(q)/(3.+max(-p.y,0.)*.42); float k = exp(-r*r*.9); float b = texture2D(tNoise,p.xz*.11+uTime*.012).g*texture2D(tNoise,p.xz*.13-uTime*.010+.4).g; float kau = pow(smoothstep(.12,.42,b),2.)*1.8; return (vec3(.34,.62,.54)*k*(1.1+kau*1.6)+vec3(.105,.235,.215))*(.62+.38*n.y)*mix(1.,.6,uKann); }
`;
export const mat = (uni: Shared, vs: string, fs: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: LJUS + vs, fragmentShader: FRAG + LJUS + fs, ...o });
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const slump = (n: number) => { let s = n * 7919 + 13; return () => (s = s * 16807 % 2147483647) / 2147483647; };
