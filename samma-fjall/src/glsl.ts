/** Gemensam ljus-, dis- och terrängmodell. Alla material delar den, så inget faller ur bilden. */
/** Boets plats. Molnen drar aldrig in över den, så hemmet ligger alltid i kvällssol. */
export const NEST_AT = [2387, 3186] as const;
/** Lyan och snöfältet där räven jagar ligger också alltid i sol. */
export const DEN_AT = [-1688, 1480] as const, SNOW_AT = [-1440, 1387] as const;
export const FRAG = '#define FRAG\n';
export const COMMON = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D tH, tHF, tMark, tMarkF, tSun, tSunF, tMask, tMaskF, tNoise;
uniform vec3 uSun, uCam; uniform float uTime; uniform vec2 uWind;
const float NEAR = 16384., FAR = 81920.;

vec4 bil(sampler2D t, vec2 uv){ return textureLod(t, uv, 0.); }
float hTex(sampler2D t, vec2 uv){
  vec2 p = clamp(uv*1024.-.5, vec2(0.), vec2(1022.999)); ivec2 i = ivec2(p); vec2 f = p-vec2(i);
  return mix(mix(texelFetch(t,i,0).r, texelFetch(t,i+ivec2(1,0),0).r, f.x),
             mix(texelFetch(t,i+ivec2(0,1),0).r, texelFetch(t,i+ivec2(1,1),0).r, f.x), f.y);
}
float height(vec2 p){
  vec2 n = p/NEAR; if (max(abs(n.x),abs(n.y)) < .4935) return hTex(tH, n+.5);
  return hTex(tHF, p/FAR+.5);
}
float nearW(vec2 p){ vec2 n = abs(p/NEAR); return smoothstep(.499,.485,max(n.x,n.y)); }

/* Himmel: varm mot solen, kall i ryggen */
vec3 skyBase(vec3 d){
  float h = max(d.y, 0.);
  vec2 a = normalize(d.xz+1e-5), s = normalize(uSun.xz);
  float az = .5+.5*dot(a, s), sd = max(dot(d, uSun), 0.);
  vec3 hor = mix(vec3(.34,.32,.52), vec3(.66,.44,.44), smoothstep(.05,.8,az));
  hor = mix(hor, vec3(1.35,.70,.27), pow(az, 6.)*.92);
  vec3 mid = mix(vec3(.20,.28,.52), vec3(.50,.45,.52), az*az);
  vec3 zen = vec3(.050,.115,.30);
  vec3 c = mix(hor, mid, 1.-exp(-h*7.5));
  c = mix(c, zen, 1.-exp(-h*h*4.2-h*.55));
  c += vec3(1.,.55,.22)*(pow(sd,10.)*.30+pow(sd,90.)*.55);
  return c;
}
vec3 hazeCol(vec3 d){ return skyBase(normalize(vec3(d.x, .012+max(d.y,0.)*.6, d.z))); }

/* Dis som ligger i dalarna: analytisk integral av exp-avtagande täthet */
vec3 haze(vec3 c, vec3 wp){
  vec3 r = wp-uCam; float d = length(r); vec3 v = r/d;
  const float H = 230.; float k = v.y/H, a = exp(-max(uCam.y-840., -200.)/H);
  float x = k*d; float I = abs(x) < 1e-3 ? d : (1.-exp(-clamp(x,-30.,30.)))/k;
  float od = a*I*.000105 + d*.0000235;
  float sd = max(dot(v,uSun),0.);
  od *= 1.+.6*pow(sd,4.);
  float T = exp(-od);
  vec3 tr = pow(vec3(T), vec3(.82,1.,1.22));       /* blått försvinner först ur motivet */
  return c*tr + hazeCol(v)*(1.-tr);
}
uniform float uSkogig; /* 1 = Sonfjället: tunnare molnskuggor och skog i stället för branter */
float cloudShadow(vec2 p){
  vec2 q = p-uWind*uTime*2.2;
  float n = texture2D(tNoise, q/11000.).g*.78+texture2D(tNoise, q/3100.+.37).g*.22;
  return mix(mix(1., .16, smoothstep(.50,.70,n)*smoothstep(260.,620.,distance(p,vec2(${NEST_AT[0]}.,${NEST_AT[1]}.)))*smoothstep(260.,620.,distance(p,vec2(${(DEN_AT[0] + SNOW_AT[0]) / 2}.,${Math.round((DEN_AT[1] + SNOW_AT[1]) / 2)}.)))), 1., uSkogig*.75);
}
/* satellitens färger, dämpade till jordpigment */
vec3 earth(vec3 a){ a = a*a*(.35+.65*a)/(.47+.58*a); float l = dot(a,vec3(.35,.5,.15)); a = mix(vec3(l), a, .74); return a*vec3(1.02,.90,.98); }
const vec3 SUNC = vec3(3.15,1.74,.84);
vec3 skyAmb(float up){ return mix(vec3(.25,.20,.24), vec3(.27,.34,.60), up)*.66; }

vec3 finish(vec3 c){
  c *= .80;
  c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);        /* filmisk kurva */
  c = pow(clamp(c,0.,1.), vec3(1./2.2));
  float l = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(l), c, 1.06);
#ifdef FRAG
  c += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))-.5)/200.;
#endif
  return c;
}
`;
