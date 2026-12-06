import { expect, test, type Page } from '@playwright/test'
import { collectErrors, confirmReview, pressNext, sheet, tapWords } from './helpers'

/**
 * The whole school flow against a real server + PostgreSQL:
 * teacher → class → student → picture login → exercise + book → logout wipes the
 * device → login again restores everything → teacher-made exercise reaches the class.
 */
const PIN_LABEL: Record<string, string> = { sun: 'sol', moon: 'måne', star: 'stjärna', tree: 'träd', flower: 'blomma', apple: 'äpple', ball: 'boll', car: 'bil', boat: 'båt' }

async function openTeacher(page: Page) {
  await page.goto('/#/larare')
  await page.getByRole('button', { name: 'Håll inne' }).focus()
  await page.keyboard.press('Enter')
}

async function studentLogin(page: Page, code: string, pin: string[]) {
  await page.goto('/#/logga-in')
  await page.fill('#classcode', code)
  await page.getByRole('button', { name: /Fortsätt/ }).click()
  await page.getByRole('button', { name: /Alva/ }).click()
  for (const x of pin) await page.getByRole('button', { name: PIN_LABEL[x], exact: true }).click()
  // After 'Välkommen, Alva!' the app reloads on the home screen with the account chip
  await expect(page.getByRole('heading', { name: /Play with words/ })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('button', { name: 'räv Alva' })).toBeVisible({ timeout: 10_000 })
}

test('school flow: accounts, sync and privacy on shared computers', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = collectErrors(page)
  const email = `e2e${Date.now()}@skola.se`

  // Teacher
  await openTeacher(page)
  await page.getByRole('button', { name: 'Skapa konto' }).first().click()
  await page.fill('#t-name', 'E2E Lärare')
  await page.fill('#t-email', email)
  await page.fill('#t-password', 'ett-langt-losenord')
  await page.locator('form').getByRole('button', { name: 'Skapa konto' }).click()
  await page.getByLabel('Namn på ny klass').fill('2B')
  await page.getByRole('button', { name: /Skapa/ }).last().click()
  const code = (await page.locator('.tracking-\\[0\\.25em\\]').first().innerText()).trim()
  expect(code).toMatch(/^[A-Z0-9]{6}$/)
  await page.locator('form').filter({ hasText: 'Lägg till elev' }).locator('input').fill('Alva')
  await page.locator('form').filter({ hasText: 'Lägg till elev' }).getByRole('button', { name: 'räv', exact: true }).click()
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/students') && r.request().method() === 'POST'),
    page.getByRole('button', { name: /Lägg till och visa/ }).click(),
  ])
  const { pin } = (await resp.json()) as { pin: string[] }
  await page.getByRole('button', { name: 'Klart' }).click()

  // Teacher-made exercise for the class
  await page.fill('#custom-sentence', 'Jag leker med Kalle.')
  await page.locator('[aria-label=pojke][aria-pressed]').last().click()
  await page.getByRole('button', { name: /Spara övning/ }).click()
  await expect(page.getByText('Sparad för 2B!')).toBeVisible()
  await page.getByRole('button', { name: 'Logga ut' }).click()
  // logging out reloads the app on the home screen
  await expect(page.getByRole('button', { name: /Logga in/ })).toBeVisible({ timeout: 10_000 })

  // Student logs in and plays the teacher's exercise
  await studentLogin(page, code, pin)
  await page.goto('/#/meningar')
  await page.getByRole('button', { name: /Från din lärare/ }).click()
  await tapWords(page, ['Jag', 'leker', 'med', 'Kalle', '.'])
  await confirmReview(page)
  await expect(sheet(page).filter({ hasText: 'Jag leker med Kalle.' }).first()).toBeVisible()
  await pressNext(page)

  // …and writes a book
  await page.goto('/#/saga')
  await page.getByText('Rymden', { exact: true }).click()
  await page.getByText('3 scener').click()
  await page.getByRole('button', { name: 'Lägg till raket', exact: true }).first().click()
  await page.getByRole('button', { name: 'Lägg till Det var en gång', exact: true }).first().click()
  await page.getByRole('button', { name: /Nästa scen/ }).click()
  await page.getByRole('button', { name: /Nästa scen/ }).click()
  await page.getByRole('button', { name: /Gör min bok/ }).click()
  await page.getByText('Resan till månen').click({ timeout: 10_000 })
  await page.getByRole('button', { name: /Spara min bok/ }).click()
  await expect(page.getByText('Resan till månen').filter({ visible: true }).first()).toBeVisible()
  await page.waitForTimeout(1500) // let the sync queue flush

  // Logout wipes the student's data from this (shared) computer
  await page.goto('/#/')
  await page.getByRole('button', { name: 'räv Alva' }).click()
  await page.getByRole('button', { name: 'Logga ut' }).click()
  await expect(page.getByRole('button', { name: /Logga in/ })).toBeVisible({ timeout: 10_000 })
  const left = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':u:')).length)
  expect(left).toBe(0)

  // Logging in again brings everything back from the server
  await studentLogin(page, code, pin)
  await page.goto('/#/bocker')
  await expect(page.getByRole('button', { name: 'Öppna Resan till månen' })).toBeVisible()

  expect(errors).toEqual([])
})

test('pilot sign-up from the landing page is stored', async ({ page }) => {
  await page.goto('/landing.html#pilot')
  await page.fill('#p-name', 'E2E Pilot')
  await page.fill('#p-email', 'pilot@skola.se')
  await page.fill('#p-school', 'Testskolan')
  await page.fill('#p-municipality', 'Lund')
  await page.check('#p-consent')
  await page.getByRole('button', { name: 'Anmäl vår klass' }).click()
  await expect(page.getByText('Tack, E2E!')).toBeVisible()
})
