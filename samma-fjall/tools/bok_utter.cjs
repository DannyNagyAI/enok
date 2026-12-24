// Fotograferar utterns sex bilder till naturboken, kortet och kartbilden inne i spelet. Kräver "npx vite --port 5199". node tools/bok_utter.cjs <mapp> [bild ...]
const { chromium } = require('playwright'), ut = process.argv[2], vill = process.argv.slice(3);
const S = {
  u_kana: () => { kana(118); kam(.62, 1.9, .42, .16, .25); },
  u_vatten: () => { const q = pl('vatten'); kana(112); stanna(); ga(q.x, q.z + .2, .5); vanta(2.6); kam(2.45, 2.3, .85, .12, .5, 46); },
  u_sten: () => { const q = pl('sten'); kana(236); stanna(); ga(q.x - 1.3, q.z + 1.6, .4); ga(q.x - .8, q.z + .6, .3); vanta(2.6); kam(-2.2, 2.9, .75, .55, .35, 40); },
  u_lya: () => { const q = pl('lya'); kana(318); stanna(); ga(q.x + 2, q.z, .8); ga(q.x, q.z, .1); vanta(3.2); },
  u_dyk: () => { tillvak(); for (let i = 0; i < 1500 && !(s.lage === 'dyk' && s.lageT > 6.2); i++) { simma(); steg(); } s.lageT > 0 && kam(.8, 1.5, .10, -.03, .15, 44); },
  u_morr: () => { tillvak(); for (let i = 0; i < 6000 && !(s.lage === 'dyk' && s.lageT > 5 && prov.under.nara(d.pos)?.distanceTo(d.pos) < 1.0); i++) { simma(); steg(); } const f = prov.under.nara(d.pos); kam(.95, 1.5, .28, -.04, .45, 46); },
  simsida: () => { tillvak(); for (let i = 0; i < 1500 && !(s.lage === 'dyk' && s.lageT > 6.2); i++) { simma(); steg(); } kam(1.57, 1.9, .35, -.02, -.12, 40); },
  kort: () => { kana(112); stanna(); vanta(2.2); d.look = null; kam(.42, 1.35, .36, .20, .12, 27); },
  plats: () => { kana(196); kam(2.95, 3.0, 1.15, .75, .9, 58); },
};
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([0, 1].map(async rad => { const p = await b.newPage({ viewport: { width: 960, height: 720 } }); p.on('pageerror', e => console.log('FEL', e.message));
    for (const [i, k] of (vill.length ? vill : Object.keys(S)).entries()) if (i % 2 === rad) {
      await p.setViewportSize(k === 'kort' ? { width: 800, height: 800 } : k === 'plats' ? { width: 1080, height: 669 } : { width: 960, height: 720 });
      await p.goto('http://localhost:5199/utter.html?prov'); await p.waitForFunction('window.prov', null, { timeout: 50000 }); await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}body::after{display:none!important}' });
      await p.evaluate(() => { const { spel: s, inp: I, djur: d, cam, shared, mark } = prov; let m = [0, 0]; Object.assign(window, { s, d, pl: k => prov.PLATSER.find(q => q.k === k), steg: () => prov.steg(1 / 60) }); Object.defineProperty(I, 'haller', { get: () => Math.abs(m[0]) + Math.abs(m[1]) > .05 }); I.update = () => { I.x += (m[0] - I.x) * .11; I.y += (m[1] - I.y) * .11; }; prov.borja();
        window.kana = x => { m = [0, 0]; for (let i = 0; i < 60 * 60 && s.sMeter < x; i++) { if (i === 90) s.tryck(); steg(); } };
        window.stanna = () => { m = [0, -1]; for (let i = 0; i < 360 && !s.gar; i++) steg(); for (let i = 0; i < 20; i++) steg(); vanta(.3); };
        window.vanta = t => { m = [0, 0]; for (let i = 0; i < t * 60; i++) steg(); };
        window.ga = (x, z, nog) => { for (let i = 0; i < 2400; i++) { const dx = x - d.pos.x, dz = z - d.pos.z; if (Math.hypot(dx, dz) < nog || s.lage !== 'land') break; const a = Math.atan2(-dx, -dz) - s.kyaw; m = [-Math.sin(a), Math.cos(a)]; steg(); } m = [0, 0]; };
        window.tillvak = () => { for (let i = 0; i < 60 * 100 && s.lage === 'land'; i++) { if (i === 90) s.tryck(); steg(); } };
        window.simma = () => { const f = prov.under.nara(d.pos); m = [0, 0]; if (s.lage !== 'dyk' || s.lageT < 4 || !f) return; const a = Math.atan2(-(f.x - d.pos.x), -(f.z - d.pos.z)), q = Math.atan2(Math.sin(a - d.yaw), Math.cos(a - d.yaw)); m = [Math.max(-1, Math.min(1, -q * 1.2)) || .06, Math.max(-1, Math.min(1, Math.atan2(f.y - d.pos.y, Math.hypot(f.x - d.pos.x, f.z - d.pos.z)) * 1.1))]; };
        // kameran: vinkel från utterns nos, avstånd, höjd, blickens höjd, hur långt fram den tittar
        window.kam = (v, r, h, bh, fram = 0, fov = 40) => { const a = d.yaw + Math.PI + v, X = d.pos.x - Math.sin(d.yaw) * fram, Z = d.pos.z - Math.cos(d.yaw) * fram, dyk = s.lage === 'dyk'; cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(X + Math.sin(a) * r, 0, Z + Math.cos(a) * r); cam.position.y = dyk ? d.pos.y + h : Math.max(d.pos.y + h, mark.ground(cam.position.x, cam.position.z) + .25); cam.lookAt(X, d.pos.y + bh, Z); cam.updateMatrixWorld(); shared.uCam.value.copy(cam.position); }; });
      await p.evaluate(`(${S[k]})()`); await p.evaluate(() => prov.rita()); await p.waitForTimeout(400); await p.evaluate(() => prov.rita()); await p.screenshot({ path: `${ut}/${k}.png` });
    } })); await b.close();
})();
