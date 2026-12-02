# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sentence.spec.ts >> Sentence Builder >> a correct sentence: listen first, then celebrate
- Location: e2e/sentence.spec.ts:7:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "Låter meningen rätt?"
Error: strict mode violation: getByRole('status') resolved to 2 elements:
    1) <div role="status" aria-live="polite" class="fixed inset-x-0 bottom-0 z-[45]">…</div> aka getByRole('status').filter({ hasText: 'Låter meningen rätt?Lyssna en' })
    2) <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div> aka locator('#DndLiveRegion-0')

Call log:
  - Expect "toContainText" getByRole('status') with timeout 8000ms
  - waiting for getByRole('status')
    4 × locator resolved to <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div>
      - unexpected value ""

```

# Page snapshot

```yaml
- generic [ref=f1e5]:
  - banner [ref=f1e6]:
    - button "Pausa" [ref=f1e7] [cursor=pointer]
    - generic "Uppgift 1 av 1" [ref=f1e11]: "1"
    - button "Inställningar" [ref=f1e15] [cursor=pointer]
  - generic [ref=f1e19]:
    - generic [ref=f1e20]:
      - generic [ref=f1e21]:
        - img "Djungeln" [ref=f1e24]
        - generic [ref=f1e94]:
          - img "Saga, räven" [ref=f1e96]
          - button "Bygg meningen!" [ref=f1e125] [cursor=pointer]
      - generic [ref=f1e130]:
        - button "Dinosaurien" [ref=f1e134]
        - button "äter" [ref=f1e139]
        - button "en" [ref=f1e144]
        - button "banan" [ref=f1e149]
        - button "." [ref=f1e154]
      - generic [ref=f1e157]:
        - button "Läs upp" [ref=f1e158] [cursor=pointer]
        - button "Ledtråd" [ref=f1e162] [cursor=pointer]
        - button "Ångra" [ref=f1e166] [cursor=pointer]
        - button "Börja om" [ref=f1e169] [cursor=pointer]
      - radiogroup "Hur mycket hjälp?" [ref=f1e173]:
        - generic [ref=f1e174]: "Hjälp:"
        - radio "Alla ord finns som block" [checked] [ref=f1e175] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e176]: 🧩
        - radio "Några ord finns redan" [ref=f1e177] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e178]: ✏️
        - radio "Skriv med hjälp av ord" [ref=f1e179] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e180]: 💡
        - radio "Skriv helt själv" [ref=f1e181] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e182]: 🚀
    - status [ref=f1e183]:
      - generic [ref=f1e184]:
        - button "Låter meningen rätt? Lyssna en gång till om du vill." [ref=f1e186] [cursor=pointer]:
          - generic [ref=f1e187]: Låter meningen rätt?
          - generic [ref=f1e188]: Lyssna en gång till om du vill.
        - generic [ref=f1e189]:
          - button "Lyssna" [ref=f1e190] [cursor=pointer]
          - button "Jag vill ändra" [ref=f1e194] [cursor=pointer]
          - button "Ja, kolla!" [active] [ref=f1e195] [cursor=pointer]
    - status [ref=f1e198]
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