# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: words-story-path.spec.ts >> Äventyrsstigen >> finish the first stone and the next one opens
- Location: e2e/words-story-path.spec.ts:94:3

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
- generic [ref=e5]:
  - banner [ref=e6]:
    - button "Pausa" [ref=e7] [cursor=pointer]
    - generic "Uppgift 1 av 3" [ref=e12]:
      - generic [ref=e13]: "1"
      - generic [ref=e16]: "2"
      - generic [ref=e19]: "3"
    - button "Inställningar" [ref=e22] [cursor=pointer]
  - generic [ref=e26]:
    - generic [ref=e27]:
      - generic [ref=e28]:
        - generic [ref=e30]:
          - img "Saga, räven" [ref=e32]
          - button "Bygg meningen!" [ref=e61] [cursor=pointer]
        - img "Djungeln" [ref=e68]
        - generic [ref=e138]:
          - button "Läs upp" [ref=e139] [cursor=pointer]
          - button "Ledtråd" [ref=e144] [cursor=pointer]
          - button "Ångra" [ref=e149] [cursor=pointer]
          - button "Börja om" [ref=e153] [cursor=pointer]
      - generic [ref=e157]:
        - button "Dinosaurien" [ref=e161]
        - button "äter" [ref=e166]
        - button "en" [ref=e171]
        - button "banan" [ref=e176]
        - button "." [ref=e181]
      - radiogroup "Hur mycket hjälp?" [ref=e184]:
        - generic [ref=e185]: "Hjälp:"
        - radio "Pussel" [checked] [ref=e186] [cursor=pointer]:
          - generic [aria-hidden] [ref=e187]: 🧩
        - radio "Fyll i" [ref=e189] [cursor=pointer]:
          - generic [aria-hidden] [ref=e190]: ✏️
        - radio "Stödord" [ref=e192] [cursor=pointer]:
          - generic [aria-hidden] [ref=e193]: 💡
        - radio "Själv" [ref=e195] [cursor=pointer]:
          - generic [aria-hidden] [ref=e196]: 🚀
    - status [ref=e198]:
      - generic [ref=e199]:
        - button "Låter meningen rätt? Lyssna en gång till om du vill." [ref=e201] [cursor=pointer]:
          - generic [ref=e202]: Låter meningen rätt?
          - generic [ref=e203]: Lyssna en gång till om du vill.
        - generic [ref=e204]:
          - button "Lyssna" [ref=e205] [cursor=pointer]
          - button "Jag vill ändra" [ref=e209] [cursor=pointer]
          - button "Ja, kolla!" [active] [ref=e210] [cursor=pointer]
    - status [ref=e213]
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