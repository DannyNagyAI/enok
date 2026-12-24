import * as THREE from 'three';
import './style.css';
import './glas.css';
import './bok.css';
import { bild, varm, ritat } from './jamn';
import { Resa } from './resa';
import { dag, ready } from './start';
import { skapa, type Djur } from './varld';

const q = new URLSearchParams(location.search), test = q.has('prov');
const AZ = THREE.MathUtils.degToRad(287), EL = THREE.MathUtils.degToRad(11.5), sun = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));

async function main() {
  // ?rav eller #rav väljer fjällräven, ?orn eller #orn kungsörnen. Annars börjar dagen i gräset, som lämmel.
  const valt = (['rav', 'orn', 'lammel'] as Djur[]).find(d => q.has(d) || location.hash === '#' + d), v = await skapa(sun, test, test ? Number(q.get('dpr') ?? 1) : 0);
  const hero = test ? q.has('start') : !valt && !/^#(ekorre|bjorn|utter|lax)(-bok|-ute)?$/.test(location.hash); document.body.classList.toggle('hero', hero);
  const resa = new Resa(v, test ? valt ?? 'orn' : valt ?? 'lammel'); await resa.oppna(test && !q.has('hela')); if (test) Object.assign(window, { resa });
  await varm(v.r, v.scene, v.camera, v.shared); await resa.forsta(hero);
  // de första bilderna ritas dolda bakom startbilden: grafikkortet hinner i kapp och kvaliteten ställer in sig innan örnen syns
  if (!test) { const t0 = performance.now(); let t = t0, bra = 0; for (let i = 0; i < 90 && bra < 10 && t - t0 < 1500; i++) { resa.omrita(); await ritat(v.r); const n = performance.now(); v.quality.tick((n - t) / 1000); bra = i > 14 && n - t < 24 ? bra + 1 : 0; t = n; } }
  // först örnen och namnet, sedan kartan. Kommer man från en annan plats öppnas kartan direkt, och en djurlänk går rakt till menyn
  const bygg = () => { void resa.forbered(resa.meny.djur); };
  /* örnen ropar när den kommer, om man har rört skärmen. Annars ropar den när man trycker på Upptäck */ let ropat = false; const rop = (om = 0) => { if (ropat || test) return; ropat = true; v.sound.start(); setTimeout(() => v.sound.ornrop(), 150 + om); };
  const klar = () => { if (hero && navigator.userActivation?.hasBeenActive) rop(700); const karta = resa.meny.karta; if (test ? q.has('karta') : !hero && !valt) { karta.visa(); const [, sida, vad] = (/^#(bjorn|ekorre|utter|lax)-(bok|ute)$/.exec(location.hash) ?? []) as [string?, ('bjorn' | 'ekorre' | 'utter' | 'lax')?, string?]; if (sida) { history.replaceState(null, '', `#${sida}`); resa.meny.bok.visa(sida, vad === 'ute'); } } document.body.classList.add('klar'); ready(() => { rop(); karta.visa(); if (!test) setTimeout(bygg, 1700); }); if (hero) setTimeout(() => karta.bygg(), test ? 0 : 1500); performance.mark('forsta-bilden'); v.quality.vila(1.2); };
  if (test) { klar(); if (!q.has('spela')) return; }
  if (!test) await dag();
  let last = 0; v.r.setAnimationLoop(now => { const raw = (now - last) / 1000; last = now; if (document.hidden || resa.meny.paused || resa.meny.tackt) return; if (raw < .5) v.quality.tick(raw); resa.bild(Math.min(raw, .05)); });
  if (!test) { await bild(); await bild(); klar(); } /* medan örnen flyger på startsidan byggs inget annat. Nästa värld byggs bakom kartan */ if (!hero) setTimeout(bygg, 1700);
}
main().catch(e => { console.error(e); document.getElementById('fel')!.hidden = false; document.getElementById('start')?.remove(); });
