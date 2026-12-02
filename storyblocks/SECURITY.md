# Säkerhet och dataskydd – Storyblocks

Det här dokumentet beskriver hur Storyblocks skyddar elevdata, vad som är klart och vad som återstår före skarp drift i en skola.

## Vilken data som finns

| Data | Var | Skydd |
|---|---|---|
| Lärarens e-post, namn | `teachers` | Lösenord lagras som scrypt-hash (aldrig i klartext) |
| Elevens smeknamn + figur | `students` | Ingen e-post, inget efternamn, inget personnummer. Bildkoden lagras som scrypt-hash |
| Elevens böcker (text + bildscener) | `books` (jsonb) | Behandlas som personuppgifter – barn skriver om sina liv |
| Gjorda övningar | `progress` | Bara övnings-id och tidpunkt |
| Inloggningar | `sessions` | Endast SHA-256 av sessionstoken lagras |
| Vem gjorde vad | `audit_log` | Händelse och id – aldrig innehåll |

Utan server (demo-läget) lämnar inga uppgifter webbläsaren.

## Inbyggda skydd

**Inloggning**
- Lärare: e-post + lösenord (minst 10 tecken), scrypt (N=2¹⁵).
- Elev: klasskod (6 tecken) + egen figur + bildkod (4 av 9 bilder = 6 561 kombinationer). Låses i 10 minuter efter 5 fel.
- Lärarkonto låses i 15 minuter efter 5 fel lösenord; begränsning per IP också.
- Samma svarstid oavsett om kontot finns (skyddar mot uppräkning av konton).
- Sessioner i `httpOnly`-cookie, `SameSite=Lax`, `Secure` + `__Host-`-prefix i produktion. Lärare 12 h, elev 8 h. Utloggning raderar sessionen på servern.

**Behörighet**
- Varje anrop kontrollerar roll *och* ägarskap i SQL: en lärare når bara sina egna klasser och elever; en elev når bara sina egna böcker och framsteg.
- Alla SQL-frågor är parametriserade (inget sammansatt SQL).
- All indata valideras med zod (format, längder, antal sidor/figurer, färgkoder). Felaktig data avvisas med 400.

**Webbskydd**
- CSRF: alla ändrande anrop kräver headern `x-storyblocks: 1` och samma `Origin`.
- Content-Security-Policy (`script-src 'self'`, `frame-ancestors 'none'`, `connect-src 'self'`), `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy`, HSTS i produktion.
- Body-gräns 256 kB. Inga API-svar cachas (`Cache-Control: no-store`).
- Fel loggas utan förfrågans innehåll.

**Delade klassdatorer**
- En inloggad elevs data ligger i ett eget utrymme i webbläsaren och raderas från datorn vid utloggning. Böckerna finns kvar på servern.

**GDPR-funktioner**
- Läraren kan exportera all data om en elev (JSON) och radera eleven helt (böcker, framsteg och sessioner raderas automatiskt).
- Att radera en klass raderar alla dess elever och deras data.

## Testat

`npm run test:server` kör 24 automatiska säkerhetstester mot en riktig PostgreSQL-databas, bland annat:
- elev A kan inte läsa, skriva över eller radera elev B:s bok,
- lärare B kan inte se, ändra, exportera eller radera lärare A:s klass och elever,
- elev och lärare kommer inte åt varandras endpoints,
- CSRF utan header eller från främmande origin avvisas,
- låsning efter upprepade felaktiga lösenord och bildkoder,
- tokens och lösenord lagras bara som hashar,
- radering av elev tar bort all data och loggar ut eleven,
- revisionsloggen innehåller aldrig elevtext.

## Före skarp drift (checklista)

- [ ] **Hosting inom EU/Sverige** (databas och server). Ingen överföring till tredjeland.
- [ ] **HTTPS** framför servern (t.ex. Caddy/nginx/lastbalanserare), `COOKIE_SECURE=true`, `TRUST_PROXY=true` bara bakom egen proxy.
- [ ] **Starka hemligheter** i `DATABASE_URL` via plattformens secret-hantering – aldrig i git.
- [ ] `ALLOW_TEACHER_SIGNUP=false` och lärarkonton via inbjudan eller skolans inloggning (Skolfederation / Google Workspace / Microsoft Entra).
- [ ] **Krypterade, dagliga backuper** med testad återställning.
- [ ] **Gallring**: radera klasser automatiskt efter läsårets slut (rutin + skript).
- [ ] Rate limiting i delad lagring (Redis) om fler än en serverinstans körs.
- [ ] Övervakning och larm (felkvot, inloggningsförsök) utan elevinnehåll i loggar.
- [ ] **DPIA** (konsekvensbedömning), **personuppgiftsbiträdesavtal** med huvudmannen, integritetspolicy på lättläst svenska.
- [ ] Extern **penetrationstest** och beroendeskanning i CI (`npm audit`).
- [ ] Tillgänglighetsgranskning (WCAG 2.1 AA) och tillgänglighetsredogörelse.

## Rapportera säkerhetsproblem

Kontakta projektets ansvariga direkt – skapa inte ett publikt ärende för säkerhetsbrister.
