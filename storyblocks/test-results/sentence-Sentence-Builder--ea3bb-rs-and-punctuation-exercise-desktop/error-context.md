# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sentence.spec.ts >> Sentence Builder >> capital letters and punctuation exercise
- Location: e2e/sentence.spec.ts:59:3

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

```

# Page snapshot

```yaml
- generic [ref=f1e5]:
  - banner [ref=f1e6]:
    - button "Pausa" [ref=f1e7] [cursor=pointer]
    - generic "Uppgift 1 av 1" [ref=f1e12]: "1"
    - button "Inställningar" [ref=f1e16] [cursor=pointer]
  - generic [ref=f1e20]:
    - generic [ref=f1e21]:
      - generic [ref=f1e22]:
        - generic [ref=f1e24]:
          - img "Saga, räven" [ref=f1e26]
          - button "Lägg till stor bokstav och ett tecken." [ref=f1e55] [cursor=pointer]
        - img "Skogen" [ref=f1e62]
        - generic [ref=f1e124]:
          - button "Läs upp" [ref=f1e125] [cursor=pointer]
          - button "Ledtråd" [ref=f1e130] [cursor=pointer]
          - button "Ångra" [ref=f1e135] [cursor=pointer]
          - button "Börja om" [ref=f1e139] [cursor=pointer]
      - generic [ref=f1e143]:
        - button "Vad – tryck för stor eller liten bokstav" [active] [ref=f1e147] [cursor=pointer]:
          - generic [ref=f1e148]: Vad
          - generic [ref=f1e149]: Aa
        - button "heter – tryck för stor eller liten bokstav" [ref=f1e153] [cursor=pointer]:
          - generic [ref=f1e154]: heter
          - generic [ref=f1e155]: Aa
        - button "du – tryck för stor eller liten bokstav" [ref=f1e159] [cursor=pointer]:
          - generic [ref=f1e160]: du
          - generic [ref=f1e161]: Aa
        - button "?" [ref=f1e165]
      - generic [ref=f1e169]:
        - button "." [ref=f1e171]
        - button "!" [ref=f1e174]
      - radiogroup "Hur mycket hjälp?" [ref=f1e177]:
        - generic [ref=f1e178]: "Hjälp:"
        - radio "Pussel" [checked] [ref=f1e179] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e180]: 🧩
        - radio "Fyll i" [ref=f1e182] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e183]: ✏️
        - radio "Stödord" [ref=f1e185] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e186]: 💡
        - radio "Själv" [ref=f1e188] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e189]: 🚀
    - status [ref=f1e191]:
      - generic [ref=f1e192]:
        - button "Låter meningen rätt? Lyssna en gång till om du vill." [ref=f1e198] [cursor=pointer]:
          - generic [ref=f1e199]: Låter meningen rätt?
          - generic [ref=f1e200]: Lyssna en gång till om du vill.
        - generic [ref=f1e201]:
          - button "Lyssna" [ref=f1e202] [cursor=pointer]
          - button "Jag vill ändra" [ref=f1e206] [cursor=pointer]
          - button "Ja, kolla!" [ref=f1e207] [cursor=pointer]
    - status [ref=f1e210]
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