// De breda bilderna i naturboken: lämmelns öron och örnens blick. Kör: npx vite --port 5199, sedan node tools/bok_sinne.cjs <utmapp>
const { chromium } = require('playwright'); const UT = process.argv[2];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(['lammel', 'orn'].map(async d => {
    const p = await b.newPage({ viewport: { width: 960, height: 400 } }); p.on('pageerror', e => console.log('FEL', d, e.message));
    await p.goto('http://localhost:5199/?prov&dpr=1&' + d); await p.waitForFunction('window.prov&&document.body.classList.contains("klar")', null, { timeout: 40000 });
    await p.addStyleTag({ content: 'body>:not(#fjall){display:none!important}#fjall{opacity:1!important;transition:none!important}' });
    console.log(d, await p.evaluate(d => {
      const R = prov.r, f = R.render.bind(R); R.render = () => {}; prov.input.open = true; document.body.classList.add('igang', 'flyger');
      if (d === 'lammel') { prov.till('rav'); for (let i = 0; i < 200 && prov.act !== 'lyssna'; i++) { const L = prov.L, g = prov.fram, e = prov.camYaw - (g ? Math.atan2(-(g.x - L.pos.x), -(g.z - L.pos.z)) : 0); prov.sim(.1, Math.sin(e), Math.cos(e), false); } prov.sim(1.6, 0, 0, false); }
      else { const F = prov.fl, C = prov.hunt.center; prov.tell('jakt'); prov.voice.stop(); F.mode = 'luft'; F.pos.set(C.x - 330, C.y + 75, C.z - 60); F.yaw = Math.atan2(-(C.x - F.pos.x), -(C.z - F.pos.z)); F.speed = 18; F.pitch = 0; for (let i = 0; i < 90 && prov.syn < .97; i++) prov.sim(.1, 0, 0, false); prov.sim(.5, 0, 0, false); }
      R.render = f; prov.draw(1 / 60); prov.draw(1 / 60); return d === 'orn' ? [prov.syn, prov.voice.line, prov.voice.t] : prov.act;
    }, d)); await p.waitForTimeout(100); await p.screenshot({ path: `${UT}/${d === 'orn' ? 'syn' : 'l_hor'}.png`, timeout: 40000 });
  })); await b.close();
})();
