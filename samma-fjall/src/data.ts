import * as THREE from 'three';

const N = 1024;
export const NEAR = 16384, FAR = 81920;
const base = import.meta.env.BASE_URL + 'data/';

async function heights(name: string): Promise<Float32Array> {
  const r = await fetch(base + name);
  if (!r.ok || !r.body) throw new Error(`Kunde inte läsa ${name}`);
  const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const out = new Float32Array(N * N), q = new Int32Array(N * N), M = N * N;
  for (let i = 0; i < M; i++) {
    const u = buf[i] | (buf[i + M] << 8), d = (u >>> 1) ^ -(u & 1);
    const x = i % N, y = i >= N;
    q[i] = d + (x ? q[i - 1] : 0) + (y ? q[i - N] : 0) - (x && y ? q[i - N - 1] : 0);
    out[i] = q[i] * 0.1;
  }
  return out;
}

async function image(name: string): Promise<HTMLImageElement | ImageBitmap> {
  const r = await fetch(base + name);
  if (!r.ok) throw new Error(`Kunde inte läsa ${name}`);
  const b = await r.blob();
  try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  catch { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; }
}

function hTexture(a: Float32Array) {
  const t = new THREE.DataTexture(a, N, N, THREE.RedFormat, THREE.FloatType);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
function tex(img: HTMLImageElement | ImageBitmap, format: THREE.PixelFormat, aniso: number) {
  const t = new THREE.Texture(img as HTMLImageElement);
  t.flipY = false; t.format = format; t.generateMipmaps = true; t.anisotropy = aniso;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

/** Tre staplade gråbilder blir en RGBA-textur på grafikkortet. */
function pack(r: THREE.WebGLRenderer, img: HTMLImageElement | ImageBitmap, size: number, repeat: boolean) {
  const src = tex(img, THREE.RedFormat, 1); src.generateMipmaps = false; src.minFilter = src.magFilter = THREE.NearestFilter;
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  rt.texture.wrapS = rt.texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  rt.texture.anisotropy = repeat ? 6 : 2;
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: src } }, depthTest: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int n=${size};
      gl_FragColor=vec4(texelFetch(t,p,0).r, texelFetch(t,p+ivec2(0,n),0).r, texelFetch(t,p+ivec2(0,2*n),0).r, 1.); }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false;
  const s = new THREE.Scene(); s.add(q);
  r.setRenderTarget(rt); r.render(s, new THREE.Camera()); r.setRenderTarget(null);
  src.dispose(); m.dispose(); q.geometry.dispose();
  return rt.texture;
}

export class Land {
  constructor(private hn: Float32Array, private hf: Float32Array) {}
  private bil(a: Float32Array, u: number, v: number) {
    const x = Math.min(Math.max(u * N - .5, 0), N - 1.001), y = Math.min(Math.max(v * N - .5, 0), N - 1.001);
    const i = x | 0, j = y | 0, fx = x - i, fy = y - j, k = j * N + i;
    return (a[k] * (1 - fx) + a[k + 1] * fx) * (1 - fy) + (a[k + N] * (1 - fx) + a[k + N + 1] * fx) * fy;
  }
  height(x: number, z: number) {
    const u = x / NEAR, v = z / NEAR;
    return Math.max(Math.abs(u), Math.abs(v)) < .4935 ? this.bil(this.hn, u + .5, v + .5) : this.bil(this.hf, x / FAR + .5, z / FAR + .5);
  }
  /** Lägsta/högsta höjd per ruta om 4x4 fjärrtexlar (320 m), sedan pyramid uppåt. */
  bounds(): { n: number; lo: Float32Array; hi: Float32Array }[] {
    let n = N / 4; let lo = new Float32Array(n * n), hi = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      let a = 1e9, b = -1e9;
      for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) {
        const h = this.hf[Math.min(N - 1, Math.max(0, j * 4 + y)) * N + Math.min(N - 1, Math.max(0, i * 4 + x))];
        if (h < a) a = h; if (h > b) b = h;
      }
      lo[j * n + i] = a - 25; hi[j * n + i] = b + 45;
    }
    const out = [{ n, lo, hi }];
    while (n > 1) {
      const m = n / 2, l2 = new Float32Array(m * m), h2 = new Float32Array(m * m);
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        const k = j * 2 * n + i * 2;
        l2[j * m + i] = Math.min(lo[k], lo[k + 1], lo[k + n], lo[k + n + 1]);
        h2[j * m + i] = Math.max(hi[k], hi[k + 1], hi[k + n], hi[k + n + 1]);
      }
      n = m; lo = l2; hi = h2; out.push({ n, lo, hi });
    }
    return out;
  }
}

export type Shared = Record<string, THREE.IUniform>;

export async function load(r: THREE.WebGLRenderer, sun: THREE.Vector3): Promise<{ land: Land; shared: Shared }> {
  const [hn, hf, mark, markF, sol, solF, mask, maskF, brus] = await Promise.all([
    heights('hojd.bin'), heights('hojd_fjarran.bin'), image('mark.webp'), image('mark_fjarran.webp'), image('sol.webp'),
    image('sol_fjarran.webp'), image('mask.webp'), image('mask_fjarran.webp'), image('brus.webp'),
  ]);
  const R = THREE.RedFormat, C = THREE.RGBAFormat;
  const shared: Shared = {
    tH: { value: hTexture(hn) }, tHF: { value: hTexture(hf) },
    tMark: { value: tex(mark, C, 4) }, tMarkF: { value: tex(markF, C, 2) },
    tSun: { value: tex(sol, R, 4) }, tSunF: { value: tex(solF, R, 2) },
    tMask: { value: pack(r, mask, 1024, false) }, tMaskF: { value: pack(r, maskF, 1024, false) },
    tNoise: { value: pack(r, brus, 512, true) },
    uSun: { value: sun }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2(8, 3) },
  };
  return { land: new Land(hn, hf), shared };
}
