// Fotar öppningsbilden utan örn och mäter höjd och avstånd i varje bildpunkt, så att gryning.py kan måla soluppgången.
// Kör med utvecklingsservern igång: node tools/gryning.cjs hog|bred <mapp>, sedan python3 tools/gryning.py <mapp>
const { chromium } = require('playwright'), fs = require('fs'); const [,, k, ut] = process.argv, [w, h] = k === 'hog' ? [760, 1013] : [1600, 720];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('http://localhost:5199/?prov&hela&start&dpr=2'); await p.waitForFunction('document.body.classList.contains("klar")', null, { timeout: 80000 });
  await p.addStyleTag({ content: 'body>:not(#fjall){display:none!important}#fjall{opacity:1!important;transition:none!important}' });
  const d = await p.evaluate(async ([w, h]) => {
    resa.v.entre = 1; resa.spel.draw(1, true); const c = resa.v.camera, L = resa.v.land, V = c.position.constructor, v = new V(), O = c.position, H = new Int16Array(w * h), D = new Uint16Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { v.set((x + .5) / w * 2 - 1, 1 - (y + .5) / h * 2, .5).unproject(c).sub(O).normalize(); let t = 2, i = y * w + x; H[i] = -1; for (let n = 0; n < 260 && t < 45000; n++) { const X = O.x + v.x * t, Y = O.y + v.y * t, Z = O.z + v.z * t; if (Y > 2200) break; const g = Y - L.height(X, Z); if (g < .3 + t * .0004) { H[i] = Y; D[i] = Math.min(65535, t); break; } t += Math.max(.5 + t * .002, g * .55); } }
    const s = new V().copy(resa.v.sun).multiplyScalar(1e5).add(O).project(c), g = a => { const u = new Uint8Array(a.buffer); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(r); };
    return { H: g(H), D: g(D), sol: [(s.x + 1) / 2, (1 - s.y) / 2, s.z] };
  }, [w, h]);
  await p.screenshot({ path: `${ut}/gry-${k}.png` }); fs.writeFileSync(`${ut}/gry-${k}-h.bin`, Buffer.from(d.H, 'base64')); fs.writeFileSync(`${ut}/gry-${k}-d.bin`, Buffer.from(d.D, 'base64')); fs.writeFileSync(`${ut}/gry-${k}.json`, JSON.stringify({ w, h, sol: d.sol })); console.log(k, d.sol); await b.close();
})();
