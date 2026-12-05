import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { fresh, startRound } from './helpers'

/**
 * Automated accessibility audit (WCAG 2.1 A/AA rules) on every main screen.
 * Fails on "serious" and "critical" problems.
 */
const SCREENS: [string, (p: import('@playwright/test').Page) => Promise<void>][] = [
  ['startsida', async (p) => void (await p.goto('/#/'))],
  ['stigen', async (p) => void (await p.goto('/#/stig'))],
  ['bygg meningar', async (p) => void (await p.goto('/#/meningar'))],
  ['lek med ord', async (p) => void (await p.goto('/#/ord'))],
  ['meningsövning', async (p) => startRound(p, 'sentences', ['b1'])],
  ['ordövning', async (p) => startRound(p, 'words', ['ws1'])],
  ['skapa en saga', async (p) => void (await p.goto('/#/saga'))],
  ['mina böcker', async (p) => void (await p.goto('/#/bocker'))],
  ['författarhemligheter', async (p) => void (await p.goto('/#/hemligheter'))],
  ['för lärare', async (p) => void (await p.goto('/#/larare'))],
  ['ordmagi', async (p) => void (await p.goto('/#/ordmagi'))],
  ['bildgåta', async (p) => (await p.evaluate(() => localStorage.setItem('storyblocks:ordmagi:mode', '"gata"')), void (await p.goto('/#/ordmagi')))],
  ['ordfilm', async (p) => (await p.evaluate(() => localStorage.setItem('storyblocks:ordmagi:mode', '"film"')), void (await p.goto('/#/ordmagi')))],
]

for (const [name, open] of SCREENS) {
  test(`accessibility: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'run once')
    await fresh(page)
    await open(page)
    await page.waitForTimeout(1200)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
    expect(report, report.join('\n')).toEqual([])
  })
}

for (const tab of [null, 'Bildgåta', 'Ordfilm'] as const) {
  test(`accessibility: landing page${tab ? ` (${tab})` : ''}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'run once')
    await page.goto('/landing.html')
    if (tab) await page.getByTestId('landing-ordmagi').getByRole('radio', { name: new RegExp(tab) }).click()
    await page.waitForTimeout(1200)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    const report = bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
    expect(report, report.join('\n')).toEqual([])
  })
}

test('accessibility: the privacy policy is reachable from the landing page', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  await page.goto('/landing.html')
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Daniel (Danne) Nagy' })).toHaveAttribute('href', 'https://dannenagy.com')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Integritetspolicy' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Integritetspolicy för Storyblocks' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'dannenagy.com' }).first()).toBeVisible()
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const bad = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
})
