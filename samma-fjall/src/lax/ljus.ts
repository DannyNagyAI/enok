import * as THREE from 'three';
import { COMMON, FRAG } from '../glsl';
import type { Shared } from '../data';

/* Ljus natt vid polcirkeln. Solen står lågt i nordost, uppströms, så laxen simmar mot ljuset. Under ytan är det grönt och guld.
   uYv: vattenytans höjd där kameran är. uUnd: 1 när kameran är under ytan. uHost: 0 sommar, 1 höst. */
export const LJUS = COMMON + /* glsl */ `
uniform float uYv, uUnd, uHost, uVit; uniform vec3 uDj, uGr;
const vec3 SOLC = vec3(3.1,1.95,1.05);
vec3 amb(float up){ return mix(vec3(.20,.18,.17), vec3(.27,.33,.52), up)*.80; }
float hx(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec3 h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec3 disf(vec3 v){ float a = pow(max(dot(normalize(v.xz+1e-4),normalize(uSun.xz)),0.),4.); return mix(vec3(.38,.42,.60), vec3(1.10,.74,.46), a*.85); }
vec3 dis(vec3 c, vec3 wp){ vec3 r = wp-uCam; float d = length(r); vec3 v = r/d; float od = d*.00042*(1.+1.2*exp(-max(wp.y-9.,0.)*.03)); float T = exp(-od); return c*pow(vec3(T),vec3(.86,1.,1.18))+disf(v)*(1.-T); }
/* solens väg ner genom vattnet, bruten mot lodrätt */
vec3 solv(){ return normalize(vec3(uSun.x*.72, .74, uSun.z*.72)); }
vec3 vfarg(vec3 v){ float u = v.y*.5+.5; vec3 c = mix(vec3(.010,.040,.036), vec3(.105,.215,.150), smoothstep(.12,.95,u)); float s = max(dot(v,solv()),0.); c += vec3(.62,.46,.17)*(pow(s,3.)*.20+pow(s,14.)*.42); c = mix(c, c*vec3(1.05,.86,.78), uHost*.6); return c; }
vec3 vatten(vec3 c, vec3 wp){ vec3 r = wp-uCam; float d = length(r); vec3 T = exp(-max(d-1.2,0.)*vec3(.115,.074,.108)); return c*T+vfarg(r/max(d,.01))*(1.-T); }
/* solnätet på botten */
float natet(vec2 p, float t){ vec2 q = p*.16; float a = texture2D(tNoise,q+vec2(t*.014,t*.022)).g, b = texture2D(tNoise,q*1.21+vec2(-t*.017,t*.013)+.37).g; float k = 1.-abs(a-b)*4.6; return pow(max(k,0.),2.6)*(.55+.9*texture2D(tNoise,p*.05+t*.006).b); }
/* ljuset under ytan. dj: hur djupt */
vec3 undk(vec3 n, float dj, float k){ vec3 s = solv(); float D = exp(-max(dj,0.)*.155); float nl = max(dot(n,s)*.72+.28,0.); return vec3(1.55,1.22,.66)*D*nl*(.42+1.75*k*smoothstep(0.,.5,dj))+vec3(.115,.20,.165)*(.62+.38*n.y); }
vec3 undl(vec3 p, vec3 n, float dj){ vec3 s = solv(); return undk(n,dj,natet(p.xz+s.xz/s.y*max(dj,0.),uTime)*smoothstep(.15,.8,n.y)); }
/* det som ligger under vattnet, sett uppifrån */
vec3 genom(vec3 c, vec3 wp, float wy){ float dj = max(wy-wp.y,0.); vec3 v = normalize(wp-uCam); float l = dj/max(.28,abs(v.y)); vec3 T = exp(-l*vec3(.30,.26,.42)); return c*T+vec3(.050,.066,.036)*(1.-T); }
/* allt landar här: rätt ljus och dis för luft eller vatten */
vec3 ljusa(vec3 a, vec3 n, vec3 wp, float wy, float sol, float ao){ float dj = wy-wp.y, v = smoothstep(-.06,.10,dj); vec3 L = mix(SOLC*sol*max(dot(n,uSun)*.78+.22,0.)+amb(.5+.5*n.y), undl(wp,n,dj)*mix(.5,1.,ao), v)*mix(ao,1.,v*.5); return a*L; }
vec3 klart(vec3 c, vec3 wp, float wy){ return uUnd > .5 ? vatten(c,wp) : dis(wp.y < wy ? genom(c,wp,wy) : c, wp); }
`;
export const mat = (uni: Shared, vs: string, fs: string, o: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ uniforms: uni, vertexShader: LJUS + vs, fragmentShader: FRAG + LJUS + fs, ...o });
export { damp, mix, slump, ss, turn } from '../utter/ljus';
