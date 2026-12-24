// Fotograferar björnens sex bilder till naturboken inne i spelet. Kräver "npx vite --port 5199". node tools/bok_bjorn.cjs <mapp> [bild ...]
const { chromium } = require('playwright'), ut = process.argv[2], vill = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 720 } }); p.on('pageerror', e => console.log('FEL', e.message)); await p.goto('http://localhost:5199/bjorn.html?prov'); await p.waitForFunction('window.prov', null, { timeout: 50000 });
  await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}body::after{display:none!important}' });
  await p.evaluate(() => { const { spel: S, inp: I, djur: d, cam, shared, land } = prov; prov.borja(); I.update = () => {};
    window.kor = (s, m, stopp = 2) => { for (let n = 0; n < s * 60; n++) { let D = 9; if (m) { const dx = m.x - d.pos.x, dz = m.z - d.pos.z, a = Math.atan2(-dx, -dz) - S.camYaw; D = Math.hypot(dx, dz); I.x = -Math.sin(a); I.y = Math.cos(a); } else I.x = I.y = 0; prov.steg(1 / 60); if (m && D < stopp) break; } I.x = I.y = 0; };
    window.till = (o, r, v) => { d.pos.x = o.x + Math.sin(v) * r; d.pos.z = o.z + Math.cos(v) * r; d.yaw = S.camYaw = v; d.v = 0; kor(.5); };
    // kameran: vinkel från björnens nos, avstånd, höjd, blickens höjd, hur långt fram den tittar
    window.kam = (v, r, h, bh, fram = 0, fov = 40, sida = 0) => { const a = d.yaw + Math.PI + v, X = d.pos.x - Math.sin(d.yaw) * fram + Math.cos(d.yaw) * sida, Z = d.pos.z - Math.cos(d.yaw) * fram - Math.sin(d.yaw) * sida; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(X + Math.sin(a) * r, 0, Z + Math.cos(a) * r); cam.position.y = Math.max(d.pos.y + h, S.film ? -1e9 : land.ground(cam.position.x, cam.position.z) + .35); cam.lookAt(X, d.pos.y + bh, Z); cam.updateMatrixWorld(); shared.uCam.value.copy(cam.position); S.avst = r; }; });
  const S = {
    sida: () => { const f = prov.spel.ris.flackar[0]; till(f, 5, 1.9); kor(.8); kam(1.57, 5.2, .9, .55, .1, 36); },
    tass: () => { const f = prov.spel.ris.flackar[0]; till(f, 5, 1.9); kor(.8); kam(.55, 1.7, .55, .12, .42, 34); },
    kort: () => { const f = prov.spel.ris.flackar[0]; till(f, 5, 1.9); kor(.8); kam(.72, 2.25, 1.02, .90, .80, 32); },
    b_hink: () => { const f = prov.spel.ris.flackar[0]; till(f, 1.2, 1.9); kor(1.8); kam(.75, 3.1, .75, .45, .5); },
    b_res: () => { const s = prov.spel, f = s.ris.flackar[0]; till(f, 1, s.camYaw); prov.ris.at(f, 0); s.hinkar = 1; s.tryck(); kor(3.1); kam(3.0, 7.2, 2.9, 1.25, 0, 44); },
    b_myra: () => { const k = prov.spel.stack; till(k, k.R + 1.2, 2.2); kor(2.4); kam(1.0, 3.9, .95, .55, .9); },
    b_annan: () => { const A = prov.spel.annan; till(A, 1.6, Math.atan2(prov.spel.ris.flackar[0].x - A.x, prov.spel.ris.flackar[0].z - A.z) + .25); kor(2); kam(2.5, 3.7, 1.7, 1.35, .7, 44); },
    b_skygg: () => { const f = prov.spel.ris.flackar[3]; till(f, 9, 1); kor(.8, { x: f.x + 60, z: f.z + 20 }); kam(.9, 15, 1.5, .8, 0, 30); },
    b_ide: () => { const s = prov.spel; s.hinkar = 6; s.fyllt = 6; till(s.hem, 6, Math.PI / 2 - s.hem.hal); kor(9, { x: s.hem.x + Math.cos(s.hem.hal) * 2, z: s.hem.z + Math.sin(s.hem.hal) * 2 }, .1); kor(16); },
  };
  for (const k of vill.length ? vill : Object.keys(S)) { await p.evaluate(`(${S[k]})()`); await p.evaluate(() => prov.rita()); await p.waitForTimeout(500); await p.evaluate(() => prov.rita()); await p.screenshot({ path: `${ut}/${k}.png` }); }
  await b.close();
})();
