# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: sentence.spec.ts >> Sentence Builder >> "Min egen mening": every combination is allowed
- Location: e2e/sentence.spec.ts:67:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "Astronauten hoppar på månen."
Error: strict mode violation: getByRole('status') resolved to 2 elements:
    1) <div role="status" aria-live="polite" class="fixed inset-x-0 bottom-0 z-[45]">…</div> aka getByRole('status').filter({ hasText: 'Du är en riktig ordbyggare!' })
    2) <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div> aka locator('#DndLiveRegion-0')

Call log:
  - Expect "toContainText" getByRole('status') with timeout 8000ms
  - waiting for getByRole('status')
    5 × locator resolved to <div role="status" aria-atomic="true" id="DndLiveRegion-0" aria-live="assertive"></div>
      - unexpected value ""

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
          - button "Välj ord och bygg din egen mening! Ett ord från varje färg." [ref=f1e50] [cursor=pointer]
        - img "Månen" [ref=f1e57]
        - button "Läs upp" [ref=f1e158] [cursor=pointer]
      - generic [ref=f1e163]:
        - generic [ref=f1e167]:
          - button "Astronauten" [ref=f1e170]
          - generic [ref=f1e172]: Vem?
        - generic [ref=f1e173]:
          - button "hoppar" [ref=f1e176]
          - generic [ref=f1e178]: Gör vad?
        - generic [ref=f1e179]:
          - button "på månen" [ref=f1e182]
          - generic [ref=f1e184]: Var?
        - button "." [disabled] [ref=f1e188]
      - radiogroup "Hur mycket hjälp?" [ref=f1e191]:
        - generic [ref=f1e192]: "Hjälp:"
        - radio "Pussel" [checked] [ref=f1e193] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e194]: 🧩
        - radio "Fyll i" [ref=f1e196] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e197]: ✏️
        - radio "Stödord" [ref=f1e199] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e200]: 💡
        - radio "Själv" [ref=f1e202] [cursor=pointer]:
          - generic [aria-hidden] [ref=f1e203]: 🚀
    - status [ref=f1e205]:
      - generic [ref=f1e206]:
        - button "Du är en riktig ordbyggare! Astronauten hoppar på månen." [ref=f1e211] [cursor=pointer]:
          - generic [ref=f1e212]: Du är en riktig ordbyggare!
          - generic [ref=f1e213]: Astronauten hoppar på månen.
        - button "Klar!" [active] [ref=f1e216] [cursor=pointer]
    - status [ref=f1e219]
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test'
  2   | import { block, collectErrors, confirmReview, fresh, pressNext, sheet, startRound, tapWords } from './helpers'
  3   | 
  4   | test.describe('Sentence Builder', () => {
  5   |   test.beforeEach(async ({ page }) => fresh(page))
  6   | 
  7   |   test('a correct sentence: listen first, then celebrate', async ({ page }) => {
  8   |     const errors = collectErrors(page)
  9   |     await startRound(page, 'sentences', ['b1'])
  10  |     await tapWords(page, ['Dinosaurien', 'äter', 'en', 'banan', '.'])
  11  |     await confirmReview(page)
  12  |     await expect(sheet(page)).toContainText('Dinosaurien äter en banan.')
  13  |     await pressNext(page)
  14  |     await expect(page.getByText('Du byggde 1 mening!')).toBeVisible()
  15  |     expect(errors).toEqual([])
  16  |   })
  17  | 
  18  |   test('accepts more than one correct answer', async ({ page }) => {
  19  |     await startRound(page, 'sentences', ['b5'])
  20  |     await tapWords(page, ['I', 'havet', 'simmar', 'fisken', '.'])
  21  |     await confirmReview(page)
  22  |     await expect(sheet(page)).toContainText('I havet simmar fisken.')
  23  |   })
  24  | 
  25  |   test('explains word order instead of just saying wrong (V2)', async ({ page }) => {
  26  |     await startRound(page, 'sentences', ['b9'])
  27  |     await tapWords(page, ['grodan', 'Plötsligt', 'hoppar', '.'])
  28  |     await confirmReview(page)
  29  |     await expect(sheet(page)).toContainText('Nästan!')
  30  |     await expect(sheet(page)).toContainText('ord nummer två')
  31  |   })
  32  | 
  33  |   test('explains that small words go before their word', async ({ page }) => {
  34  |     await startRound(page, 'sentences', ['b1'])
  35  |     await tapWords(page, ['Dinosaurien', 'äter', 'banan', 'en', '.'])
  36  |     await confirmReview(page)
  37  |     await expect(sheet(page)).toContainText('står före ordet de hör till')
  38  |   })
  39  | 
  40  |   test('hint ladder: question, then glow, then place', async ({ page }) => {
  41  |     await startRound(page, 'sentences', ['b1'])
  42  |     const hint = page.getByRole('button', { name: 'Ledtråd' }).first()
  43  |     await hint.click()
  44  |     await expect(page.getByText('Vem eller vad handlar meningen om?').first()).toBeVisible()
  45  |     await hint.click()
  46  |     await expect(page.getByText('Det lysande ordet passar').first()).toBeVisible()
  47  |     await hint.click()
  48  |     await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
  49  |   })
  50  | 
  51  |   test('undo and start over', async ({ page }) => {
  52  |     await startRound(page, 'sentences', ['b1'])
  53  |     await tapWords(page, ['Dinosaurien'])
  54  |     await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
  55  |     await page.getByRole('button', { name: 'Ångra' }).first().click()
  56  |     await expect(page.locator('[data-slot="0"]')).not.toContainText('Dinosaurien')
  57  |   })
  58  | 
  59  |   test('capital letters and punctuation exercise', async ({ page }) => {
  60  |     await startRound(page, 'sentences', ['p1'])
  61  |     await tapWords(page, ['?'])
  62  |     await block(page, 'vad – tryck för stor eller liten bokstav').click()
  63  |     await confirmReview(page)
  64  |     await expect(sheet(page)).toContainText('Vad heter du?')
  65  |   })
  66  | 
  67  |   test('"Min egen mening": every combination is allowed', async ({ page }) => {
  68  |     await startRound(page, 'sentences', ['c2'])
  69  |     await tapWords(page, ['Astronauten', 'hoppar', 'på månen'])
> 70  |     await expect(sheet(page)).toContainText('Astronauten hoppar på månen.')
      |                               ^ Error: expect(locator).toContainText(expected) failed
  71  |   })
  72  | 
  73  |   test('switching help level keeps what the child has done', async ({ page }) => {
  74  |     await startRound(page, 'sentences', ['b1'])
  75  |     await tapWords(page, ['Dinosaurien', 'äter'])
  76  |     await page.getByRole('radio', { name: /Stödord/ }).click()
  77  |     await expect(page.locator('#write')).toHaveValue(/Dinosaurien äter/)
  78  |     await page.locator('#write').fill('Dinosaurien äter en banan.')
  79  |     await page.getByRole('button', { name: 'Klar' }).click()
  80  |     await expect(sheet(page)).toContainText('Dinosaurien äter en banan.')
  81  |   })
  82  | 
  83  |   test('first-time ghost hand shows the way, once', async ({ page }) => {
  84  |     await fresh(page, { onboarded: false })
  85  |     await startRound(page, 'sentences', ['b1'])
  86  |     await expect(page.locator('.ghost-hand')).toHaveCount(1, { timeout: 4000 })
  87  |     await tapWords(page, ['Dinosaurien'])
  88  |     await expect(page.locator('.ghost-hand')).toHaveCount(0)
  89  |     await page.reload()
  90  |     await page.waitForTimeout(1600)
  91  |     await expect(page.locator('.ghost-hand')).toHaveCount(0)
  92  |   })
  93  | })
  94  | 
  95  | test('drag and drop with magnetic snap (desktop)', async ({ page, isMobile }) => {
  96  |   test.skip(!!isMobile, 'mouse drag is a desktop interaction; touch uses tap-to-place')
  97  |   await fresh(page)
  98  |   await startRound(page, 'sentences', ['b1'])
  99  |   const src = (await block(page, 'Dinosaurien').boundingBox())!
  100 |   const dst = (await page.locator('[data-slot="0"]').boundingBox())!
  101 |   await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2)
  102 |   await page.mouse.down()
  103 |   await page.mouse.move(src.x + 20, src.y - 10, { steps: 3 })
  104 |   // release a little beside the slot – the magnet should still catch it
  105 |   await page.mouse.move(dst.x + dst.width / 2 + 25, dst.y + dst.height / 2 - 35, { steps: 12 })
  106 |   await page.mouse.up()
  107 |   await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
  108 | })
  109 | 
```