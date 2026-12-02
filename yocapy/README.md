# YoCapy: reverse engineering

Snapshot av produktionsbygget på https://yocapy.com, hämtat 2026-12-02.
Inga source maps är publicerade (`*.js.map` ger 404), så allt nedan kommer från
de minifierade bundlarna (42 JS-chunks, cirka 1,6 MB, cirka 75 000 rader formaterat).

## Innehåll

| Sökväg | Vad |
|---|---|
| `src/math-engine.ts` | Matematikmotorn som läsbar, typad TypeScript med riktiga namn |
| `src/golden.test.ts` | Bevisar att rekonstruktionen beter sig **exakt** som originalet |
| `reference/math-engine.original.mjs` | Originalchunken (`math-engine-DQP3D3k8.js`) oförändrad |
| `i18n/en.json`, `i18n/sv.json` | Alla 1 038 UI-strängar per språk, 100 % paritet EN↔SV |
| `src/improvements/` | Rättelser och nya funktioner, se "Förbättringar" |
| `public/sw.js` | Service worker för offline-läge |

```bash
node --experimental-strip-types --test src/golden.test.ts src/improvements/improvements.test.ts   # Node 22.6+, 17 tester
```

## Arkitektur

- **Ramverk:** React 19 + TanStack Router/Start med SSR (`$_TSR`, `tsr-stream`, `tsr-scroll` i HTML), Vite-bygge (`/assets/*-[hash].js`).
- **Styling:** Tailwind (shadcn-liknande tokens `bg-background`, `text-foreground`), typsnitten Fredoka och Nunito, temafärg `#FAF6EE`.
- **Animation:** Motion (framer-motion, `AnimatePresence`).
- **Ikoner:** Lucide (egna små chunks: `arrow-left`, `sprout`, `printer` …).
- **Grafik:** All konst är inline-SVG i React-komponenter (`FarmItemArt`, `TownArt`, `StarterTreehouseArt`). Inga bild- eller ljudfiler.
- **Ljud:** Web Audio API-oscillatorer. YoCapys "röst" är syntetiskt pladder (`autoChat`), inte TTS.
- **Byggd och hostad på Lovable:** HTML:en laddar `/__l5e/events.*.js` med en kontexttoken som innehåller `project_id: lovp_3a4ycnym5k8b699be2cazdccmk` och `commit_sha: 7c4e9fbe…`. **Källkoden finns alltså i Lovable-projektet** och kan synkas till GitHub därifrån. Cloudflare ligger framför.
- **Backend:** ingen egen. Appens kod gör inga API-anrop och har inga konton. All spelstate ligger i `localStorage`.
- **Analys (från Lovable, inte appens kod):** se "Spårning" under Fynd.
- **PWA:** `site.webmanifest` (standalone), men ingen service worker, så appen fungerar inte offline.
- **Utskrift:** `/printables` (dörrhängare, diplom) via `window.print()`.

## Rutter (från routerdefinitionen)

`/` · `/world` (stigen med de 10 lektionerna) · `/lesson/$lessonId` · `/farm` · `/town` · `/school` · `/run` · `/faq` · `/printables` · `/sitemap.xml` (genereras av en serverrutt)

## De 10 lektionerna (`src/math-engine.ts`)

| # | id | Färdighet | Generator | Talområde |
|---|---|---|---|---|
| 01 | apple-tree | Addition | `addition(start, add)` | 1–8 + 1–6 |
| 02 | hungry-capy | Subtraktion | `subtraction(start, take)` | 3–10 − 1..n-1 |
| 03 | make-ten | Tiokompisar | `makeTen(red)` | tioram |
| 04 | frog-jump | Tallinje | `numberLine(start, jumps)` | 0–10 |
| 05 | big-potato | Jämförelse > < = | `compare(l, r)` | 1–9, balansvåg |
| 06 | capys-shop | Pengar | `shop(item, price)` | mynt 1/2/5, pris 3–8 |
| 07 | lost-number | Saknat tal | `lostNumber(start, step, idx)` | hopp +1/+2/+5 |
| 08 | double-trouble | Dubbelt | `double(base)` | 1+1 … 6+6 |
| 09 | melon-party | Hälften/rättvis delning | `melonParty(total, friends)` | 2 eller 3 vänner |
| 10 | building-capy | Geometri | `buildingCapy(blueprint, shape)` | räkna hörn |

Varje lektion har en kurerad pool av exempel. `random*()` väljer slumpmässigt
ur poolen men aldrig samma exempel två gånger i rad. Svarsalternativen byggs av
`makeChoices`, som lägger offset −2, −1, +1, +2, +3, −3, +4 kring rätt svar.
Fritextsvar tolkas av `parseAnswer`, som förstår siffror, talord på engelska och
svenska (0–20), `"3+4=7"` och `"sju äpplen"`.

## Spelvärlden och ekonomin

- **Huvudmål:** "Help YoCapy become a math teacher." Om barnet klarar *N* olika lektioner får YoCapy lärarlicens. Därefter undervisar barnet småkapybaror i `/school` (3 uppgifter per dag ger 8 mynt per dag). Gästundervisning låses upp tidigare.
- **Gården (`/farm`):** placerbara föremål, korg med skörd (morot, blomma, äpple, bär, pumpa, majs, vattenmelon, ägg; max 99 per sort).
- **Marknaden i staden:** sälj skörd för 2–5 mynt per sort. Uppgraderingar: regntunna 8, höna 12, anka 14, solpanel 16, extra mark 22, dammark 30, skogsmark 36, rosa slott 40.
- **YoCapy Town (en dag-cykel):** 3 grannar per dag ur 6 (Ville bagare, Astrid bibliotekarie, Morris byggare, Nora programmerare, Pip glassmakare, Sam trädgårdsmästare). Dygnet går morgon → eftermiddag → solnedgång → natt, och nästa morgon kommer ett tackbrev med ett äpple.
- **Sidouppdrag:** Klocktornet (ställ in tid, 2 mynt per ny tid och dag), Posten (skriv svarsbrev med ordbank, 2 mynt), Vindkraftverket (3 steg, ger kläder), grannar med presenter, YoCapy Run (löparspel med 3 skattkistor och kodlås).
- **Daglig gåta:** deterministisk per datum via FNV-1a-hash av `YYYY-MM-DD`.
- **Stadsfest:** Stadshuset öppnar efter 100 "missioner". Räknaren summerar allt ovan.
- **Garderob:** pälsfärger och accessoarer som låses upp med presenter.

## Sparad state (`localStorage`)

| Nyckel | Innehåll |
|---|---|
| `yocapy_progress_v1` | `{ completed: LessonId[] }` |
| `yocapy_stickers_v1` | klistermärken |
| `yocapy_farm_v1` | gårdens placerade föremål |
| `yocapy_town_v1` | `{ coins, basket{…}, ownedUpgrades[], castleActive, salesCount, paidSchoolDates[], schoolPass, helpedNeighbors[], energyStage, sentPostLetters[], solvedClockTasks[], openedRunCrates[] }` |
| `yocapy_city_day_v1` | `{ day, completed[], sleeping }` |
| `yocapy_daily_v1` | `{ solvedDates: ["YYYY-MM-DD"] }` |
| `yocapy_festival_v1` | `{ lessonKeys[], unlocked }` |
| `yocapy_wardrobe_v1` | `{ unlocked[], equipped{slot:id}, pendingGifts, welcomeClaimed }` |
| `yocapy_diploma_name_v1` | barnets namn på diplomet (max 32 tecken) |
| `yocapy_lang_v1`, `yocapy_muted_v1`, `yocapy_autoread_v1` | inställningar |
| `yocapy_intro_seen_v1`, `yocapy_mission1_intro_v1` | onboarding-flaggor |

Moduler pratar med varandra via `window`-events: `yocapy:progress-change`,
`yocapy:town-change`, `yocapy:daily-change`, `yocapy:festival-change`,
`yocapy:city-day-change`, `yocapy:wardrobe-change`, `yocapy:audio-change`,
`yocapy:gift-ready`, `yocapy:diploma-ready`.

## Fynd i originalkoden (verifierade mot originalbundlen)

1. **Fel ekvation ger rätt svar.** `checkTypedAnswer("3+4=9", 9)` ger `correct: true`, eftersom parsern bara läser högerledet. Den borde kontrollera att vänsterledet stämmer.
2. **Prototyp-läckage.** `checkTypedAnswer("constructor", 7)` ger `valid: true`, eftersom talordsuppslaget görs på ett vanligt objekt. Byt till `Map` eller `Object.hasOwn`.
3. **Färre än 4 svarsalternativ** vid snäva talområden, till exempel ger `subtraction(3, 2)` bara `[1, 2, 3]`. Kontrollera att UI:t hanterar det.
4. **Ingen offline-PWA** trots manifest. En service worker skulle göra appen spelbar offline.
5. **Inga source maps publicerade.** Det är bra för IP-skydd, men felsökning i produktion blir svårare.
6. **All progress ligger bara i en webbläsare.** Rensade webbplatsdata raderar allt, och det finns ingen export. En "spara/ladda kod" (base64 av nycklarna ovan) skulle skydda barnens framsteg utan konton.

7. **Spårning motsäger FAQ:n.** FAQ:n (`faq.a2`) säger *"YoCapy does not track children's gameplay"*, men Lovables analysskript laddas på alla sidor. Uppmätt 2026-12-02: `lovable.page_viewed` (URL-sökväg), `lovable.web_vital` och ett `session_id` per besök skickas till `/__l5e/trackevents`. Testwebbläsaren flaggades som `automated: true`. Skriptet innehåller även händelsetyper för klick (`element_clicked`), engagemang och `session_replay`, så riktiga besökare kan skicka mer. För en barnapp (GDPR) bör analysen stängas av i Lovable-projektet, eller FAQ:n och en integritetstext uppdateras.

## Förbättringar (`src/improvements/`, testade)

Färdiga moduler att lägga in i originalkoden. 13 tester i `improvements.test.ts`.

| Modul | Vad den gör |
|---|---|
| `answers.ts` | Ersätter `parseAnswer`, `checkTypedAnswer` och `makeChoices` med samma signaturer. `3+4=9` godkänns inte längre. Prototypnamn som `constructor` räknas inte som tal. Alltid exakt 4 svarsalternativ. I alla fall där originalet redan gav 4 alternativ blir resultatet identiskt (testat). |
| `mastery.ts` | Adaptiv svårighet. Tre nivåer per lektion med kurerade pooler, upp efter 3 rätt i första försöket i rad, ner efter 2 fel av de senaste 3. Ett mastery-värde (viktat snitt av förstaförsöken) och `practiceOrder()` som ger svaga färdigheter först, sedan nya och sist repetition av det man inte spelat på länge. Sparas i `yocapy_mastery_v1`. |
| `parent-report.ts` | Rapport för föräldrar och lärare på engelska och svenska: status per färdighet (Inte påbörjad / Övar / Säker), träffsäkerhet och förslag på nästa lektion. Till exempel *"Lisa är säker på tiokompisar."* |
| `save-code.ts` | Sparkod `YOCAPY1-…` (deflate + base64url + checksumma). Bara kända `yocapy_*`-nycklar tas med. Kontrollerar stavfel och avklippta koder, har storleksgräns och ignorerar mellanslag från kopiering. En typisk kod är cirka 300 tecken. |
| `public/sw.js` + `register-sw.ts` | Offline-läge. Förhämtar alla sidor och alla 42 JS/CSS-filer vid första besöket. **Verifierat mot riktiga yocapy.com via en lokal proxy:** utan nät laddar `/`, `/world`, `/farm`, `/town` och `/lesson/make-ten` med 0 JS-fel. |

### Så kopplar du in dem i Lovable-koden

1. Byt importen av svarstolkningen i lektionskomponenterna till `answers.ts`.
2. Lektionssidan: `nextProblem(mastery, lessonId)` i stället för `randomX(prev)`, `recordResult(mastery, lessonId, firstTry)` efter varje svar och `markShown` när en uppgift visas.
3. `/world`: lyft fram `practiceOrder(mastery)[0]` som "Nästa äventyr".
4. FAQ- eller föräldrasida: rendera `buildParentReport(mastery, lang, diplomaName)`.
5. Inställningar: knapparna "Spara kod" och "Ladda kod" (`exportSaveCode(localStorage)` / `importSaveCode(localStorage, code)` och sedan `location.reload()`).
6. Lägg `sw.js` i `public/` och anropa `registerServiceWorker()` i rotkomponenten.

## Nästa steg för en fullständig rekonstruktion

- Rekonstruera state-modulerna (`town`, `farm`, `city-day`, `daily`, `festival`, `wardrobe`) med samma golden-test-metod.
- Extrahera SVG-konsten (`FarmItemArt`, `TownArt`) till egna komponenter.
- Sätt upp ett nytt TanStack Start-projekt med de rekonstruerade modulerna och `i18n/*.json`.
