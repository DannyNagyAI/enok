import { expect, test } from '@playwright/test'
import { collectErrors, fresh, startRound } from './helpers'

const ROUTES: [string, RegExp | string][] = [
  ['', /Play with words/],
  ['stig', 'Äventyrsstigen'],
  ['meningar', 'Bygg meningar'],
  ['ord', 'Lek med ord'],
  ['saga', 'Skapa en saga'],
  ['bocker', 'Mina böcker'],
  ['hemligheter', 'Författarhemligheter'],
  ['hemligheter/lindgren', 'Börja med ett tokigt namn'],
  ['larare', 'För lärare'],
  ['ordmagi', /Ordmagi/],
]

test.describe('every screen loads cleanly', () => {
  for (const [route, heading] of ROUTES) {
    test(`#/${route || 'home'}`, async ({ page }) => {
      const errors = collectErrors(page)
      await fresh(page)
      await page.goto(`/#/${route}`)
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible()
      // No sideways scrolling on any device
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, 'horizontal overflow').toBeLessThanOrEqual(1)
      expect(errors).toEqual([])
    })
  }

  test('a sentence round and a word round render', async ({ page }) => {
    const errors = collectErrors(page)
    await fresh(page)
    await startRound(page, 'sentences', ['b1'])
    await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible()
    await startRound(page, 'words', ['ws1'])
    await expect(page.getByText('Pussla ihop ordet!').filter({ visible: true }).first()).toBeVisible()
    expect(errors).toEqual([])
  })
})
