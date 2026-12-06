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

  // Bildgåtan can be solved right on the landing page
  await page.getByRole('button', { name: /Bildgåtan/ }).click()
  const riddle = demo.getByRole('img', { name: /^Gåtan/ }).first()
  const answer = JSON.parse((await riddle.getAttribute('data-words')) ?? '[]') as [string, string][]
  const tabFor: Record<string, string> = { subject: 'Vem?', adj: 'Hur?', verb: 'Gör vad?', prep: 'Var?', place: 'Var?', world: 'Värld?' }
  for (const [role, word] of answer) {
    await demo.getByRole('tab', { name: tabFor[role] }).click()
    const btn = demo.getByRole('button', { name: word, exact: true })
    if ((await btn.getAttribute('aria-pressed')) !== 'true') await btn.click()
  }
  await expect(demo.getByRole('status')).toContainText('Bilderna är likadana')
  await demo.getByRole('button', { name: /En gåta till/ }).click()
  await expect(demo.getByRole('status')).toHaveCount(0)

  // The demo switches language – same picture, new words
  await demo.getByRole('radio', { name: /Fri lek/ }).click()
  await demo.getByRole('radio', { name: /English/ }).click()
  await expect(demo.getByTestId('ww-sentence')).toContainText('The')
  await demo.getByRole('radio', { name: /Svenska/ }).click()

  // …and a ready-made Ordfilm can be played
  await demo.getByRole('radio', { name: /Ordfilm/ }).click()
  await demo.getByRole('button', { name: /Spela filmen/ }).click()
  await expect(page.getByRole('dialog', { name: 'Ordfilm' }).getByText('Min ordfilm')).toBeVisible()
})

test('Bildgåtan: copying the picture with words solves the riddle', async ({ page }) => {
  await fresh(page)
  await page.goto('/#/ordmagi')
  await page.getByRole('radio', { name: 'Bildgåta' }).click()
  const riddle = page.getByRole('img', { name: /^Gåtan/ }).filter({ visible: true }).first()
  // The picture does not give the answer away to screen readers
  await expect(riddle).toHaveAttribute('aria-label', 'Gåtan: en bild som du ska beskriva med ord')
  const words = JSON.parse((await riddle.getAttribute('data-words')) ?? '[]') as [string, string][]
  const tabFor: Record<string, string> = { subject: 'Vem?', adj: 'Hur?', verb: 'Gör vad?', prep: 'Var?', place: 'Var?', world: 'Värld?' }
  for (const [role, word] of words) {
    await page.getByRole('tab', { name: tabFor[role] }).click()
    const btn = page.getByRole('button', { name: word, exact: true })
    if ((await btn.getAttribute('aria-pressed')) !== 'true') await btn.click()
  }
  const sheet = page.locator('[role=status][aria-live=polite]')
  await expect(sheet).toContainText('Bilderna är likadana!', { timeout: 5000 })
  const nextBtn = sheet.getByRole('button', { name: /Nästa gåta/ })
  await expect(nextBtn).toBeInViewport()
  await nextBtn.click()
  await expect(page.getByText('Gåta 2')).toBeVisible()
})

test('Ordfilm: scenes become a film and the film becomes a book', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once – the film takes ~20 s')
  test.setTimeout(90_000)
  await fresh(page)
  await page.goto('/#/ordmagi')
  await page.getByRole('radio', { name: 'Ordfilm' }).click()
  await pick(page, 'Vem?', 'draken')
  // The middle starts as a copy of the beginning – change one word and the story moves on
  await page.getByRole('button', { name: /Nästa: Mitten/ }).click()
  await expect.poll(() => words(page)).toBe('Draken sover.')
  await pick(page, 'Gör vad?', 'flyger')
  await expect(page.getByRole('button', { name: /Mitten\s*:\s*Draken flyger\./ })).toBeVisible()

  await page.getByRole('button', { name: /Spela filmen/ }).click()
  const film = page.getByRole('dialog', { name: 'Ordfilm' })
  await expect(film.getByText('Min ordfilm')).toBeVisible()
  await expect(film.getByTestId('film-subtitle')).toContainText('sover', { timeout: 10_000 })
  await expect(film.getByTestId('film-subtitle')).toContainText('flyger', { timeout: 20_000 })
  await expect(film.getByText('Slut')).toBeVisible({ timeout: 25_000 })

  await film.getByRole('button', { name: /Spara som bok/ }).click()
  await expect(page).toHaveURL(/#\/bok\//)
  await expect(page.getByText('Draken sover.').first()).toBeVisible()
})

test('Ordmagi shows the way: the right word group breathes, and Ledtråd goes question → glow → place', async ({ page }) => {
  await fresh(page)
  await page.goto('/#/ordmagi')
  await expect(page.getByTestId('ww-mission')).toContainText('Få katten att hoppa.')
  // Start on another tab so we can see the hint move the child to the right one
  await page.getByRole('tab', { name: 'Vem?' }).click()
  await expect(page.getByRole('tab', { name: 'Gör vad?' })).toHaveAttribute('data-next', 'true')

  const hint = page.getByRole('button', { name: 'Ledtråd' })
  await hint.click()
  await expect(page.getByText('Vad gör katten?').filter({ visible: true }).first()).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Gör vad?' })).toHaveAttribute('aria-selected', 'true')
  await hint.click()
  await expect(page.getByText('Titta – ordet som lyser!').filter({ visible: true }).first()).toBeVisible()
  await hint.click()
  await expect.poll(() => words(page)).toBe('Katten hoppar.')
  await expect(page.locator('[role=status][aria-live=polite]')).toContainText('Du fick det att hända!', { timeout: 5000 })
})

test('Ordfilm asks before it throws the film away', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  await fresh(page)
  await page.goto('/#/ordmagi')
  await page.getByRole('radio', { name: 'Ordfilm' }).click()
  await expect(page.getByTestId('film-prompt')).toContainText('Vem handlar filmen om?')
  await pick(page, 'Vem?', 'draken')
  await page.getByRole('button', { name: 'Börja om filmen' }).click()
  await page.getByRole('button', { name: 'Nej, behåll' }).click()
  await expect.poll(() => words(page)).toBe('Draken sover.')
  await page.getByRole('button', { name: 'Börja om filmen' }).click()
  await page.getByRole('button', { name: 'Ja, börja om' }).click()
  await expect.poll(() => words(page)).toBe('Katten sover.')
})

test('Ordmagi speaks Swedish, Norwegian and English – the picture stays, only the words change', async ({ page }) => {
  await fresh(page)
  await page.goto('/#/ordmagi')
  await page.getByRole('radio', { name: 'Fri lek' }).click()
  await pick(page, 'Vem?', 'draken')
  await pick(page, 'Hur?', 'stora')
  await pick(page, 'Gör vad?', 'flyger')
  await pick(page, 'Var?', 'över')
  await pick(page, 'Var?', 'slottet')
  await expect.poll(() => words(page)).toBe('Den stora draken flyger över slottet.')

  await page.getByRole('radio', { name: /Norsk/ }).click()
  await expect.poll(() => words(page)).toBe('Den store dragen flyr over slottet.')
  await expect(page.getByRole('tab', { name: 'Hvem?' })).toBeVisible()
  await expect(subject(page)).toHaveAttribute('data-sticker', 'dragon')

  await page.getByRole('radio', { name: /English/ }).click()
  await expect.poll(() => words(page)).toBe('The big dragon flies over the castle.')
  await expect(subject(page)).toHaveAttribute('data-sticker', 'dragon')
  await expect(place(page)).toHaveAttribute('data-sticker', 'castle')
  // Playing in English works like in Swedish
  await pick(page, 'Does what?', 'swims')
  await expect.poll(() => words(page)).toBe('The big dragon swims over the castle.')

  // The language is remembered, and the missions follow it
  await page.reload()
  await page.getByRole('radio', { name: 'Missions' }).click()
  await expect(page.getByTestId('ww-mission')).toContainText('Make the cat jump.')
  await page.getByRole('radio', { name: /Svenska/ }).click()
  await expect(page.getByTestId('ww-mission')).toContainText('Få katten att hoppa.')
})
