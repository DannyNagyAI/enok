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
      - navigation "Sidans delar" [ref=e15]:
        - link "Så funkar det" [ref=e16] [cursor=pointer]:
          - /url: "#sa-funkar-det"
        - link "NPF" [ref=e17] [cursor=pointer]:
          - /url: "#npf"
        - link "För lärare" [ref=e18] [cursor=pointer]:
          - /url: "#larare"
        - link "Trygghet" [ref=e19] [cursor=pointer]:
          - /url: "#trygghet"
      - link "Bli pilotklass" [ref=e20] [cursor=pointer]:
        - /url: "#pilot"
  - generic [ref=e22]:
    - generic [ref=e23]:
      - generic [ref=e24]: Vi söker 10 pilotklasser till vårterminen 2027
      - heading "Här bygger barn meningar. Även de som brukar fastna." [level=1] [ref=e26]
      - paragraph [ref=e27]: Storyblocks är en svensk skrivapp för F–3. Barnen pusslar ihop meningar med magnetiska ordblock, får hjälp i små steg och gör sina egna sagoböcker. Byggd från grunden för elever med NPF och skrivsvårigheter.
      - generic [ref=e28]:
        - link "Bli pilotklass" [ref=e29] [cursor=pointer]:
          - /url: "#pilot"
        - link "Öppna hela appen" [ref=e30] [cursor=pointer]:
          - /url: ./index.html
      - list [ref=e31]:
        - listitem [ref=e32]: Chromebook, iPad och dator
        - listitem [ref=e35]: Uppläsning på svenska
        - listitem [ref=e38]: Ingen elev-e-post
    - generic [ref=e42]:
      - generic [ref=e43]: Prova – det här är riktiga appen
      - generic [ref=e45]:
        - generic [ref=e46]:
          - generic [ref=e47]:
            - img "Rymden" [ref=e50]
            - generic [ref=e154]:
              - img "Saga, räven" [ref=e156]
              - button "Tryck på ett ord, eller dra det till raden. Jag visar!" [ref=e185] [cursor=pointer]
          - generic [ref=e190]:
            - button "Raketen" [ref=e194]
            - button "flyger" [ref=e199]
            - button "till" [ref=e204]
            - button "månen" [ref=e209]
            - button "." [ref=e214]
          - button "mot" [ref=e220]
          - generic [ref=e223]:
            - button "Läs upp" [ref=e224] [cursor=pointer]
            - button "Ledtråd" [ref=e229] [cursor=pointer]
            - button "Ångra" [ref=e234] [cursor=pointer]
            - button "Börja om" [ref=e238] [cursor=pointer]
        - status [ref=e242]:
          - generic [ref=e243]:
            - generic [ref=e244]:
              - button "Låter meningen rätt? Lyssna en gång till om du vill.":
                - generic: Låter meningen rätt?
                - generic: Lyssna en gång till om du vill.
            - generic [ref=e249]:
              - button "Lyssna" [ref=e250] [cursor=pointer]
              - button "Jag vill ändra" [ref=e254] [cursor=pointer]
              - button "Ja, kolla!" [active] [ref=e255] [cursor=pointer]
        - status [ref=e258]
  - generic [ref=e260]:
    - heading "Många barn har orden i huvudet. Det är vägen till papperet som tar stopp." [level=2] [ref=e262]
    - generic [ref=e263]:
      - paragraph [ref=e264]: Att stava, hålla ordningen, minnas stor bokstav och punkt – samtidigt. För elever med NPF eller skrivsvårigheter blir det lätt för mycket, och skrivglädjen försvinner innan första meningen är klar.
      - paragraph [ref=e265]: Storyblocks delar upp skrivandet i bitar som går att greppa – bokstavligen. Ord blir block att flytta, och barnet får lyckas först och skriva själv sen.
  - generic [ref=e267]:
    - generic [ref=e268]:
      - heading "Från första ordet till egen bok" [level=2] [ref=e269]
      - paragraph [ref=e270]: Tre lägen som hänger ihop. Allt barnet gör går att höra, ångra och göra om.
    - generic [ref=e271]:
      - article [ref=e273]:
        - generic [ref=e274]:
          - img "Rymden" [ref=e275]
          - generic [ref=e376]: "1"
        - generic [ref=e377]:
          - heading "Bygg meningar" [level=3] [ref=e378]
          - paragraph [ref=e379]: Barnet ser en bild och pusslar ihop meningen med stora ordblock. Rätt mening – och bilden vaknar till liv.
          - generic [ref=e381]:
            - generic [ref=e382]: Raketen
            - generic [ref=e384]: flyger
            - generic [ref=e386]: till
            - generic [ref=e388]: månen
            - generic [ref=e390]: .
      - article [ref=e393]:
        - generic [ref=e394]:
          - img "Ängen" [ref=e395]
          - generic [ref=e461]: "2"
        - generic [ref=e462]:
          - heading "Lek med ord" [level=3] [ref=e463]
          - paragraph [ref=e464]: Bokstäver, rim, sammansatta ord och stavning – med samma sköna block. Vokaler och konsonanter har egna färger.
          - generic [ref=e466]:
            - generic [ref=e467]: k
            - generic [ref=e469]: a
            - generic [ref=e471]: t
            - generic [ref=e473]: t
      - article [ref=e476]:
        - generic [ref=e477]:
          - img "Sagolandet" [ref=e478]
          - generic [ref=e558]: "3"
        - generic [ref=e559]:
          - heading "Skapa en egen bok" [level=3] [ref=e560]
          - paragraph [ref=e561]: Barnet väljer bakgrund, drar in figurer och skriver en mening per scen. Klart – en illustrerad bok att läsa, lyssna på och skriva ut.
          - generic [ref=e563]:
            - generic [ref=e564]: Det
            - generic [ref=e566]: var
            - generic [ref=e568]: en
            - generic [ref=e570]: gång
            - generic [ref=e572]: en
            - generic [ref=e574]: drake
            - generic [ref=e576]: .
  - generic [ref=e579]:
    - generic [ref=e580]:
      - heading "Lyssna först. Rätta sen." [level=2] [ref=e581]
      - paragraph [ref=e582]: När meningen är byggd läser Saga upp den och frågar om den låter rätt. Att höra sin egen text är ett av de bästa sätten att hitta det som är fel – och barnet får chansen att rätta själv.
      - list [ref=e583]:
        - listitem [ref=e584]:
          - generic [ref=e585]: "1"
          - generic [ref=e586]: "Ledtrådar i steg: först en fråga, sedan lyser rätt ord, sist läggs det in."
        - listitem [ref=e587]:
          - generic [ref=e588]: "2"
          - generic [ref=e589]: "Återkoppling som förklarar: \"Ordet som säger vad som händer ska komma som ord nummer två.\""
        - listitem [ref=e590]:
          - generic [ref=e591]: "3"
          - generic [ref=e592]: Slå ihop meningar – en beprövad metod för att utveckla meningsbyggnaden.
    - generic [ref=e593]:
      - generic [ref=e599]:
        - generic [ref=e600]: Låter meningen rätt?
        - generic [ref=e601]: Lyssna en gång till om du vill.
      - generic [ref=e607]:
        - generic [ref=e608]: Nästan!
        - generic [ref=e609]: Punkten ska stå sist. Den visar att meningen är slut.
      - generic [ref=e614]:
        - generic [ref=e615]: Snyggt byggt!
        - generic [ref=e616]: Raketen flyger till månen.
  - generic [ref=e618]:
    - generic [ref=e619]:
      - heading "Byggt för NPF. Inte anpassat i efterhand." [level=2] [ref=e620]
      - paragraph [ref=e621]: Vi lånar det sköna i spel – klicket, plopp-ljudet, bilden som vaknar – men inte det som gör spel beroendeframkallande.
    - generic [ref=e622]:
      - generic [ref=e624]:
        - img "stjärna" [ref=e625]
        - generic [ref=e637]:
          - heading "En sak i taget" [level=3] [ref=e638]
          - paragraph [ref=e639]: En uppgift, en tydlig instruktion, inga sidopaneler under övningen.
      - generic [ref=e641]:
        - img "snögubbe" [ref=e642]
        - generic [ref=e662]:
          - heading "Ingen stress" [level=3] [ref=e663]
          - paragraph [ref=e664]: Ingen tidspress, inga liv, poäng, topplistor eller streaks.
      - generic [ref=e666]:
        - img "fågel" [ref=e667]
        - generic [ref=e681]:
          - heading "Allt kan läsas upp" [level=3] [ref=e682]
          - paragraph [ref=e683]: Instruktioner, ord, meningar och knappar läses upp på svenska.
      - generic [ref=e685]:
        - img "groda" [ref=e686]
        - generic [ref=e706]:
          - heading "Fel är aldrig rött" [level=3] [ref=e707]
          - paragraph [ref=e708]: Saga förklarar vänligt vad som är nästan rätt – och visar vägen.
      - generic [ref=e710]:
        - img "val" [ref=e711]
        - generic [ref=e725]:
          - heading "Fokusläge" [level=3] [ref=e726]
          - paragraph [ref=e727]: Lugn bakgrund och ingen rörelse med ett tryck. Ljud går att stänga av.
      - generic [ref=e729]:
        - img "robot" [ref=e730]
        - generic [ref=e747]:
          - heading "Fyra stödnivåer" [level=3] [ref=e748]
          - paragraph [ref=e749]: Från färdiga ordblock till att skriva helt själv – byt mitt i övningen.
  - generic [ref=e751]:
    - generic [ref=e752]:
      - heading "För dig som lärare" [level=2] [ref=e753]
      - list [ref=e754]:
        - listitem [ref=e755]:
          - generic [ref=e758]:
            - generic [ref=e759]: Igång på en lektion.
            - text: Skapa en klass, lägg till elever och skriv ut inloggningskorten.
        - listitem [ref=e760]:
          - generic [ref=e763]:
            - generic [ref=e764]: Se vem som behöver vad.
            - text: "Översikt per elev: meningar, ord, böcker och senaste aktivitet."
        - listitem [ref=e765]:
          - generic [ref=e768]:
            - generic [ref=e769]: Egna övningar på en minut.
            - text: Skriv meningar med klassens egna ord – ”Kalle har en röd cykel.” Eleverna hittar dem under Från din lärare.
        - listitem [ref=e770]:
          - generic [ref=e773]:
            - generic [ref=e774]: Dagens uppdrag.
            - text: Välj övningstyper, stödnivå och 3 eller 6 uppgifter för klassen.
        - listitem [ref=e775]:
          - generic [ref=e778]:
            - generic [ref=e779]: Böcker att skriva ut.
            - text: Minibok eller A4-ark att klistra in i skrivboken.
      - paragraph [ref=e780]: 38 meningsövningar och 20 ordövningar i dag – och obegränsat med egna meningar som du skriver själv.
    - generic [ref=e782]:
      - generic [ref=e783]:
        - generic [ref=e784]:
          - generic [ref=e785]: Klass 2B
          - generic [ref=e786]: Klasskod K7M2QX
        - generic [ref=e787]: Exempel
      - table [ref=e789]:
        - rowgroup [ref=e790]:
          - row [ref=e791]:
            - columnheader "Elev" [ref=e792]
            - columnheader "Meningar" [ref=e793]
            - columnheader "Ord" [ref=e794]
            - columnheader "Böcker" [ref=e795]
        - rowgroup [ref=e796]:
          - row [ref=e797]:
            - cell [ref=e798]:
              - generic [ref=e799]:
                - img "räv" [ref=e800]
                - text: Alva
            - cell "14" [ref=e829]
            - cell "9" [ref=e834]
            - cell "2" [ref=e835]
          - row [ref=e836]:
            - cell [ref=e837]:
              - generic [ref=e838]:
                - img "robot" [ref=e839]
                - text: Omar
            - cell "21" [ref=e856]
            - cell "12" [ref=e861]
            - cell "3" [ref=e862]
          - row [ref=e863]:
            - cell [ref=e864]:
              - generic [ref=e865]:
                - img "enhörning" [ref=e866]
                - text: Elsa
            - cell "6" [ref=e886]
            - cell "15" [ref=e891]
            - cell "1" [ref=e892]
          - row [ref=e893]:
            - cell [ref=e894]:
              - generic [ref=e895]:
                - img "dinosaurie" [ref=e896]
                - text: Noah
            - cell "9" [ref=e918]
            - cell "4" [ref=e923]
            - cell "0" [ref=e924]
  - generic [ref=e926]:
    - heading "Tryggt för barnen. Enkelt för skolan." [level=2] [ref=e928]
    - generic [ref=e929]:
      - generic [ref=e931]:
        - heading "Minsta möjliga data" [level=3] [ref=e935]
        - paragraph [ref=e936]: Smeknamn och figur. Ingen e-post, inget efternamn, inget personnummer.
      - generic [ref=e938]:
        - heading "Export och radering" [level=3] [ref=e942]
        - paragraph [ref=e943]: Läraren kan exportera och radera varje elevs data med ett klick.
      - generic [ref=e945]:
        - heading "Ingen reklam eller spårning" [level=3] [ref=e949]
        - paragraph [ref=e950]: Inga annonser, inga analysverktyg från tredje part.
      - generic [ref=e952]:
        - heading "Ingen AI som hittar på" [level=3] [ref=e956]
        - paragraph [ref=e957]: Alla facit är skrivna och granskade av människor.
    - paragraph [ref=e958]: Byggd för drift inom EU. Lösenord och bildkoder lagras krypterat (hashat), och sessioner kan inte läsas av andra webbplatser.
  - generic [ref=e960]:
    - generic [ref=e961]:
      - heading "Bli en av 10 pilotklasser" [level=2] [ref=e962]
      - paragraph [ref=e963]: Vårterminen 2027. Vi vill bygga Storyblocks tillsammans med lärare och specialpedagoger som möter barnen varje dag.
      - generic [ref=e964]:
        - generic [ref=e965]:
          - generic [ref=e966]: Ni får
          - list [ref=e967]:
            - listitem [ref=e968]: Storyblocks gratis hela terminen
            - listitem [ref=e969]: Hjälp att komma igång
            - listitem [ref=e970]: Direktkontakt med oss som bygger
            - listitem [ref=e971]: Påverka vad vi bygger härnäst
        - generic [ref=e972]:
          - generic [ref=e973]: Vi ber om
          - list [ref=e974]:
            - listitem [ref=e975]: Att klassen använder appen några gånger i veckan
            - listitem [ref=e976]: Ett par korta samtal om vad som funkar
            - listitem [ref=e977]: Ärliga synpunkter – även de jobbiga
      - generic [ref=e978]:
        - img "räv" [ref=e979]
        - generic [ref=e1008]: Jag ser fram emot att träffa er klass!
    - generic [ref=e1010]:
      - generic [ref=e1011]:
        - generic [ref=e1012]: Namn
        - textbox "Namn" [ref=e1013]
      - generic [ref=e1014]:
        - generic [ref=e1015]: E-post i jobbet
        - textbox "E-post i jobbet" [ref=e1016]
      - generic [ref=e1017]:
        - generic [ref=e1018]: Skola
        - textbox "Skola" [ref=e1019]
      - generic [ref=e1020]:
        - generic [ref=e1021]: Kommun
        - textbox "Kommun" [ref=e1022]
      - generic [ref=e1023]:
        - generic [ref=e1024]: Jag är
        - combobox "Jag är" [ref=e1025]:
          - option "Lärare" [selected]
          - option "Specialpedagog"
          - option "Rektor"
          - option "Annat"
      - generic [ref=e1026]:
        - generic [ref=e1027]: Årskurs
        - combobox "Årskurs" [ref=e1028]:
          - option "Förskoleklass"
          - option "Årskurs 1"
          - option "Årskurs 2" [selected]
          - option "Årskurs 3"
          - option "Flera årskurser"
      - generic [ref=e1029]:
        - generic [ref=e1030]: Något vi bör veta? (valfritt)
        - textbox "Något vi bör veta? (valfritt)" [ref=e1031]:
          - /placeholder: T.ex. hur många elever som behöver extra stöd i skrivandet
      - generic [ref=e1032]:
        - checkbox "Ni får spara uppgifterna för att kontakta mig om piloten. De raderas när piloten är slut och delas inte med någon annan." [ref=e1033]
        - generic [ref=e1034]: Ni får spara uppgifterna för att kontakta mig om piloten. De raderas när piloten är slut och delas inte med någon annan.
      - button "Anmäl vår klass" [disabled] [ref=e1036] [cursor=pointer]
  - generic [ref=e1038]:
    - heading "Vanliga frågor" [level=2] [ref=e1039]
    - generic [ref=e1040]:
      - group [ref=e1041]:
        - generic "Vad kostar det?" [ref=e1042] [cursor=pointer]
      - group [ref=e1045]:
        - generic "Behöver eleverna konton eller e-post?" [ref=e1046] [cursor=pointer]
      - group [ref=e1049]:
        - generic "Vilka enheter fungerar?" [ref=e1050] [cursor=pointer]
      - group [ref=e1053]:
        - generic "Vad händer med elevernas texter?" [ref=e1054] [cursor=pointer]
      - group [ref=e1057]:
        - generic "Hänger det ihop med Lgr22?" [ref=e1058] [cursor=pointer]
      - group [ref=e1061]:
        - generic "Passar det bara elever med NPF?" [ref=e1062] [cursor=pointer]
    - generic [ref=e1065]:
      - img "bok" [ref=e1066]
      - paragraph [ref=e1074]: Vill du se mer först?
      - link [ref=e1075] [cursor=pointer]:
        - /url: ./index.html
        - button "Öppna hela appen" [ref=e1076]
  - contentinfo [ref=e1079]:
    - generic [ref=e1080]:
      - link "Storyblocks – till toppen" [ref=e1081] [cursor=pointer]:
        - /url: "#top"
        - generic [ref=e1089]: Storyblocks
      - generic [ref=e1090]: Ett projekt av Danne · Play with words. Build worlds.
      - link "Integritet och säkerhet" [ref=e1091] [cursor=pointer]:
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