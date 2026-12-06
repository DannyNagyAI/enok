// After `vite build` for the web (Vercel): put the landing page's text into the HTML,
// add share tags (Open Graph / Twitter), structured data, robots.txt and sitemap.xml.
// The site address comes from SITE_URL, or the production domain Vercel gives the build.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const host = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://enok-snowy.vercel.app')
const site = host.replace(/\/$/, '')
const title = 'Ordbygget – skrivapp för F–3, byggd för NPF'
const desc = 'Gratis svensk skrivapp för F–3 där barn bygger meningar med magnetiska ordblock. Byggd från grunden för elever med NPF och skrivsvårigheter. Öppen källkod.'
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const tags = (path, t, d) => `
    <link rel="canonical" href="${site}${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Ordbygget" />
    <meta property="og:locale" content="sv_SE" />
    <meta property="og:url" content="${site}${path}" />
    <meta property="og:title" content="${esc(t)}" />
    <meta property="og:description" content="${esc(d)}" />
    <meta property="og:image" content="${site}/thumb.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="En drake flyger över ett slott i rymden – meningen byggd med färgade ordblock." />
    <meta name="twitter:card" content="summary_large_image" />`

const ld = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Ordbygget',
  url: site + '/',
  description: desc,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Webbläsare (Chromebook, iPad, dator)',
  inLanguage: 'sv',
  isAccessibleForFree: true,
  license: 'https://www.gnu.org/licenses/agpl-3.0.html',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'SEK' },
  audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: 'Förskoleklass till årskurs 3' },
  author: { '@type': 'Person', name: 'Daniel (Danne) Nagy', url: 'https://dannenagy.com' },
}

// landing page (/)
const { render } = await import('../dist-ssr/prerender.js')
let html = readFileSync('dist/index.html', 'utf8')
html = html
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(desc)}" />`)
  .replace('</head>', `${tags('/', title, desc)}\n    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n  </head>`)
  .replace('<div id="root"></div>', `<div id="root">${render()}</div>`)
writeFileSync('dist/index.html', html)

// the app (/app)
const appDesc = 'Ordbygget – bygg meningar med ordblock, gör egna sagoböcker och se orden styra bilden i Ordmagi. Gratis, utan konto.'
let app = readFileSync('dist/app.html', 'utf8')
app = app.replace('</title>', `</title>\n    <meta name="description" content="${esc(appDesc)}" />${tags('/app', 'Ordbygget – Lek med ord. Bygg världar.', appDesc)}`)
writeFileSync('dist/app.html', app)

writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
const urls = ['/', '/app', '/integritet']
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${site}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
)
rmSync('dist-ssr', { recursive: true, force: true })
console.log(`SEO: förrenderad landningssida, delningstaggar, robots.txt och sitemap för ${site}`)
