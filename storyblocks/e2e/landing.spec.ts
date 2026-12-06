import { expect, test } from '@playwright/test'
import { collectErrors, confirmReview, pressNext, sheet, tapWords } from './helpers'

test.describe('Landing page', () => {
  test('loads, and the real Sentence Builder in the hero is playable', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/landing.html')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Här bygger barn meningar')
    await tapWords(page, ['Raketen', 'flyger', 'till', 'månen', '.'])
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'Raketen flyger till månen.' }).first()).toBeVisible()
    await pressNext(page, /En till/)
    await expect(page.getByText('Slå ihop de två meningarna till en!').filter({ visible: true }).first()).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })

  test('the pilot form needs consent before it can be sent', async ({ page }) => {
    await page.goto('/landing.html#pilot')
    await page.fill('#p-name', 'Test Testsson')
    await page.fill('#p-email', 'test@skola.se')
    await page.fill('#p-school', 'Testskolan')
    await page.fill('#p-municipality', 'Lund')
    const send = page.getByRole('button', { name: 'Anmäl vår klass' })
    await expect(send).toBeDisabled()
    await page.check('#p-consent')
    await expect(send).toBeEnabled()
  })

  test('hero: on a 1280×720 laptop the button and the playable demo are in the first screen', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'laptop size')
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/landing.html')
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => ({
      cta: document.querySelector('a[href="#pilot"].rounded-2xl')!.getBoundingClientRect().bottom,
      tray: Math.max(...[...document.querySelectorAll('[data-bid]')].map((e) => e.getBoundingClientRect().bottom)),
      vh: window.innerHeight,
    }))
    expect(r.cta).toBeLessThanOrEqual(r.vh)
    expect(r.tray).toBeLessThanOrEqual(r.vh)
  })
})
