// Fotograferar ekorrens sex bilder till naturboken inne i spelet. Kräver "npx vite --port 5199". node tools/bok_ekorre.cjs <mapp> [bild ...]
const { chromium } = require('playwright'), ut = process.argv[2], vill = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const S = {
    e_latt: () => { const G = P.skog.grenar.filter(g => g.h > 2.5 && g.h < 6).sort((a, b) => b.L - a.L)[0]; gren(G, .93, 1); kor(1.2); kam(.95, .85, .16, .06); },
    e_nott: () => { mark(-1.6, 1.4, .9); kor(2.5); kam(.8, .62, .13, .085); },
    e_svans: () => { const G = P.skog.grenar.filter(g => g.h > 2.5 && g.h < 6).sort((a, b) => b.L - a.L)[1]; gren(G, .3, 1); kor(.42, 0, 1); kam(1.35, .9, .12, .07); },
    e_klart: () => { for (const s of P.bo.saker.slice(0, 5)) { s.lage = 2; s.mesh.visible = false; } P.bo.saker[5].lage = 1; P.bo.bar = P.bo.saker[5]; gren(P.bo.gren, 0, -1, .7); for (let i = 0; i < 90 && P.spel.lage !== 'bo'; i++) kor(.1, 0, 1); kor(3.4); },
    e_topp: async () => { await P.topp.ladda(P.r, P.scene, P.cam); for (const s of P.bo.saker) { s.lage = 2; s.mesh.visible = false; } gren(P.bo.gren, 0, -1, .7); for (let i = 0; i < 40 && P.spel.lage !== 'topp'; i++) kor(1, 0, 1); kor(4); },
    m_tunn: async () => { const J = P.jakt; await J.ladda(P.r, P.scene, P.cam); for (const s of P.bo.saker) { s.lage = 2; s.mesh.visible = false; } P.bo.toppad = true; P.spel.antal.landat = 9; J.om = 1; for (let i = 0; i < 90 && J.fas !== 'syns'; i++) kor(.1); kor(1.1); },
  };
  await Promise.all((vill.length ? vill : Object.keys(S)).map(async k => {
    const p = await b.newPage({ viewport: { width: 960, height: 720 } }); p.on('pageerror', e => console.log('FEL', k, e.message)); await p.goto('http://localhost:5199/ekorre.html?prov&dpr=1'); await p.waitForFunction('window.prov', null, { timeout: 50000 }); await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' });
    await p.evaluate(() => { const P = window.P = prov, S = P.spel, T = P.THREE; P.jakt.om = -1; document.body.classList.add('igang');
      window.kor = (s, x = 0, y = 0) => { P.inp.tx = x; P.inp.ty = y; if (x || y) P.inp.keys.add('q'); else P.inp.keys.clear(); for (let t = 0; t < s; t += 1 / 60) P.steg(1 / 60); };
      window.gren = (g, u, dir, s) => { S.lage = 'gren'; S.g = g; S.t = P.skog.trad[g.tr]; S.s = s ?? g.L * u; S.dir = dir; S.stall(); S.off.set(0, 0, 0); };
      window.mark = (x, z, yaw) => { S.lage = 'mark'; S.g = null; S.pos.set(x, P.skog.hojd(x, z), z); S.off.set(0, 0, 0); S.upp.set(0, 1, 0); S.fram.set(-Math.sin(yaw), 0, -Math.cos(yaw)); S.yaw = yaw; };
      window.kam = (o, d, h, bh) => { const e = P.djur.pos, c = P.cam, a = Math.atan2(-S.fram.x, -S.fram.z) + Math.PI + o; c.fov = 40; c.updateProjectionMatrix(); c.position.set(e.x + Math.sin(a) * d, e.y + h, e.z + Math.cos(a) * d); c.up.set(0, 1, 0); c.lookAt(e.x, e.y + bh, e.z); c.updateMatrixWorld(); P.shared.uCam.value.copy(c.position); S.avst = d; }; });
    await p.evaluate(`(${S[k]})()`); await p.evaluate(() => { P.rita(); }); await p.waitForTimeout(400); await p.evaluate(() => P.rita()); await p.screenshot({ path: `${ut}/${k}.png` }); await p.close();
  }));
  await b.close();
})();
