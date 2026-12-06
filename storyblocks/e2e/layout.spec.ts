import { expect, test } from '@playwright/test'
import { fresh, startRound } from './helpers'

/** On every device the picture, the sentence line and the word tray fit without scrolling. */
test('sentence exercise fits the screen', async ({ page }) => {
  await fresh(page)
  await startRound(page, 'sentences', ['b7'])
  await page.waitForTimeout(800)
  const bottom = await page.evaluate(() =>
    Math.max(...[...document.querySelectorAll('[data-bid]')].filter((e) => !e.closest('.paper-card')).map((e) => e.getBoundingClientRect().bottom)),
  )
  const vh = await page.evaluate(() => window.innerHeight)
  expect(bottom).toBeLessThanOrEqual(vh)
})

test('word exercise fits the screen', async ({ page }) => {
  await fresh(page)
  await startRound(page, 'words', ['ws4'])
  await page.waitForTimeout(800)
  const bottom = await page.evaluate(() => Math.max(...[...document.querySelectorAll('[aria-roledescription=draggable]')].map((e) => e.getBoundingClientRect().bottom)))
  const vh = await page.evaluate(() => window.innerHeight)
  expect(bottom).toBeLessThanOrEqual(vh)
})

test('word blocks are big enough to tap (≥ 44 px)', async ({ page }) => {
  await fresh(page)
  await startRound(page, 'sentences', ['b1'])
  const sizes = await page.evaluate(() => [...document.querySelectorAll('[data-bid] > div')].map((e) => e.getBoundingClientRect().height))
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44)
})

test('home: the path button (Börja/Fortsätt) is in the first screen', async ({ page }) => {
  await fresh(page)
  await page.goto('/#/')
  await page.waitForTimeout(800)
  const btn = page.getByRole('button', { name: /Börja|Fortsätt/ }).first()
  await expect(btn).toBeInViewport({ ratio: 1 })
})
