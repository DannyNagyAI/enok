# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: a11y.spec.ts >> accessibility: skapa en saga
- Location: e2e/a11y.spec.ts:23:3

# Error details

```
Error: color-contrast (serious): Elements must meet minimum color contrast ratio thresholds → .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(1) > .px-2.pb-1.pt-3 | .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(3) > .px-2.pb-1.pt-3 | .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(4) > .px-2.pb-1.pt-3

expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 3

- Array []
+ Array [
+   "color-contrast (serious): Elements must meet minimum color contrast ratio thresholds → .rounded-\\[30px\\].p-2\\.5.shadow-\\[var\\(--shadow-card\\)\\]:nth-child(1) > .px-2.pb-1.pt-3 | .rounded-\\[30px\\].p-2\\.5.shadow-\\[var\\(--shadow-card\\)\\]:nth-child(3) > .px-2.pb-1.pt-3 | .rounded-\\[30px\\].p-2\\.5.shadow-\\[var\\(--shadow-card\\)\\]:nth-child(4) > .px-2.pb-1.pt-3",
+ ]
```

# Page snapshot

```yaml
- generic [ref=e5]:
  - banner [ref=e6]:
    - button "Tillbaka" [ref=e7] [cursor=pointer]
    - heading "Skapa en saga" [level=1] [ref=e10]
    - button "Inställningar" [ref=e12] [cursor=pointer]
  - main [ref=e16]:
    - generic [ref=e17]:
      - generic [ref=e19]:
        - img "Saga, räven" [ref=e21]
        - button "Vad ska din saga handla om?" [ref=e50] [cursor=pointer]
      - generic [ref=e55]:
        - button "Djungeln ⭐ Äventyr Dinosaurier" [ref=e56] [cursor=pointer]:
          - generic [ref=e57]:
            - img "Djungeln" [ref=e58]
            - generic [ref=e116]: ⭐ Äventyr
          - generic [ref=e117]: Dinosaurier
        - button "Rymden ⭐ Äventyr Rymden" [ref=e118] [cursor=pointer]:
          - generic [ref=e119]:
            - img "Rymden" [ref=e120]
            - generic [ref=e210]: ⭐ Äventyr
          - generic [ref=e211]: Rymden
        - button "Fotbollsplanen Fotboll" [ref=e212] [cursor=pointer]:
          - img "Fotbollsplanen" [ref=e214]
          - generic [ref=e276]: Fotboll
        - button "Ängen Djur" [ref=e277] [cursor=pointer]:
          - img "Ängen" [ref=e279]
          - generic [ref=e337]: Djur
        - button "Sagolandet ⭐ Äventyr Magiska världar" [ref=e338] [cursor=pointer]:
          - generic [ref=e339]:
            - img "Sagolandet" [ref=e340]
            - generic [ref=e401]: ⭐ Äventyr
          - generic [ref=e402]: Magiska världar
        - button "Robotverkstaden Robotar" [ref=e403] [cursor=pointer]:
          - img "Robotverkstaden" [ref=e405]
          - generic [ref=e444]: Robotar
```

# Test source

```ts
  1  | import AxeBuilder from '@axe-core/playwright'
  2  | import { expect, test } from '@playwright/test'
  3  | import { fresh, startRound } from './helpers'
  4  | 
  5  | /**
  6  |  * Automated accessibility audit (WCAG 2.1 A/AA rules) on every main screen.
  7  |  * Fails on "serious" and "critical" problems.
  8  |  */
  9  | const SCREENS: [string, (p: import('@playwright/test').Page) => Promise<void>][] = [
  10 |   ['startsida', async (p) => void (await p.goto('/#/'))],
  11 |   ['stigen', async (p) => void (await p.goto('/#/stig'))],
  12 |   ['bygg meningar', async (p) => void (await p.goto('/#/meningar'))],
  13 |   ['lek med ord', async (p) => void (await p.goto('/#/ord'))],
  14 |   ['meningsövning', async (p) => startRound(p, 'sentences', ['b1'])],
  15 |   ['ordövning', async (p) => startRound(p, 'words', ['ws1'])],
  16 |   ['skapa en saga', async (p) => void (await p.goto('/#/saga'))],
  17 |   ['mina böcker', async (p) => void (await p.goto('/#/bocker'))],
  18 |   ['författarhemligheter', async (p) => void (await p.goto('/#/hemligheter'))],
  19 |   ['för lärare', async (p) => void (await p.goto('/#/larare'))],
  20 | ]
  21 | 
  22 | for (const [name, open] of SCREENS) {
  23 |   test(`accessibility: ${name}`, async ({ page }, info) => {
  24 |     test.skip(info.project.name !== 'desktop', 'run once')
  25 |     await fresh(page)
  26 |     await open(page)
  27 |     await page.waitForTimeout(1200)
  28 |     const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  29 |     const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  30 |     const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
> 31 |     expect(report, report.join('\n')).toEqual([])
     |                                       ^ Error: color-contrast (serious): Elements must meet minimum color contrast ratio thresholds → .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(1) > .px-2.pb-1.pt-3 | .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(3) > .px-2.pb-1.pt-3 | .rounded-\[30px\].p-2\.5.shadow-\[var\(--shadow-card\)\]:nth-child(4) > .px-2.pb-1.pt-3
  32 |   })
  33 | }
  34 | 
  35 | test('accessibility: landing page', async ({ page }, info) => {
  36 |   test.skip(info.project.name !== 'desktop', 'run once')
  37 |   await page.goto('/landing.html')
  38 |   await page.waitForTimeout(1200)
  39 |   const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  40 |   const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  41 |   const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  42 |   expect(report, report.join('\n')).toEqual([])
  43 | })
  44 | 
```