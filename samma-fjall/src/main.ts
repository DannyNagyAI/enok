import * as THREE from 'three';
import './style.css';
import { bild, varm } from './jamn';
import { Resa } from './resa';
import { ready } from './start';
import { skapa, type Djur } from './varld';

const q = new URLSearchParams(location.search), test = q.has('prov');
const AZ = THREE.MathUtils.degToRad(287), EL = THREE.MathUtils.degToRad(11.5), sun = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));

async function main() {
  // ?rav eller #rav väljer fjällräven, ?orn eller #orn kungsörnen. Annars börjar dagen i gräset, som lämmel.
  const valt = (['rav', 'orn', 'lammel'] as Djur[]).find(d => q.has(d) || location.hash === '#' + d), v = await skapa(sun, test, test ? Number(q.get('dpr') ?? 1) : 0);
  const resa = new Resa(v, test ? valt ?? 'orn' : valt ?? 'lammel'); await resa.oppna(test && !q.has('hela'));
  await varm(v.r, v.scene, v.camera, v.shared); resa.forsta();
  // kartan är första sidan, om man inte har kommit direkt till ett djur
  const klar = () => { if (test ? q.has('karta') : !valt) resa.meny.karta.visa(); document.body.classList.add('klar'); ready(); performance.mark('forsta-bilden'); v.quality.vila(1.2); };
  if (test) { klar(); if (!q.has('spela')) return; }
  let last = 0; v.r.setAnimationLoop(now => { const raw = (now - last) / 1000; last = now; if (document.hidden || resa.meny.paused || resa.meny.tackt) return; if (raw < .5) v.quality.tick(raw); resa.bild(Math.min(raw, .05)); });
  if (!test) { await bild(); await bild(); klar(); } void resa.forbered(resa.meny.djur);
}
main().catch(e => { console.error(e); document.getElementById('fel')!.hidden = false; document.getElementById('start')?.remove(); });
