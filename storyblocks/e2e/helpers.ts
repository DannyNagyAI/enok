import { expect, type Page } from '@playwright/test'

/** Fresh start: no saved data, first-time onboarding already seen (unless asked). */
export async function fresh(page: Page, opts: { onboarded?: boolean } = {}) {
  await page.goto('/#/')
  await page.evaluate((onb) => {
    localStorage.clear()
    if (onb) localStorage.setItem('storyblocks:onboarded:builder', 'true')
  }, opts.onboarded ?? true)
}

/** Start a sentence or word round with specific exercises. */
export async function startRound(page: Page, kind: 'sentences' | 'words', ids: string[], level = 1) {
  await page.evaluate(
    ([k, i, l]) => localStorage.setItem(`storyblocks:session:${k}`, JSON.stringify({ kind: k, ids: i, index: 0, results: [], level: l, label: 'Test', startedAt: 0 })),
    [kind, ids, level] as const,
  )
  await page.goto(`/#/${kind === 'words' ? 'ord' : 'meningar'}/spela`)
  await page.reload()
}

export const block = (page: Page, text: string) => page.locator(`[role=button][aria-label="${text}"]`).last()

/** Tap word blocks in order (the click-to-place path, used on all devices). */
export async function tapWords(page: Page, words: string[]) {
  for (const w of words) {
    await block(page, w).click()
    await page.waitForTimeout(120)
  }
}

/** The bottom feedback sheet. */
// (dnd-kit also has a screen-reader live region with role=status – ours is the polite one)
export const sheet = (page: Page) => page.locator('[role=status][aria-live=polite]')

export async function confirmReview(page: Page) {
  await expect(sheet(page).filter({ hasText: 'Låter meningen rätt?' }).first()).toBeVisible()
  await page.getByRole('button', { name: /Ja, kolla/ }).click()
}

/** "Nästa" pulses gently, so it never counts as "stable" for Playwright. */
export async function pressNext(page: Page, name: RegExp = /Nästa|Klar!|En till/) {
  const btn = page.getByRole('button', { name }).filter({ visible: true }).last()
  await expect(btn).toBeInViewport() // the sheet slides in from below…
  await page.waitForTimeout(450) // …and settles with a spring
  await btn.click({ force: true })
}

/** Console errors, ignoring the expected "no server" probe in offline mode. */
export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|502|ECONNREFUSED/.test(m.text())) errors.push(m.text())
  })
  return errors
}
