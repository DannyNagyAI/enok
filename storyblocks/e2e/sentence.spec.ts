import { expect, test } from '@playwright/test'
import { block, collectErrors, confirmReview, fresh, pressNext, sheet, startRound, tapWords } from './helpers'

test.describe('Sentence Builder', () => {
  test.beforeEach(async ({ page }) => fresh(page))

  test('a correct sentence: listen first, then celebrate', async ({ page }) => {
    const errors = collectErrors(page)
    await startRound(page, 'sentences', ['b1'])
    await tapWords(page, ['Dinosaurien', 'äter', 'en', 'banan', '.'])
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'Dinosaurien äter en banan.' }).first()).toBeVisible()
    await pressNext(page)
    await expect(page.getByText('Du byggde 1 mening!')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('accepts more than one correct answer', async ({ page }) => {
    await startRound(page, 'sentences', ['b5'])
    await tapWords(page, ['i', 'havet', 'simmar', 'Fisken', '.'])
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'I havet simmar fisken.' }).first()).toBeVisible()
  })

  test('explains word order instead of just saying wrong (V2)', async ({ page }) => {
    await startRound(page, 'sentences', ['b9'])
    await tapWords(page, ['grodan', 'Plötsligt', 'hoppar', '.'])
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'Nästan!' }).first()).toBeVisible()
    await expect(sheet(page).filter({ hasText: 'ord nummer två' }).first()).toBeVisible()
  })

  test('explains that small words go before their word', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await tapWords(page, ['Dinosaurien', 'äter', 'banan', 'en', '.'])
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'står före ordet de hör till' }).first()).toBeVisible()
  })

  test('hint ladder: question, then glow, then place', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    const hint = page.getByRole('button', { name: 'Ledtråd' }).filter({ visible: true }).first()
    await hint.click()
    await expect(page.getByText('Vem eller vad handlar meningen om?').filter({ visible: true }).first()).toBeVisible()
    await hint.click()
    await expect(page.getByText('Det lysande ordet passar').filter({ visible: true }).first()).toBeVisible()
    await hint.click()
    await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
  })

  test('undo and start over', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await tapWords(page, ['Dinosaurien'])
    await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
    await page.getByRole('button', { name: 'Ångra' }).filter({ visible: true }).first().click()
    await expect(page.locator('[data-slot="0"]')).not.toContainText('Dinosaurien')
  })

  test('capital letters and punctuation exercise', async ({ page }) => {
    await startRound(page, 'sentences', ['p1'])
    await tapWords(page, ['?'])
    await block(page, 'vad – tryck för stor eller liten bokstav').click()
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'Vad heter du?' }).first()).toBeVisible()
  })

  test('"Min egen mening": every combination is allowed', async ({ page }) => {
    await startRound(page, 'sentences', ['c2'])
    await tapWords(page, ['Astronauten', 'hoppar', 'på månen'])
    await expect(sheet(page).filter({ hasText: 'Astronauten hoppar på månen.' }).first()).toBeVisible()
  })

  test('switching help level keeps what the child has done', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await tapWords(page, ['Dinosaurien', 'äter'])
    await page.getByRole('radio', { name: /Stödord/ }).click()
    await expect(page.locator('#write')).toHaveValue(/Dinosaurien äter/)
    await page.locator('#write').fill('Dinosaurien äter en banan.')
    await page.getByRole('button', { name: 'Klar' }).click()
    await expect(sheet(page).filter({ hasText: 'Dinosaurien äter en banan.' }).first()).toBeVisible()
  })

  test('writing: a misspelled word gets a gentle nudge, own words are fine', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await page.getByRole('radio', { name: /Stödord/ }).click()
    await page.locator('#write').fill('Dinosaurien äterr en banan.')
    await page.getByRole('button', { name: 'Klar' }).click()
    await expect(page.getByText(/Menar du "äter"/).locator("visible=true").first()).toBeVisible()
    await expect(sheet(page)).toHaveCount(0)
    await page.getByRole('button', { name: /Byt till äter/ }).click()
    await expect(page.locator('#write')).toHaveValue('Dinosaurien äter en banan.')
    await page.getByRole('button', { name: 'Klar' }).click()
    await expect(sheet(page).filter({ hasText: 'Dinosaurien äter en banan.' }).first()).toBeVisible()
  })

  test('first-time ghost hand shows the way, once', async ({ page }) => {
    await fresh(page, { onboarded: false })
    await startRound(page, 'sentences', ['b1'])
    await expect(page.locator('.ghost-hand')).toHaveCount(1, { timeout: 4000 })
    await tapWords(page, ['Dinosaurien'])
    await expect(page.locator('.ghost-hand')).toHaveCount(0)
    await page.reload()
    await page.waitForTimeout(1600)
    await expect(page.locator('.ghost-hand')).toHaveCount(0)
  })
})

test('drag and drop with magnetic snap (desktop)', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'mouse drag is a desktop interaction; touch uses tap-to-place')
  await fresh(page)
  await startRound(page, 'sentences', ['b1'])
  const src = (await block(page, 'Dinosaurien').boundingBox())!
  const dst = (await page.locator('[data-slot="0"]').boundingBox())!
  await page.mouse.move(src.x + src.width / 2, src.y + src.height / 2)
  await page.mouse.down()
  await page.mouse.move(src.x + 20, src.y - 10, { steps: 3 })
  // release a little beside the slot – the magnet should still catch it
  await page.mouse.move(dst.x + dst.width / 2 + 25, dst.y + dst.height / 2 - 35, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('[data-slot="0"]')).toContainText('Dinosaurien')
})
