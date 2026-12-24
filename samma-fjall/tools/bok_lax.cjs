// Fotograferar laxens sex bilder till naturboken, kortet och kartbilden inne i spelet. Kräver "npx vite --port 5199". node tools/bok_lax.cjs <mapp> [bild ...]
const { chromium } = require('playwright'), ut = process.argv[2], vill = process.argv.slice(3);
const S = {
  x_vila: () => { till(45.4, 1.9, -1.9, 50); kam(2.3, 1.9, .55, -.15, -.1, 50); },
  x_lukt: () => { till(108, -.6, -1.8, 90); kam(1.35, 2.5, .25, .1, 2.6, 56); },
  x_fall: () => { hopp(34); kam(2.75, 3.3, -.35, .35, 1.0, 50); },
  x_rakna: () => { s.host = 0; till(314, 15, 7.2, 1, 'trappa'); for (let i = 0; i < 24; i++) steg(); kam(-1.45, 1.35, .14, .02, 0, 46, .17); },
  x_host: () => { s.host = 1; till(374, .2, 7.3, 30); s.host = 1; kam(1.15, 1.25, .22, -.02, .05, 46); },
  x_agg: () => { s.host = 1; till(377.8, 0, 7.4, 30, 'grav'); s.grop = 1; s.lage = 'agg'; s.lageT = 0; s.agg.visible = true; for (let i = 0; i < 200; i++) steg(); prov.rita(); },
  hane: () => { s.host = 1; till(377.4, 0, 7.3, 420, 'grav'); window.d = prov.hane; kam(1.25, 1.35, .10, .0, .12, 44); },
  krok: () => { s.host = 1; till(377.4, 0, 7.3, 420, "grav"); window.d = prov.hane; kam(1.2, .62, .02, .0, .36, 40); },
  mun: () => { s.host = 0; till(60, -1, -1.4, 40); prov.djur.gap = .8; prov.djur.tick(0, 1, .05); kam(1.2, .62, .02, .0, .36, 40); },
  kort: () => { till(60, -1, -1.4, 40); kam(.72, 1.15, .13, .0, .30, 36); },
  plats: () => { hopp(40); kam(2.45, 4.4, -.1, .5, 1.2, 54); },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([0, 1, 2].map(async rad => { const p = await b.newPage({ viewport: { width: 960, height: 720 } }); p.on('pageerror', e => console.log('FEL', e.message));
    for (const [i, k] of (vill.length ? vill : Object.keys(S)).entries()) if (i % 3 === rad) {
      await p.setViewportSize(k === 'kort' ? { width: 800, height: 800 } : k === 'plats' ? { width: 1080, height: 669 } : { width: 960, height: 720 });
      await p.goto('http://localhost:5199/lax.html?prov'); await p.waitForFunction('window.prov', null, { timeout: 50000 }); await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' });
      await p.evaluate(() => { const { spel: s, djur, cam, shared } = prov; Object.assign(window, { s, d: djur, steg: () => prov.steg(1 / 60) }); prov.borja(); const under = () => { const wy = s.ytaVid(cam.position), u = cam.position.y < wy; shared.uYv.value = wy; shared.uUnd.value = u ? 1 : 0; };
        window.till = (m, o, y, n, lage) => { s.s = m; s.o = o; s.y = y; s.lage = lage || 'simma'; s.lageT = 1; s.klippt = true; for (let i = 0; i < n; i++) steg(); s.blink = 0; steg(); };
        window.hopp = n => { till(256, .5, -1, 2, 'pool'); let ner = false; Object.defineProperty(prov.inp, 'nere', { get: () => ner, configurable: true }); s.pool = 0; for (let i = 0; i < 40; i++) steg(); ner = true; for (let i = 0; i < 58; i++) steg(); ner = false; for (let i = 0; i < n; i++) steg(); s.blink = 0; };
        // kameran: vinkel från nosen, avstånd, höjd över laxen, blickens höjd, hur långt fram den tittar
        window.kam = (v, r, h, bh, fram = 0, fov = 40, mitt = 0) => { const X = window.d.pos.x, Z = window.d.pos.z + mitt; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(X + Math.sin(v) * r, window.d.pos.y + h, Z - Math.cos(v) * r); cam.lookAt(X, window.d.pos.y + bh, Z - fram); cam.updateMatrixWorld(); shared.uCam.value.copy(cam.position); under(); }; });
      await p.evaluate(`(${S[k]})()`); await p.evaluate(() => prov.rita()); await p.waitForTimeout(400); await p.evaluate(() => prov.rita()); await p.screenshot({ path: `${ut}/${k}.png` });
    } })); await b.close();
})();
