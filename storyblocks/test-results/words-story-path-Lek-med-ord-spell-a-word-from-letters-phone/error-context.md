# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: words-story-path.spec.ts >> Lek med ord >> spell a word from letters
- Location: e2e/words-story-path.spec.ts:7:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "Katt"
Error: strict mode violation: getByRole('status') resolved to 2 elements:
    1) <div role="status" aria-live="polite" class="fixed inset-x-0 bottom-0 z-[45]">…</div> aka getByRole('status').filter({ hasText: 'Du är en riktig ordbyggare!' })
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
        - generic [ref=f1e22]:
          - img "Saga, räven" [ref=f1e24]
          - button "Pussla ihop ordet!" [ref=f1e48] [cursor=pointer]
        - img "katt" [ref=f1e55]
      - generic [ref=f1e82]:
        - button "k" [ref=f1e86]
        - button "a" [ref=f1e91]
        - button "t" [ref=f1e96]
        - button "t" [ref=f1e101]
      - button "Lyssna" [ref=f1e106] [cursor=pointer]
    - status [ref=f1e110]:
      - generic [ref=f1e111]:
        - button "Du är en riktig ordbyggare! Katt" [ref=f1e113] [cursor=pointer]:
          - generic [ref=f1e114]: Du är en riktig ordbyggare!
          - generic [ref=f1e115]: Katt
        - button "Nästa" [active] [ref=f1e118] [cursor=pointer]
    - status [ref=f1e121]
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test'
  2   | import { block, collectErrors, confirmReview, fresh, pressNext, sheet, startRound, tapWords } from './helpers'
  3   | 
  4   | test.describe('Lek med ord', () => {
  5   |   test.beforeEach(async ({ page }) => fresh(page))
  6   | 
  7   |   test('spell a word from letters', async ({ page }) => {
  8   |     await startRound(page, 'words', ['ws1'])
  9   |     await tapWords(page, ['k', 'a', 't', 't'])
> 10  |     await expect(sheet(page)).toContainText('Katt')
      |                               ^ Error: expect(locator).toContainText(expected) failed
  11  |   })
  12  | 
  13  |   test('missing letter gives a gentle hint on a wrong letter', async ({ page }) => {
  14  |     await startRound(page, 'words', ['wm1'])
  15  |     await tapWords(page, ['i'])
  16  |     await expect(page.getByText('Nästan!').first()).toBeVisible()
  17  |   })
  18  | 
  19  |   test('match words to pictures by tapping', async ({ page }) => {
  20  |     await startRound(page, 'words', ['wa1'])
  21  |     for (const [w, pic] of [
  22  |       ['katt', 'katt'],
  23  |       ['hund', 'hund'],
  24  |       ['fisk', 'fisk'],
  25  |     ]) {
  26  |       await page.locator(`[role=button][aria-label="${w}"]`).click()
  27  |       await page.locator('button[aria-label="Bild"]').filter({ has: page.locator(`svg[aria-label="${pic}"]`) }).click()
  28  |     }
  29  |     await expect(sheet(page)).toBeVisible()
  30  |   })
  31  | 
  32  |   test('rhyme: pick the word that sounds alike', async ({ page }) => {
  33  |     await startRound(page, 'words', ['wr1'])
  34  |     await page.getByRole('button', { name: 'hatt', exact: true }).click()
  35  |     await expect(sheet(page)).toContainText('rimmar')
  36  |   })
  37  | })
  38  | 
  39  | test.describe('Skapa en saga → Min bok', () => {
  40  |   test('make a three-scene book, read it and see it on the shelf', async ({ page }) => {
  41  |     const errors = collectErrors(page)
  42  |     await fresh(page)
  43  |     await page.goto('/#/saga')
  44  |     await page.getByText('Rymden', { exact: true }).click()
  45  |     await page.getByText('3 scener').click()
  46  |     await page.getByRole('button', { name: 'Lägg till raket', exact: true }).first().click()
  47  |     await page.getByRole('button', { name: 'Lägg till Det var en gång', exact: true }).first().click()
  48  |     await page.getByRole('button', { name: 'Lägg till en raket', exact: true }).first().click()
  49  |     await page.getByRole('button', { name: 'Lägg till .', exact: true }).first().click()
  50  |     await page.getByRole('button', { name: /Nästa scen/ }).click()
  51  |     await page.getByRole('button', { name: /Nästa scen/ }).click()
  52  |     await page.getByRole('button', { name: /Gör min bok/ }).click()
  53  |     await page.getByText('Resan till månen').click({ timeout: 10_000 })
  54  |     await page.getByRole('button', { name: /Spara min bok/ }).click()
  55  |     await expect(page.getByRole('heading', { name: 'Resan till månen' }).or(page.getByText('Resan till månen').first())).toBeVisible()
  56  |     await page.getByRole('button', { name: 'Nästa sida' }).click()
  57  |     await expect(page.getByText('Det var en gång en raket.')).toBeVisible()
  58  |     await page.goto('/#/bocker')
  59  |     await expect(page.getByRole('button', { name: 'Öppna Resan till månen' })).toBeVisible()
  60  |     expect(errors).toEqual([])
  61  |   })
  62  | 
  63  |   test('the book downloads as a PDF', async ({ page, isMobile }) => {
  64  |     test.skip(!!isMobile, 'covered on desktop')
  65  |     await fresh(page)
  66  |     await page.evaluate(() =>
  67  |       localStorage.setItem(
  68  |         'storyblocks:books',
  69  |         JSON.stringify([
  70  |           {
  71  |             id: 'demo1',
  72  |             title: 'Testboken',
  73  |             author: 'Test',
  74  |             theme: 'space',
  75  |             cover: { color: '#2a64d0', sticker: 'rocket', pattern: 'stars' },
  76  |             createdAt: 1,
  77  |             updatedAt: 1,
  78  |             pages: [{ scene: { bg: 'moon', actors: [{ s: 'rocket', x: 400, y: 300, size: 180, key: 'k' }] }, text: 'Raketen landar på månen.' }],
  79  |           },
  80  |         ]),
  81  |       ),
  82  |     )
  83  |     await page.goto('/#/bok/demo1')
  84  |     await page.getByRole('button', { name: 'Skriv ut / PDF' }).click()
  85  |     const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Ladda ner PDF/ }).first().click()])
  86  |     expect(dl.suggestedFilename()).toMatch(/\.pdf$/)
  87  |     const path = await dl.path()
  88  |     const { readFileSync } = await import('node:fs')
  89  |     expect(readFileSync(path).subarray(0, 4).toString()).toBe('%PDF')
  90  |   })
  91  | })
  92  | 
  93  | test.describe('Äventyrsstigen', () => {
  94  |   test('finish the first stone and the next one opens', async ({ page }) => {
  95  |     await fresh(page)
  96  |     await page.goto('/#/')
  97  |     await page.getByRole('button', { name: /Börja/ }).first().click()
  98  |     const answers = [
  99  |       ['Dinosaurien', 'äter', 'en', 'banan', '.'],
  100 |       ['Hunden', 'springer', 'efter', 'bollen', '.'],
  101 |       ['Fisken', 'simmar', 'i', 'havet', '.'],
  102 |     ]
  103 |     for (const a of answers) {
  104 |       await tapWords(page, a)
  105 |       await confirmReview(page)
  106 |       await pressNext(page)
  107 |     }
  108 |     await page.getByRole('button', { name: /Vidare på stigen/ }).click()
  109 |     await expect(page.locator('[aria-label="Första meningarna, klar"]')).toBeVisible()
  110 |     await expect(page.locator('[aria-label="Pussla ord, nästa"]')).toBeVisible()
```