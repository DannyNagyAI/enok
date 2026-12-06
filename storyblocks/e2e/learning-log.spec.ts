import { expect, test } from '@playwright/test'
import { fresh } from './helpers'

/** Lärlogg: finished tasks are measured on the device, shown to the teacher, exported without names. */
test('the Lärlogg shows growth and exports numbers only', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  await fresh(page)
  // Two weeks of sentences: short with lots of support, then longer and more on their own
  await page.evaluate(() => {
    const day = 86400000
    const t0 = Date.UTC(2026, 9, 5, 9)
    const log = [
      { t: t0, a: 'sentence', words: 3, level: 1, hints: 2, tries: 1, text: 'Katten sover.' },
      { t: t0 + day, a: 'sentence', words: 4, level: 1, hints: 1, tries: 0, text: 'Hunden springer i parken.' },
      { t: t0 + 14 * day, a: 'sentence', words: 7, level: 3, hints: 0, tries: 0, text: 'Den lilla draken flyger över det stora slottet.' },
      { t: t0 + 15 * day, a: 'ordmagi-riddle', words: 4, level: 2, hints: 0, tries: 0 },
    ]
    localStorage.setItem('storyblocks:metrics:log', JSON.stringify(log))
  })
  await page.goto('/#/larare')
  await page.reload()
  await page.getByRole('button', { name: 'Håll inne' }).focus()
  await page.keyboard.press('Enter')
  const card = page.getByTestId('learning-log')
  await expect(card).toContainText('”Katten sover.”')
  await expect(card).toContainText('”Den lilla draken flyger över det stora slottet.”')
  await expect(card.getByRole('row')).toHaveCount(3) // header + two weeks
  await expect(card.getByRole('row').nth(1)).toContainText('3,5')
  await expect(card.getByRole('row').nth(2)).toContainText('100 %')

  const [download] = await Promise.all([page.waitForEvent('download'), card.getByRole('button', { name: /Ladda ner anonymt/ }).click()])
  const csv = await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8'))
  expect(csv.split('\n')[0]).toBe('kod,vecka,aktivitet,ord,niva,ledtradar,forsok')
  expect(csv).not.toContain('Katten') // no sentences, no names
  expect(csv.trim().split('\n')).toHaveLength(5)
})

test('a finished Ordmagi mission is written to the Lärlogg', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  await fresh(page)
  await page.goto('/#/ordmagi')
  await page.getByRole('radio', { name: 'Uppdrag' }).click()
  await page.getByRole('tab', { name: 'Gör vad?' }).click()
  await page.getByRole('button', { name: 'hoppar', exact: true }).click()
  await expect(page.locator('[role=status][aria-live=polite]')).toContainText('Du fick det att hända!', { timeout: 5000 })
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('storyblocks:metrics:log') ?? '[]'))
  expect(log).toHaveLength(1)
  expect(log[0]).toMatchObject({ a: 'ordmagi-mission', words: 2, hints: 0 })
})
