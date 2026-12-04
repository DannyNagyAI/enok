# Storyblocks – Play with words. Build worlds.

**Det enda skrivverktyget där barnet ser vad orden gör.** Gratis och öppen källkod, för barn 6–10 år (F–3), byggt för elever med NPF och skrivsvårigheter – och för hela klassen.

![Ordmagi: barnet byter ord och bilden följer meningen – på svenska, norska och engelska](docs/ordmagi.gif)

*Ordmagi: "Katten sover." blir "Den stora draken flyger över slottet i rymden." – ett ord i taget, och bilden gör exakt det meningen säger. Byt språk och bilden står kvar: det är grammatiken som styr.*

### Problemet
Många barn har orden i huvudet men tappar dem på vägen till papperet. Att stava, hålla ordningen, minnas stor bokstav och punkt – samtidigt – blir för mycket, särskilt med NPF. De flesta skrivverktyg förutsätter att barnet redan kan skriva fritt, eller bygger på tidspress och tävling.

### Vad Storyblocks gör annorlunda
- **Skrivandet i bitar som går att greppa.** Ord blir block att flytta. Fyra stödnivåer – från färdiga block till att skriva helt själv – byts mitt i övningen.
- **Grammatik man ser.** I Ordmagi blir verb rörelse, adjektiv utseende och småord plats. Ingen behöver förklara vad ett adjektiv är.
- **NPF som designprincip, inte etikett.** En sak i taget, allt läses upp, ingen tid, inga poäng, fel är aldrig rött. Hela klassen använder samma app.
- **Ingen AI som hittar på.** Varje facit är granskningsbar data. Motorn är deterministisk och språkoberoende (svenska, norska, engelska).
- **Mätbart.** Lärloggen visar ord per mening, stödnivå och andel utan ledtråd vecka för vecka – och kan exporteras anonymt.

### I siffror
129 webbläsartester på dator, mobil och iPad · axe-granskning (WCAG 2.1 AA) · 32 säkerhetstester för API:t · 400 slumpade Bildgåtor kontrolleras vid varje push · fungerar offline · 0 tredjepartsspårare.

Varför det blev så här: **[docs/BESLUT.md](docs/BESLUT.md)** – beslutsloggen.

## Kom igång

Appen fungerar i två lägen:

- **Utan server (demo/offline):** allt sparas i webbläsaren, ingen inloggning.
- **Med server:** lärarkonton, klasser, elevinloggning med bildkod, synk av böcker och framsteg, lärarens översikt, export och radering (GDPR).

### Snabbast: Docker (app + databas)

```bash
docker compose up --build        # öppna http://localhost:8787
```

### Utan Docker (Node 22 + PostgreSQL 16)

```bash
npm install
createdb storyblocks             # eller skapa databasen på annat sätt
cp .env.example .env             # ange DATABASE_URL m.m.
npm run dev:all                  # app på http://localhost:5173 + API på :8787
```

Övriga kommandon:

```bash
npm run dev            # bara frontend (offline-läge)
npm run build          # bygger dist/
npm start              # produktionsserver: API + byggd app på :8787
npm run test:server    # 24 säkerhetstester (kräver testdatabasen storyblocks_test)
npm run check          # kontrollerar att alla facit går att lösa med sina block
npm run build:single   # en enda HTML-fil för demo utan server
npm run build:landing  # landningssidan som en enda HTML-fil
```

**Landningssidan** finns på `/landing.html` (pilotanmälan sparas i tabellen `pilot_signups`).

Kom i gång som lärare: öppna **För lärare** längst ner på startsidan → skapa konto → skapa en klass → lägg till elever. Varje elev får ett inloggningskort med klasskod, figur och fyra bilder. Eleven loggar in via **Logga in** på startsidan.

## Vad som finns

| Del | Innehåll |
|---|---|
| **Bygg meningar** | 38 övningar i 9 typer: bygg en mening (inkl. omvänd ordföljd – *Plötsligt hoppar grodan.*), slå ihop meningar, ordet som saknas, gör meningen längre, tokiga meningar, stor bokstav & tecken, min egen mening (välj ord – bilden byggs live), beskriv bilden, skriv själv |
| **Ordmagi** | *Orden styr världen.* Barnet bygger en mening och bilden gör exakt det meningen säger: verb blir rörelse (sover, hoppar, flyger …), adjektiv blir utseende (stora, lilla, röda, glada …), småord blir plats (på, under, bakom …), och *i rymden* byter värld. Rätt *den/det* läggs till automatiskt. **Tre språk:** samma motor på svenska, norska (bokmål) och engelska – byt språk och bilden står kvar. 10 uppdrag ("Få den lilla musen att dansa") med bockar per ordklass – aldrig rött – plus fri lek. **Bildgåtan:** en bild som rör sig är frågan, meningen är svaret (fyra nivåer). **Ordfilm:** början, mitten och slut blir en film med ridå, uppläsning och textremsa, och kan sparas som bok/PDF. Helt deterministiskt: en liten ordlista, ingen AI |
| **Fyra stödnivåer** | 🧩 Pussel · ✏️ Fyll i · 📚 Stödord + meningsstart · 🚀 Själv. Kan bytas mitt i en övning – det barnet redan lagt/skrivit följer med |
| **Lek med ord** | 20 övningar: pussla ordet, bokstaven som saknas, ord och bild, sammansatta ord, lyssna och bygg, stavning, rim. Vokaler och konsonanter har egna färger |
| **Skapa en saga** | 6 teman (3 markerade som äventyr), 3 eller 6 scener, en scen i taget. Bakgrunder, stickers som kan dras, flyttas, roteras, förstoras, vändas. Placerade stickers blir ordblock ("Från bilden"). Början/mitten/slut-guide |
| **Min egen bok** | Bokanimation, titel, författare (valfritt), omslagsdesign, bläddringsbar läsare med uppläsning, redigera senare, lokal bokhylla |
| **Utskrift / PDF** | Illustrerad minibok (2 A5-sidor per A4) och klistra in-ark (A4 med bilder + meningar) |
| **Författarhemligheter** | 7 kort med kort berättelse, illustration, uppläsning och utmaning |
| **Lärlogg** | Mäter på enheten, utan namn: ord per mening, stödnivå, ledtrådar och försök per vecka, plus första meningen bredvid den längsta sedan dess. Anonym CSV-export för forskning |
| **För lärare** | Diskret (håll inne 2 s). Välj övningstyper, stödnivå, 3/6 uppgifter → visas som "Dagens uppdrag". Preliminär Lgr22-koppling. Radera lokal data |

### Sentence Builder – interaktioner
- Drag and drop (dnd-kit) med magnetisk snäpp – släpp *nära* en plats så hoppar blocket in.
- Klicka för att placera, klicka igen för att skicka tillbaka. Dra mellan platser för att byta plats.
- Tangentbord: Tab + Enter placerar/tar bort, Mellanslag + piltangenter drar.
- Automatisk stor bokstav i början (utom i övningen där det är själva uppgiften).
- Ordklassfärger: blå = vem/vad, orange = gör, lila = hur, grön = småord.
- **Lyssna först:** när raden är full läser Saga upp meningen och frågar *Låter den rätt?* – barnet väljer *Ja, kolla!* eller *Jag vill ändra*. (Att läsa upp sin egen text är en beprövad strategi för att bearbeta den.)
- **Ledtrådstrappa:** 1) en vägledande fråga och platsen lyser, 2) rätt block lyser, 3) blocket läggs in. Ledtråden är inte en svarsknapp.
- **Specifik återkoppling** i stället för bara "Nästan": punkten står inte sist, fel ord börjar meningen, *en/ett* efter ordet, verbet ska komma som ord nummer två (V2-regeln – särskilt viktig för SvA-elever).
- Ångra, Börja om, Läs upp med karaoke-markering.
- Flera korrekta svar accepteras. Fel ger aldrig rött – bara gula block och en vänlig ledtråd.

## Kvalitetskontroll

Allt körs automatiskt på GitHub vid varje push (`.github/workflows/storyblocks.yml`), och lokalt med `npm test`:

| Kontroll | Kommando | Vad den säkrar |
|---|---|---|
| Typkontroll | `npx tsc -b && npm run typecheck:server` | App och server kompilerar utan typfel |
| Facit, stigen och Ordmagi | `npm run check` | Varje övning går att lösa med sina block; stigen pekar på riktiga övningar; varje Ordmagi-ord har en bild, varje uppdrag går att klara och *den/det* blir rätt |
| Säkerhetstester (API) | `npm run test:server` | 32 tester: behörighet, CSRF, låsning, GDPR-radering, validering |
| Webbläsartester | `npm run test:e2e` | 120+ tester på dator, mobil och iPad: alla skärmar utan fel eller sidledsscroll, alla övningsflöden, att Ordmagi-bilden följer meningen, sagobok → PDF, stigen, landningssidan, att övningen får plats på skärmen, att uppläsningen aldrig säger samma sak två gånger |
| Tillgänglighet | (ingår i `test:e2e`) | axe-granskning (WCAG 2.1 A/AA) av alla huvudskärmar – inga allvarliga fel |
| Skolflöde | `npm run test:e2e:server` | Lärare → klass → elev → bildinloggning → egen övning → bok → utloggning raderar → inloggning återställer |
| Beroenden | `npm audit` | Inga kända sårbarheter |

## NPF-principer i koden
En uppgift i taget · korta instruktioner som läses upp · förutsägbar progression (stegstig, 3 eller 6 uppgifter) · ingen tidspress, inga liv, poäng, topplistor eller streaks · paus och fortsätt · valbar uppläsning, ljud och animationer · **Fokusläge** (neutral bakgrund, ingen rörelse) · respekterar `prefers-reduced-motion` · inga sidopaneler under övningar · mus, touch och tangentbord.

## Teknik
React 19 + TypeScript + Tailwind CSS 4 + Vite · dnd-kit · Motion · jsPDF · Web Speech API (sv-SE, nb-NO, en-GB) · WebAudio-syntetiserade ljud (inga ljudfiler) · alla illustrationer är egna SVG-komponenter (`src/art`) · lokala typsnitt (Fredoka, Nunito) – fungerar offline efter första laddning.

```
server/         API (Hono + PostgreSQL): app.ts (endpoints), security.ts, db.ts, migrations/, tests/
src/
  art/          stickers (50), bakgrunder (14), Scene-renderare med "kom till liv"-animationer
  components/   SentenceBuilder, WordBuilder, WordBlock, ui
  data/         sentences, words, themes, authors – handskrivna, granskningsbara facit
  lib/          speech, sound, storage, session, books, pdf, words, api, account, sync (offline-först)
  screens/      Home, Sentence-/WordScreens, StoryStudio, Books, Authors, Teacher, TeacherAccount, Login, Gallery
```

## Data & integritet
Utan server lämnar ingen data webbläsaren. Med server sparas bara det som behövs: elever har smeknamn och figur (ingen e-post eller efternamn), lösenord och bildkoder lagras hashade, och varje elevs data kan exporteras och raderas. Se **[SECURITY.md](SECURITY.md)** för skydd, tester och checklista före skarp drift. Ingen generativ AI används – alla facit är strukturerad data som kontrolleras av `npm run check`.

## Att göra före publicering
- **Integritetspolicy:** [docs/INTEGRITETSPOLICY.md](docs/INTEGRITETSPOLICY.md) (publiceras som `public/integritet.html` – kör `python3 scripts/policy-html.py` efter ändringar). Uppdatera avsnitt 5 med var servern finns innan konton startas.
- **Faktagranska Författarhemligheter** (`src/data/authors.ts`, alla `reviewed: false`). Texterna bygger på välkända uppgifter och innehåller inga citat, men ska granskas av redaktör.
- **Pedagogisk granskning av Lgr22-kopplingen** – den är markerad som preliminär i lärarvyn.
- Uppläsningskvaliteten beror på enhetens svenska röst (Chromebooks har normalt "Google svenska").

## Gratis och öppen källkod
Storyblocks är ett projekt av **Daniel (Danne) Nagy** ([dannenagy.com](https://dannenagy.com)) och är **gratis för alla** – skolor, lärare och familjer. Ingen reklam, ingen provperiod, inga dolda avgifter.

- **Kod:** Copyright © 2026 Daniel (Danne) Nagy. [GNU AGPL v3.0 eller senare](../LICENSE). Du får använda, ändra och köra Storyblocks fritt – även på skolans egen server. Den som erbjuder en ändrad version till andra måste också dela sin kod.
- **Innehåll** (övningar i `src/data/`, illustrationer i `src/art/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.sv). Dela och bygg vidare – ange källan och dela vidare på samma villkor.

Vill du bidra? Läs [CONTRIBUTING.md](CONTRIBUTING.md).
