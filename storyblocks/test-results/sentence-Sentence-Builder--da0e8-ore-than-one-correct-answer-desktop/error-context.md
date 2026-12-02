# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sentence.spec.ts >> Sentence Builder >> accepts more than one correct answer
- Location: e2e/sentence.spec.ts:18:3

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for locator('[role=button][aria-label="I"]').last()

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
          - button "Bygg meningen!" [ref=f1e55] [cursor=pointer]
        - img "Havet" [ref=f1e62]
        - generic [ref=f1e114]:
          - button "Läs upp" [ref=f1e115] [cursor=pointer]
          - button "Ledtråd" [ref=f1e120] [cursor=pointer]
          - button "Ångra" [disabled]
          - button "Börja om" [ref=f1e125] [cursor=pointer]
      - generic [ref=f1e142]:
        - button "havet" [ref=f1e144]
        - button "simmar" [ref=f1e147]
        - button "." [ref=f1e150]
        - button "i" [ref=f1e153]
        - button "Fisken" [ref=f1e156]
      - radiogroup "Hur mycket hjälp?" [ref=f1e159]:
        - generic [ref=f1e160]: "Hjälp:"
        - radio "Pussel" [checked] [ref=f1e161] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e162]: 🧩
        - radio "Fyll i" [ref=f1e164] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e165]: ✏️
        - radio "Stödord" [ref=f1e167] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e168]: 💡
        - radio "Själv" [ref=f1e170] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e171]: 🚀
    - status [ref=f1e173]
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
> 27 |     await block(page, w).click()
     |                          ^ Error: locator.click: Test timeout of 60000ms exceeded.
  28 |     await page.waitForTimeout(120)
  29 |   }
  30 | }
  31 | 
  32 | /** The bottom feedback sheet. */
  33 | export const sheet = (page: Page) => page.getByRole('status')
  34 | 
  35 | export async function confirmReview(page: Page) {
  36 |   await expect(sheet(page)).toContainText('Låter meningen rätt?')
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