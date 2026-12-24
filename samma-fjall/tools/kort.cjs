// Tar porträtten till djurkorten: node tools/kort.cjs <utmapp> [djur]. Byggt på fota.cjs, som tar bilderna till naturboken inne i spelet. Kör: npx vite --port 5199, sedan node tools/fota.cjs <utmapp>
const { chromium } = require('playwright'); const UT = process.argv[2];
const NAR = { l_mat: 1.2, l_ha: .8, l_skugga: 1.7, l_inne: 2.4, l_vinter: 3, l_is: 4.6, r_ut: 1.2, r_lyssna: 5, r_inne: 3, r_is: 1.2, r_rod: 2, r_forr: 5.6, r_skugga: 2, bo: 1.6, agg: 3, ungar: 3, ripa: 2, luft: 3.5, topp: 1.5, hopp: 8 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all((process.argv[3] || 'lammel,rav,orn').split(',').map(async d => {
    const p = await b.newPage({ viewport: { width: 720, height: 720 } }); p.on('pageerror', e => console.log('FEL', d, e.message));
    await p.goto('http://localhost:5199/?prov&dpr=1&' + d); await p.waitForFunction('window.prov&&document.body.classList.contains("klar")', null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body>:not(#fjall){display:none!important}#fjall{opacity:1!important;transition:none!important}' });
    await p.evaluate(({ d, NAR }) => {
      const R = prov.r, f = R.render.bind(R); window.fr = f; const tagna = new Set(); let n = 0; R.render = (s, c) => { if (c.isPerspectiveCamera && (!window.sc || s.children.length > sc.children.length)) window.sc = s; }; prov.input.open = true; document.body.classList.add('igang', 'flyger');
      const steg = { lammel() { const L = prov.L, f = prov.fram, e = prov.camYaw - (f ? Math.atan2(-(f.x - L.pos.x), -(f.z - L.pos.z)) : 0), m = prov.lage.act === 'bo' || prov.lage.act === 'lyssna' ? 0 : 1; prov.sim(.1, Math.sin(e) * m, Math.cos(e) * m, false); },
        rav() { const L = prov.lage, g = L.act === 'fri' ? prov.den.mouth : prov.goal || prov.hem.nest, P = prov.fox.pos, e = prov.camYaw - Math.atan2(-(g.x - P.x), -(g.z - P.z)), m = L.slept || L.act === 'mat' && L.tA < 60 || prov.voice.line === 'r_inne' ? 0 : .6; if (L.act === 'redo' && n % 9 === 8) prov.tap(); prov.sim(.1, Math.sin(e) * m, Math.cos(e) * m, false); },
        orn() { const F = prov.fl, P = prov.peak; prov.sim(.1, 0, 0, false); if (!tagna.has('ripa') || prov.voice.line) return; // boet är klart: vinden, toppen och tacket
          if (!tagna.has('luft')) { F.mode = 'luft'; F.pos.set(P.x - 900, P.y - 40, P.z + 500); F.yaw = Math.atan2(-(P.x - F.pos.x), -(P.z - F.pos.z)); F.speed = 20; prov.sim(1.5, 0, 0, false); prov.voice.stop(); prov.tell('luft'); }
          else if (!tagna.has('topp')) { if (!window.upp) { window.upp = 1; prov.act = 1; F.pos.set(P.x - 160, P.y + 25, P.z + 60); F.yaw = Math.atan2(-(P.x - F.pos.x), -(P.z - F.pos.z)); } }
          else if (!window.hem) { window.hem = 1; prov.act = 5; F.beenHome = false; F.mode = 'luft'; F.pos.set(prov.NEST.x - 120, prov.NEST.y + 30, prov.NEST.z + 60); }
          else if (F.mode === 'mark' && F.idle > 2) { prov.tell('hopp'); } } }[d];
      window.nasta = () => { while (n++ < 6500) { steg(); const k = prov.voice.line; if (k && NAR[k] && !tagna.has(k) && prov.voice.t >= NAR[k]) { tagna.add(k); for (let i = 0; i < 3; i++) prov.draw(1 / 60); R.render = f; prov.draw(1 / 60); R.render = () => {}; return k; } if (n % 60 === 0) return ''; } return null; };
      window.visa = (k, t) => { prov.say(k, t); for (let i = 0; i < 40; i++) prov.draw(1 / 20); R.render = f; prov.voice.t = t; prov.draw(1 / 60); R.render = () => {}; };
    }, { d, NAR });
    const slut = Date.now() + 95e3, MAL = { rav: 'r_is', lammel: 'l_ha', orn: 'bo' }[d]; let k;
    while (Date.now() < slut && (k = await p.evaluate(() => nasta())) !== null && k !== MAL);
    const K = { rav: [[-.75, 1.35, .10, 0]], lammel: [[.50, .30, .03, -.008]], orn: [[-.80, .95, -.06, -.165, 27]] }[d];
    for (const [n, a] of (process.argv[4] ? JSON.parse(process.argv[4]) : K).entries()) { await p.evaluate(({ d, a: [v, r, h, y, fov] }) => { const q = d === 'orn' ? prov.fl : d === 'rav' ? prov.fox : prov.L, H = prov.cam ?? prov.camera, m = d === 'orn' ? null : q.head(q.pos.clone()), T = m || q.pos.clone().add({ x: -Math.sin(q.yaw) * .20, y: .22, z: -Math.cos(q.yaw) * .20 }), A = q.yaw + Math.PI + v; prov.voice.stop?.(); H.position.set(T.x + Math.sin(A) * r, T.y + h, T.z + Math.cos(A) * r); H.fov = fov ?? 24; H.near = .02; H.clearViewOffset?.(); H.updateProjectionMatrix(); H.lookAt(T.x, T.y + (y || 0), T.z); H.updateMatrixWorld(); const u = (d === 'orn' ? prov.eagle : q).uni.uCam.value; u.copy(H.position); prov.r.constructor.prototype.render; window.fr(sc, H); }, { d, a }); await p.waitForTimeout(150); await p.screenshot({ path: `${UT}/kort-${d}${n || ''}.png`, timeout: 40000 }); }
    console.log(d, k);
  })); await b.close();
})();
