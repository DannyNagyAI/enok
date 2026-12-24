import * as THREE from 'three';
import { bild } from './jamn';
import { count } from './start';

const N = 1024;
export const NEAR = 16384, FAR = 81920;
const base = import.meta.env.BASE_URL;

async function heights(name: string): Promise<Float32Array> {
  const r = count(await fetch(base + name));
  if (!r.ok || !r.body) throw new Error(`Kunde inte läsa ${name}`);
  const buf = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const out = new Float32Array(N * N), q = new Int32Array(N * N), M = N * N;
  let t0 = performance.now(); for (let i = 0; i < M; i++) {
    if (!(i & 32767) && performance.now() - t0 > 8) { await bild(); t0 = performance.now(); } // en bit i taget, så att laddningen flyter
    const u = buf[i] | (buf[i + M] << 8), d = (u >>> 1) ^ -(u & 1);
    const x = i % N, y = i >= N;
    q[i] = d + (x ? q[i - 1] : 0) + (y ? q[i - N] : 0) - (x && y ? q[i - N - 1] : 0);
    out[i] = q[i] * 0.1;
  }
  return out;
}

export async function image(name: string): Promise<HTMLImageElement | ImageBitmap> {
  const r = count(await fetch(base + name));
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

/** Bara bruset, för skogen som inte behöver fjället. */
export const brusbild = async (r: THREE.WebGLRenderer) => pack(r, await image('data/brus.webp'), 512, true);

export class Land {
  /** Allt som står ovanpå marken, till exempel klippan med boet. */
  extra: ((x: number, z: number, h: number) => number) | null = null;
  water: Uint8Array | null = null; snow: Uint8Array | null = null;
  constructor(private hn: Float32Array, private hf: Float32Array) {}
  isWater(x: number, z: number) { const i = Math.floor((x / NEAR + .5) * N), j = Math.floor((z / NEAR + .5) * N); return !!this.water && i >= 0 && j >= 0 && i < N && j < N && this.water[j * N + i] > 90; }
  /** Snö, 0 till 1, mjukt mellan kartans rutor. */
  snowAt(x: number, z: number) { if (!this.snow) return 0; const u = (x / NEAR + .5) * N - .5, v = (z / NEAR + .5) * N - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, S = (q: number, w: number) => this.snow![Math.min(N - 1, Math.max(0, w)) * N + Math.min(N - 1, Math.max(0, q))] / 255; return (S(i, j) * (1 - a) + S(i + 1, j) * a) * (1 - b) + (S(i, j + 1) * (1 - a) + S(i + 1, j + 1) * a) * b; }
  /** Höjden på nätet som ritas närmast kameran, så att fötter står på marken på centimetern. */
  ground(x: number, z: number) {
    const c = FAR / 256 / 24, X = (x + FAR / 2) / c, Z = (z + FAR / 2) / c, i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j;
    const H = (a: number, b: number) => this.height((i + a) * c - FAR / 2, (j + b) * c - FAR / 2), b = H(1, 0), d = H(0, 1); let h: number;
    if ((i + j) & 1) { if (u + v < 1) { const a = H(0, 0); h = a + (b - a) * u + (d - a) * v; } else { const e = H(1, 1); h = e + (d - e) * (1 - u) + (b - e) * (1 - v); } }
    else { const a = H(0, 0), e = H(1, 1); h = v > u ? a + (d - a) * v + (e - d) * u : a + (b - a) * u + (e - b) * v; }
    return this.extra ? this.extra(x, z, h) : h;
  }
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

export async function load(r: THREE.WebGLRenderer, sun: THREE.Vector3, snow = false, mapp = 'data/'): Promise<{ land: Land; shared: Shared }> {
  const [hn, hf, mark, markF, sol, solF, mask, maskF, brus] = await Promise.all([
    heights(mapp + 'hojd.bin'), heights(mapp + 'hojd_fjarran.bin'), image(mapp + 'mark.webp'), image(mapp + 'mark_fjarran.webp'), image(mapp + 'sol.webp'),
    image(mapp + 'sol_fjarran.webp'), image(mapp + 'mask.webp'), image(mapp + 'mask_fjarran.webp'), image('data/brus.webp'),
  ]);
  const R = THREE.RedFormat, C = THREE.RGBAFormat;
  const shared: Shared = {
    tH: { value: hTexture(hn) }, tHF: { value: hTexture(hf) },
    tMark: { value: tex(mark, C, 4) }, tMarkF: { value: tex(markF, C, 2) },
    tSun: { value: tex(sol, R, 4) }, tSunF: { value: tex(solF, R, 2) },
    tMask: { value: pack(r, mask, 1024, false) }, tMaskF: { value: pack(r, maskF, 1024, false) },
    tNoise: { value: pack(r, brus, 512, true) },
    uVinter: { value: 0 }, uSkogig: { value: mapp === 'data/' ? 0 : 1 }, uSun: { value: sun }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, /* hård vind på kalfjället, en stilla bris på Sonfjället */ uWind: { value: mapp === 'data/' ? new THREE.Vector2(8, 3) : new THREE.Vector2(2.4, .9) },
  };
  const land = new Land(hn, hf);
  try { // vattnet behövs även på processorn, så att örnen inte landar i sjön
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(mask, 0, N, N, N, 0, 0, N, N);
    const take = () => { const d = g.getImageData(0, 0, N, N).data, w = new Uint8Array(N * N); for (let i = 0; i < w.length; i++) w[i] = d[i * 4]; return w; }; land.water = take();
    if (snow) { g.drawImage(mask, 0, 0, N, N, 0, 0, N, N); land.snow = take(); }
  } catch { /* utan kartan får man landa överallt */ }
  return { land, shared };
}
