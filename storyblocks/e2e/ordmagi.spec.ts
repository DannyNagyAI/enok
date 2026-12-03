import { expect, test, type Page } from '@playwright/test'
import { collectErrors, fresh } from './helpers'

/** Ordmagi: the child builds a sentence and the picture does what it says. */

const sentence = (p: Page) => p.getByTestId('ww-sentence')
const subject = (p: Page) => p.locator('[data-actor=subject]').filter({ visible: true }).first()
const place = (p: Page) => p.locator('[data-actor=place]').filter({ visible: true }).first()

async function pick(p: Page, tab: string, word: string) {
  await p.getByRole('tab', { name: tab }).click()
  await p.getByRole('button', { name: word, exact: true }).click()
}

async function words(p: Page) {
  return (await sentence(p).innerText()).replace(/\s+/g, ' ').replace(/ \./, '.').trim()
}

test.describe('Ordmagi', () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await page.goto('/#/ordmagi')
    await page.getByRole('radio', { name: 'Fri lek' }).click()
  })

  test('each word changes the sentence and the picture', async ({ page }) => {
    const errors = collectErrors(page)
    await expect.poll(() => words(page)).toBe('Katten sover.')
    await expect(page.locator('svg[role=img][aria-label="Katten sover."]').first()).toBeAttached()

    // Noun: who it is about
    await pick(page, 'Vem?', 'draken')
    await expect.poll(() => words(page)).toBe('Draken sover.')
    await expect(subject(page)).toHaveAttribute('data-sticker', 'dragon')

    // Adjective: "den" appears and the dragon grows
    const before = Number(await subject(page).getAttribute('data-size'))
    await pick(page, 'Hur?', 'stora')
    await expect.poll(() => words(page)).toBe('Den stora draken sover.')
    expect(Number(await subject(page).getAttribute('data-size'))).toBeGreaterThan(before)

    // One size at a time: "lilla" replaces "stora"
    await pick(page, 'Hur?', 'lilla')
    await expect.poll(() => words(page)).toBe('Den lilla draken sover.')
    expect(Number(await subject(page).getAttribute('data-size'))).toBeLessThan(before)

    // Verb, place and world
    await pick(page, 'Gör vad?', 'flyger')
    await pick(page, 'Var?', 'över')
    await pick(page, 'Var?', 'slottet')
    await pick(page, 'Värld?', 'i rymden')
    await expect.poll(() => words(page)).toBe('Den lilla draken flyger över slottet i rymden.')
    await expect(place(page)).toHaveAttribute('data-sticker', 'castle')

    // Saga explains the word class in plain words
    await expect(page.getByText('säger var allt händer').filter({ visible: true }).first()).toBeVisible()

    // Tapping a word in the sentence removes it
    await sentence(page).getByRole('button', { name: /^lilla/ }).click()
    await expect.poll(() => words(page)).toBe('Draken flyger över slottet i rymden.')
    expect(errors).toEqual([])
  })

  test('ett-words get "det", and choosing the place as "who" swaps them', async ({ page }) => {
    await pick(page, 'Var?', 'på')
    await pick(page, 'Var?', 'tårtan')
    await expect.poll(() => words(page)).toBe('Katten sover på tårtan.')
    await pick(page, 'Vem?', 'tårtan')
    await expect.poll(() => words(page)).toBe('Tårtan sover på katten.')
    await pick(page, 'Vem?', 'paketet')
    await pick(page, 'Hur?', 'röda')
    await expect.poll(() => words(page)).toBe('Det röda paketet sover på katten.')
  })
})

test('a mission is solved by building the sentence it asks for', async ({ page }) => {
  await fresh(page)
  await page.goto('/#/ordmagi')
  await expect(page.getByTestId('ww-mission')).toContainText('Få katten att hoppa.')
  await pick(page, 'Gör vad?', 'hoppar')
  const sheet = page.locator('[role=status][aria-live=polite]')
  await expect(sheet).toContainText('Du fick det att hända!', { timeout: 5000 })
  await sheet.getByRole('button', { name: /Nästa uppdrag/ }).click({ force: true })
  await expect(page.getByTestId('ww-mission')).toContainText('Få draken att flyga.')
  // Progress is remembered
  await page.reload()
  await expect(page.getByTestId('ww-mission')).toContainText('Få draken att flyga.')
})

test('the landing page has a playable Ordmagi', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  await page.goto('/landing.html')
  const demo = page.getByTestId('landing-ordmagi')
  await demo.scrollIntoViewIfNeeded()
  await demo.getByRole('tab', { name: 'Hur?' }).click()
  await demo.getByRole('button', { name: 'stora', exact: true }).click()
  await expect(demo.getByTestId('ww-sentence')).toContainText('stora')
})
