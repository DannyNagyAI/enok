import * as THREE from 'three';
import { COMMON, FRAG } from './glsl';
import type { Shared } from './data';

export function makeSky(shared: Shared) {
  const m = new THREE.ShaderMaterial({
    uniforms: shared, depthWrite: false, side: THREE.BackSide,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position = p.xyww; }`,
    fragmentShader: FRAG + COMMON + /* glsl */ `
      varying vec3 vD;
      float dens(vec2 q){ return texture2D(tNoise,q).g*.74+texture2D(tNoise,q*3.1+.2).g*.20+texture2D(tNoise,q*8.3+.6).g*.06; }
      void main(){
        vec3 d = normalize(vD); vec3 c = skyBase(d); float sd = max(dot(d,uSun),0.);
        c += vec3(7.,4.2,1.9)*smoothstep(.99955,.99978,sd)+vec3(1.6,.9,.4)*pow(sd,900.);
        if (d.y > .004) {
          vec2 sN = normalize(uSun.xz); float open = smoothstep(.86,.985,sd);
          /* stackmoln: samma vind som skuggorna på marken */
          float t = (3300.-uCam.y)/(d.y+.035); vec2 q = (uCam.xz+d.xz*t-uWind*uTime*2.2)/21000.;
          float n = dens(q), nl = dens(q+sN*.030);
          float a = smoothstep(.57+open*.16,.80+open*.1,n)*smoothstep(.004,.06,d.y);
          float edge = clamp((n-nl)*3.4+.46,0.,1.);
          vec3 lit = mix(vec3(1.02,.55,.36), vec3(1.55,1.02,.62), edge)*(1.+pow(sd,6.)*1.3);
          vec3 shade = mix(vec3(.24,.25,.41), vec3(.44,.31,.37), .5+.5*dot(normalize(d.xz),sN));
          vec3 cc = mix(shade, lit, edge*mix(1.,.35,smoothstep(.62,.86,n)));
          cc += vec3(1.6,.8,.3)*pow(sd,14.)*(1.-smoothstep(.0,.6,a));
          cc = mix(cc, skyBase(d), exp(-d.y*9.)*.75);
          /* tunna slöjor högt upp */
          vec2 q2 = d.xz/(d.y+.16); q2 = vec2(dot(q2,normalize(vec2(.9,.4)))*.10, dot(q2,normalize(vec2(-.4,.9)))*.42)+uTime*.0006;
          float ci = smoothstep(.52,.95,texture2D(tNoise,q2).g*.75+texture2D(tNoise,q2*3.3).b*.25)*smoothstep(.02,.25,d.y);
          c = mix(c, mix(vec3(.62,.46,.54), vec3(1.35,.80,.48), .5+.5*dot(normalize(d.xz),sN)), ci*.30*smoothstep(.95,.35,d.y));
          c = mix(c, cc, a*.94);
        }
        gl_FragColor = vec4(finish(c),1.);
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); s.frustumCulled = false; s.renderOrder = 5; return s;
}
