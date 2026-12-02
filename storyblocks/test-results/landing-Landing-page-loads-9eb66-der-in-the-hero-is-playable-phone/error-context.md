# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: landing.spec.ts >> Landing page >> loads, and the real Sentence Builder in the hero is playable
- Location: e2e/landing.spec.ts:5:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "Låter meningen rätt?"
Error: strict mode violation: getByRole('status') resolved to 2 elements:
    1) <div role="status" aria-live="polite" class="absolute inset-x-0 bottom-0 z-[45] overflow-hidden rounded-b-[inherit]">…</div> aka getByRole('status').filter({ hasText: 'Låter meningen rätt?Lyssna en' })
    2) <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div> aka locator('#DndLiveRegion-0')

Call log:
  - Expect "toContainText" getByRole('status') with timeout 8000ms
  - waiting for getByRole('status')
    4 × locator resolved to <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div>
      - unexpected value ""

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - link "Storyblocks – till toppen" [ref=e6] [cursor=pointer]:
        - /url: "#top"
        - generic [ref=e14]: Storyblocks
      - link "Bli pilotklass" [ref=e15] [cursor=pointer]:
        - /url: "#pilot"
  - generic [ref=e17]:
    - generic [ref=e18]:
      - generic [ref=e19]: Vi söker 10 pilotklasser till vårterminen 2027
      - heading "Här bygger barn meningar. Även de som brukar fastna." [level=1] [ref=e21]
      - paragraph [ref=e22]: Storyblocks är en svensk skrivapp för F–3. Barnen pusslar ihop meningar med magnetiska ordblock, får hjälp i små steg och gör sina egna sagoböcker. Byggd från grunden för elever med NPF och skrivsvårigheter.
      - generic [ref=e23]:
        - link "Bli pilotklass" [ref=e24] [cursor=pointer]:
          - /url: "#pilot"
        - link "Öppna hela appen" [ref=e25] [cursor=pointer]:
          - /url: ./index.html
      - list [ref=e26]:
        - listitem [ref=e27]: Chromebook, iPad och dator
        - listitem [ref=e30]: Uppläsning på svenska
        - listitem [ref=e33]: Ingen elev-e-post
    - generic [ref=e37]:
      - generic [ref=e38]: Prova – det här är riktiga appen
      - generic [ref=e40]:
        - generic [ref=e41]:
          - generic [ref=e42]:
            - img "Rymden" [ref=e45]
            - generic [ref=e149]:
              - img "Saga, räven" [ref=e151]
              - button "Tryck på ett ord, eller dra det till raden. Jag visar!" [ref=e180] [cursor=pointer]
          - generic [ref=e185]:
            - button "Raketen" [ref=e189]
            - button "flyger" [ref=e194]
            - button "till" [ref=e199]
            - button "månen" [ref=e204]
            - button "." [ref=e209]
          - button "mot" [ref=e215]
          - generic [ref=e218]:
            - button "Läs upp" [ref=e219] [cursor=pointer]
            - button "Ledtråd" [ref=e223] [cursor=pointer]
            - button "Ångra" [ref=e227] [cursor=pointer]
            - button "Börja om" [ref=e230] [cursor=pointer]
        - status [ref=e233]:
          - generic [ref=e234]:
            - button "Låter meningen rätt? Lyssna en gång till om du vill." [ref=e236] [cursor=pointer]:
              - generic [ref=e237]: Låter meningen rätt?
              - generic [ref=e238]: Lyssna en gång till om du vill.
            - generic [ref=e239]:
              - button "Lyssna" [ref=e240] [cursor=pointer]
              - button "Jag vill ändra" [ref=e244] [cursor=pointer]
              - button "Ja, kolla!" [active] [ref=e245] [cursor=pointer]
        - status [ref=e248]
  - generic [ref=e250]:
    - heading "Många barn har orden i huvudet. Det är vägen till papperet som tar stopp." [level=2] [ref=e252]
    - generic [ref=e253]:
      - paragraph [ref=e254]: Att stava, hålla ordningen, minnas stor bokstav och punkt – samtidigt. För elever med NPF eller skrivsvårigheter blir det lätt för mycket, och skrivglädjen försvinner innan första meningen är klar.
      - paragraph [ref=e255]: Storyblocks delar upp skrivandet i bitar som går att greppa – bokstavligen. Ord blir block att flytta, och barnet får lyckas först och skriva själv sen.
  - generic [ref=e257]:
    - generic [ref=e258]:
      - heading "Från första ordet till egen bok" [level=2] [ref=e259]
      - paragraph [ref=e260]: Tre lägen som hänger ihop. Allt barnet gör går att höra, ångra och göra om.
    - generic [ref=e261]:
      - article [ref=e263]:
        - generic [ref=e264]:
          - img "Rymden" [ref=e265]
          - generic [ref=e366]: "1"
        - generic [ref=e367]:
          - heading "Bygg meningar" [level=3] [ref=e368]
          - paragraph [ref=e369]: Barnet ser en bild och pusslar ihop meningen med stora ordblock. Rätt mening – och bilden vaknar till liv.
          - generic [ref=e371]:
            - generic [ref=e372]: Raketen
            - generic [ref=e374]: flyger
            - generic [ref=e376]: till
            - generic [ref=e378]: månen
            - generic [ref=e380]: .
      - article [ref=e383]:
        - generic [ref=e384]:
          - img "Ängen" [ref=e385]
          - generic [ref=e451]: "2"
        - generic [ref=e452]:
          - heading "Lek med ord" [level=3] [ref=e453]
          - paragraph [ref=e454]: Bokstäver, rim, sammansatta ord och stavning – med samma sköna block. Vokaler och konsonanter har egna färger.
          - generic [ref=e456]:
            - generic [ref=e457]: k
            - generic [ref=e459]: a
            - generic [ref=e461]: t
            - generic [ref=e463]: t
      - article [ref=e466]:
        - generic [ref=e467]:
          - img "Sagolandet" [ref=e468]
          - generic [ref=e548]: "3"
        - generic [ref=e549]:
          - heading "Skapa en egen bok" [level=3] [ref=e550]
          - paragraph [ref=e551]: Barnet väljer bakgrund, drar in figurer och skriver en mening per scen. Klart – en illustrerad bok att läsa, lyssna på och skriva ut.
          - generic [ref=e553]:
            - generic [ref=e554]: Det
            - generic [ref=e556]: var
            - generic [ref=e558]: en
            - generic [ref=e560]: gång
            - generic [ref=e562]: en
            - generic [ref=e564]: drake
            - generic [ref=e566]: .
  - generic [ref=e569]:
    - generic [ref=e570]:
      - heading "Lyssna först. Rätta sen." [level=2] [ref=e571]
      - paragraph [ref=e572]: När meningen är byggd läser Saga upp den och frågar om den låter rätt. Att höra sin egen text är ett av de bästa sätten att hitta det som är fel – och barnet får chansen att rätta själv.
      - list [ref=e573]:
        - listitem [ref=e574]:
          - generic [ref=e575]: "1"
          - generic [ref=e576]: "Ledtrådar i steg: först en fråga, sedan lyser rätt ord, sist läggs det in."
        - listitem [ref=e577]:
          - generic [ref=e578]: "2"
          - generic [ref=e579]: "Återkoppling som förklarar: \"Ordet som säger vad som händer ska komma som ord nummer två.\""
        - listitem [ref=e580]:
          - generic [ref=e581]: "3"
          - generic [ref=e582]: Slå ihop meningar – en beprövad metod för att utveckla meningsbyggnaden.
    - generic [ref=e583]:
      - generic [ref=e589]:
        - generic [ref=e590]: Låter meningen rätt?
        - generic [ref=e591]: Lyssna en gång till om du vill.
      - generic [ref=e597]:
        - generic [ref=e598]: Nästan!
        - generic [ref=e599]: Punkten ska stå sist. Den visar att meningen är slut.
      - generic [ref=e604]:
        - generic [ref=e605]: Snyggt byggt!
        - generic [ref=e606]: Raketen flyger till månen.
  - generic [ref=e608]:
    - generic [ref=e609]:
      - heading "Byggt för NPF. Inte anpassat i efterhand." [level=2] [ref=e610]
      - paragraph [ref=e611]: Vi lånar det sköna i spel – klicket, plopp-ljudet, bilden som vaknar – men inte det som gör spel beroendeframkallande.
    - generic [ref=e612]:
      - generic [ref=e614]:
        - img "stjärna" [ref=e615]
        - generic [ref=e627]:
          - heading "En sak i taget" [level=3] [ref=e628]
          - paragraph [ref=e629]: En uppgift, en tydlig instruktion, inga sidopaneler under övningen.
      - generic [ref=e631]:
        - img "snögubbe" [ref=e632]
        - generic [ref=e652]:
          - heading "Ingen stress" [level=3] [ref=e653]
          - paragraph [ref=e654]: Ingen tidspress, inga liv, poäng, topplistor eller streaks.
      - generic [ref=e656]:
        - img "fågel" [ref=e657]
        - generic [ref=e671]:
          - heading "Allt kan läsas upp" [level=3] [ref=e672]
          - paragraph [ref=e673]: Instruktioner, ord, meningar och knappar läses upp på svenska.
      - generic [ref=e675]:
        - img "groda" [ref=e676]
        - generic [ref=e696]:
          - heading "Fel är aldrig rött" [level=3] [ref=e697]
          - paragraph [ref=e698]: Saga förklarar vänligt vad som är nästan rätt – och visar vägen.
      - generic [ref=e700]:
        - img "val" [ref=e701]
        - generic [ref=e715]:
          - heading "Fokusläge" [level=3] [ref=e716]
          - paragraph [ref=e717]: Lugn bakgrund och ingen rörelse med ett tryck. Ljud går att stänga av.
      - generic [ref=e719]:
        - img "robot" [ref=e720]
        - generic [ref=e737]:
          - heading "Fyra stödnivåer" [level=3] [ref=e738]
          - paragraph [ref=e739]: Från färdiga ordblock till att skriva helt själv – byt mitt i övningen.
  - generic [ref=e741]:
    - generic [ref=e742]:
      - heading "För dig som lärare" [level=2] [ref=e743]
      - list [ref=e744]:
        - listitem [ref=e745]:
          - generic [ref=e748]:
            - generic [ref=e749]: Igång på en lektion.
            - text: Skapa en klass, lägg till elever och skriv ut inloggningskorten.
        - listitem [ref=e750]:
          - generic [ref=e753]:
            - generic [ref=e754]: Se vem som behöver vad.
            - text: "Översikt per elev: meningar, ord, böcker och senaste aktivitet."
        - listitem [ref=e755]:
          - generic [ref=e758]:
            - generic [ref=e759]: Egna övningar på en minut.
            - text: Skriv meningar med klassens egna ord – ”Kalle har en röd cykel.” Eleverna hittar dem under Från din lärare.
        - listitem [ref=e760]:
          - generic [ref=e763]:
            - generic [ref=e764]: Dagens uppdrag.
            - text: Välj övningstyper, stödnivå och 3 eller 6 uppgifter för klassen.
        - listitem [ref=e765]:
          - generic [ref=e768]:
            - generic [ref=e769]: Böcker att skriva ut.
            - text: Minibok eller A4-ark att klistra in i skrivboken.
      - paragraph [ref=e770]: 38 meningsövningar och 20 ordövningar i dag – och obegränsat med egna meningar som du skriver själv.
    - generic [ref=e772]:
      - generic [ref=e773]:
        - generic [ref=e774]:
          - generic [ref=e775]: Klass 2B
          - generic [ref=e776]: Klasskod K7M2QX
        - generic [ref=e777]: Exempel
      - table [ref=e779]:
        - rowgroup [ref=e780]:
          - row [ref=e781]:
            - columnheader "Elev" [ref=e782]
            - columnheader "Meningar" [ref=e783]
            - columnheader "Ord" [ref=e784]
            - columnheader "Böcker" [ref=e785]
        - rowgroup [ref=e786]:
          - row [ref=e787]:
            - cell [ref=e788]:
              - generic [ref=e789]:
                - img "räv" [ref=e790]
                - text: Alva
            - cell "14" [ref=e819]
            - cell "9" [ref=e824]
            - cell "2" [ref=e825]
          - row [ref=e826]:
            - cell [ref=e827]:
              - generic [ref=e828]:
                - img "robot" [ref=e829]
                - text: Omar
            - cell "21" [ref=e846]
            - cell "12" [ref=e851]
            - cell "3" [ref=e852]
          - row [ref=e853]:
            - cell [ref=e854]:
              - generic [ref=e855]:
                - img "enhörning" [ref=e856]
                - text: Elsa
            - cell "6" [ref=e876]
            - cell "15" [ref=e881]
            - cell "1" [ref=e882]
          - row [ref=e883]:
            - cell [ref=e884]:
              - generic [ref=e885]:
                - img "dinosaurie" [ref=e886]
                - text: Noah
            - cell "9" [ref=e908]
            - cell "4" [ref=e913]
            - cell "0" [ref=e914]
  - generic [ref=e916]:
    - heading "Tryggt för barnen. Enkelt för skolan." [level=2] [ref=e918]
    - generic [ref=e919]:
      - generic [ref=e921]:
        - heading "Minsta möjliga data" [level=3] [ref=e925]
        - paragraph [ref=e926]: Smeknamn och figur. Ingen e-post, inget efternamn, inget personnummer.
      - generic [ref=e928]:
        - heading "Export och radering" [level=3] [ref=e932]
        - paragraph [ref=e933]: Läraren kan exportera och radera varje elevs data med ett klick.
      - generic [ref=e935]:
        - heading "Ingen reklam eller spårning" [level=3] [ref=e939]
        - paragraph [ref=e940]: Inga annonser, inga analysverktyg från tredje part.
      - generic [ref=e942]:
        - heading "Ingen AI som hittar på" [level=3] [ref=e946]
        - paragraph [ref=e947]: Alla facit är skrivna och granskade av människor.
    - paragraph [ref=e948]: Byggd för drift inom EU. Lösenord och bildkoder lagras krypterat (hashat), och sessioner kan inte läsas av andra webbplatser.
  - generic [ref=e950]:
    - generic [ref=e951]:
      - heading "Bli en av 10 pilotklasser" [level=2] [ref=e952]
      - paragraph [ref=e953]: Vårterminen 2027. Vi vill bygga Storyblocks tillsammans med lärare och specialpedagoger som möter barnen varje dag.
      - generic [ref=e954]:
        - generic [ref=e955]:
          - generic [ref=e956]: Ni får
          - list [ref=e957]:
            - listitem [ref=e958]: Storyblocks gratis hela terminen
            - listitem [ref=e959]: Hjälp att komma igång
            - listitem [ref=e960]: Direktkontakt med oss som bygger
            - listitem [ref=e961]: Påverka vad vi bygger härnäst
        - generic [ref=e962]:
          - generic [ref=e963]: Vi ber om
          - list [ref=e964]:
            - listitem [ref=e965]: Att klassen använder appen några gånger i veckan
            - listitem [ref=e966]: Ett par korta samtal om vad som funkar
            - listitem [ref=e967]: Ärliga synpunkter – även de jobbiga
    - generic [ref=e969]:
      - generic [ref=e970]:
        - generic [ref=e971]: Namn
        - textbox "Namn" [ref=e972]
      - generic [ref=e973]:
        - generic [ref=e974]: E-post i jobbet
        - textbox "E-post i jobbet" [ref=e975]
      - generic [ref=e976]:
        - generic [ref=e977]: Skola
        - textbox "Skola" [ref=e978]
      - generic [ref=e979]:
        - generic [ref=e980]: Kommun
        - textbox "Kommun" [ref=e981]
      - generic [ref=e982]:
        - generic [ref=e983]: Jag är
        - combobox "Jag är" [ref=e984]:
          - option "Lärare" [selected]
          - option "Specialpedagog"
          - option "Rektor"
          - option "Annat"
      - generic [ref=e985]:
        - generic [ref=e986]: Årskurs
        - combobox "Årskurs" [ref=e987]:
          - option "Förskoleklass"
          - option "Årskurs 1"
          - option "Årskurs 2" [selected]
          - option "Årskurs 3"
          - option "Flera årskurser"
      - generic [ref=e988]:
        - generic [ref=e989]: Något vi bör veta? (valfritt)
        - textbox "Något vi bör veta? (valfritt)" [ref=e990]:
          - /placeholder: T.ex. hur många elever som behöver extra stöd i skrivandet
      - generic [ref=e991]:
        - checkbox "Ni får spara uppgifterna för att kontakta mig om piloten. De raderas när piloten är slut och delas inte med någon annan." [ref=e992]
        - generic [ref=e993]: Ni får spara uppgifterna för att kontakta mig om piloten. De raderas när piloten är slut och delas inte med någon annan.
      - button "Anmäl vår klass" [disabled] [ref=e995] [cursor=pointer]
  - generic [ref=e997]:
    - heading "Vanliga frågor" [level=2] [ref=e998]
    - generic [ref=e999]:
      - group [ref=e1000]:
        - generic "Vad kostar det?" [ref=e1001] [cursor=pointer]
      - group [ref=e1004]:
        - generic "Behöver eleverna konton eller e-post?" [ref=e1005] [cursor=pointer]
      - group [ref=e1008]:
        - generic "Vilka enheter fungerar?" [ref=e1009] [cursor=pointer]
      - group [ref=e1012]:
        - generic "Vad händer med elevernas texter?" [ref=e1013] [cursor=pointer]
      - group [ref=e1016]:
        - generic "Hänger det ihop med Lgr22?" [ref=e1017] [cursor=pointer]
      - group [ref=e1020]:
        - generic "Passar det bara elever med NPF?" [ref=e1021] [cursor=pointer]
    - generic [ref=e1024]:
      - img "bok" [ref=e1025]
      - paragraph [ref=e1033]: Vill du se mer först?
      - link [ref=e1034] [cursor=pointer]:
        - /url: ./index.html
        - button "Öppna hela appen" [ref=e1035]
  - contentinfo [ref=e1038]:
    - generic [ref=e1039]:
      - link "Storyblocks – till toppen" [ref=e1040] [cursor=pointer]:
        - /url: "#top"
        - generic [ref=e1048]: Storyblocks
      - generic [ref=e1049]: Ett projekt av Danne · Play with words. Build worlds.
      - link "Integritet och säkerhet" [ref=e1050] [cursor=pointer]:
        - /url: "#trygghet"
```

# Test source

```ts
  1  | import { expect, type Page } from '@playwright/test'
  2  | 
  3  | /** Fresh start: no saved data, first-time onboarding already seen (unless asked). */
  4  | export async function fresh(page: Page, opts: { onboarded?: boolean } = {}) {
  5  |   await page.goto('/#/')
  6  |   await page.evaluate((onb) => {
  7  |     localStorage.clear()
  8  |     if (onb) localStorage.setItem('storyblocks:onboarded:builder', 'true')
  9  |   }, opts.onboarded ?? true)
  10 | }
  11 | 
  12 | /** Start a sentence or word round with specific exercises. */
  13 | export async function startRound(page: Page, kind: 'sentences' | 'words', ids: string[], level = 1) {
  14 |   await page.evaluate(
  15 |     ([k, i, l]) => localStorage.setItem(`storyblocks:session:${k}`, JSON.stringify({ kind: k, ids: i, index: 0, results: [], level: l, label: 'Test', startedAt: 0 })),
  16 |     [kind, ids, level] as const,
  17 |   )
  18 |   await page.goto(`/#/${kind === 'words' ? 'ord' : 'meningar'}/spela`)
  19 |   await page.reload()
  20 | }
  21 | 
  22 | export const block = (page: Page, text: string) => page.locator(`[role=button][aria-label="${text}"]`).last()
  23 | 
  24 | /** Tap word blocks in order (the click-to-place path, used on all devices). */
  25 | export async function tapWords(page: Page, words: string[]) {
  26 |   for (const w of words) {
  27 |     await block(page, w).click()
  28 |     await page.waitForTimeout(120)
  29 |   }
  30 | }
  31 | 
  32 | /** The bottom feedback sheet. */
  33 | export const sheet = (page: Page) => page.getByRole('status')
  34 | 
  35 | export async function confirmReview(page: Page) {
> 36 |   await expect(sheet(page)).toContainText('Låter meningen rätt?')
     |                             ^ Error: expect(locator).toContainText(expected) failed
  37 |   await page.getByRole('button', { name: /Ja, kolla/ }).click()
  38 | }
  39 | 
  40 | /** "Nästa" pulses gently, so it never counts as "stable" for Playwright. */
  41 | export const pressNext = (page: Page, name: RegExp = /Nästa|Klar!|En till/) => page.getByRole('button', { name }).last().click({ force: true })
  42 | 
  43 | /** Console errors, ignoring the expected "no server" probe in offline mode. */
  44 | export function collectErrors(page: Page) {
  45 |   const errors: string[] = []
  46 |   page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  47 |   page.on('console', (m) => {
  48 |     if (m.type() === 'error' && !/Failed to load resource|502|ECONNREFUSED/.test(m.text())) errors.push(m.text())
  49 |   })
  50 |   return errors
  51 | }
  52 | 
```