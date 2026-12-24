import * as THREE from 'three';
import type { Shared } from './data';

/* Tungt arbete i små skivor, så att laddningsbilden rör sig hela tiden. En byggare är en generator som säger yield där det går att pausa. */
export type Steg<T = void> = Generator<void, T, void>;
/** Väntar på nästa bild. I en dold flik ritas inget, därför finns en klocka bredvid. */
export const bild = () => new Promise<void>(k => { let f = false; const g = () => { if (!f) { f = true; k(); } }; requestAnimationFrame(g); setTimeout(g, 80); });
/** Väntar tills grafikkortet verkligen har ritat klart, högst en stund. Annars köas bilder på en långsam telefon och allt stannar sen. */
export async function ritat(r: THREE.WebGLRenderer) {
  const g = r.getContext() as WebGL2RenderingContext, f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const t = performance.now();
  do await bild(); while (f && g.getSyncParameter(f, g.SYNC_STATUS) !== g.SIGNALED && performance.now() - t < 2500); g.deleteSync(f);
}
/** Bygger allt på en gång. */
export function direkt<T>(g: Steg<T>): T { for (;;) { const s = g.next(); if (s.done) return s.value; } }
/** Bygger lite varje bild, och ännu mindre när man redan spelar, så att flykten inte rycker. Det som är märkt sen väntar medan något annat är bråttom. */
let brattom = 0;
/** Något rör sig på skärmen. Bakom kartan står fjället stilla, och där går det att arbeta fort. */
const flyger = () => { const k = document.body.classList; return k.contains('klar') && !k.contains('karta') || k.contains('igang'); };
export async function jamn<T>(g: Steg<T>, ms = 22, sen = false): Promise<T> {
  await bild(); if (!sen) brattom++; let t = performance.now(); for (;;) { while (sen && brattom) await bild(); const s = g.next(); if (s.done) { if (!sen) brattom--; return s.value; } if (performance.now() - t > (flyger() ? Math.min(ms, 5) : ms)) { await bild(); t = performance.now(); } }
}
const syns = (o: THREE.Object3D | null): boolean => !o || o.visible && syns(o.parent);
const former = (scene: THREE.Scene, synliga: boolean) => { const l: THREE.Object3D[] = []; scene.traverse(o => { if ((o as THREE.Mesh).geometry && syns(o) === synliga) l.push(o); }); return l; };
/** Skickar kartorna och färgprogrammen till grafikkortet innan fjället visas. Programmen byggs sida vid sida, utan att bilden stannar. */
export async function varm(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, shared: Shared) {
  let t = performance.now(); for (const u of Object.values(shared)) if (u.value instanceof THREE.Texture) { r.initTexture(u.value); if (performance.now() - t > 12) { await bild(); t = performance.now(); } }
  await Promise.all(former(scene, true).map(o => r.compileAsync(o, camera, scene)));
}
/** Det som är dolt i början, till exempel räven i gräset, ritas en gång på en osynlig yta medan menyn syns. Då hackar det inte när det dyker upp. */
export async function varmResten(r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, rot: THREE.Object3D = scene, upptagen = () => false) {
  const yta = new THREE.WebGLRenderTarget(2, 2);
  const dolda: THREE.Object3D[] = []; rot.traverse(o => { if ((o as THREE.Mesh).geometry && !syns(o)) dolda.push(o); });
  for (const m of dolda) { while (upptagen()) await bild();
    await bild(); await r.compileAsync(m, camera, scene); await bild(); if (syns(m)) continue; const spar: [THREE.Object3D, boolean][] = []; scene.traverse(o => { spar.push([o, o.visible]); if ((o as THREE.Mesh).geometry) o.visible = false; });
    for (let o: THREE.Object3D | null = m; o; o = o.parent) o.visible = true; const c = m.frustumCulled; m.frustumCulled = false;
    r.setRenderTarget(yta); r.render(scene, camera); r.setRenderTarget(null); m.frustumCulled = c; for (const [o, v] of spar) o.visible = v;
  }
  yta.dispose();
}
