import { expect, test } from '@playwright/test'
import { block, collectErrors, confirmReview, fresh, pressNext, sheet, startRound, tapWords } from './helpers'

test.describe('Lek med ord', () => {
  test.beforeEach(async ({ page }) => fresh(page))

  test('spell a word from letters', async ({ page }) => {
    await startRound(page, 'words', ['ws1'])
    await tapWords(page, ['k', 'a', 't', 't'])
    await expect(sheet(page).filter({ hasText: 'Katt' }).first()).toBeVisible()
  })

  test('missing letter gives a gentle hint on a wrong letter', async ({ page }) => {
    await startRound(page, 'words', ['wm1'])
    await tapWords(page, ['i'])
    await expect(page.getByText('Nästan!').filter({ visible: true }).first()).toBeVisible()
  })

  test('match words to pictures by tapping', async ({ page }) => {
    await startRound(page, 'words', ['wa1'])
    for (const [w, pic] of [
      ['katt', 'katt'],
      ['hund', 'hund'],
      ['fisk', 'fisk'],
    ]) {
      await page.getByRole('button', { name: w, exact: true }).click()
      await page.getByRole('button', { name: `Bild: ${pic}` }).click()
    }
    await expect(sheet(page).first()).toBeVisible()
  })

  test('rhyme: pick the word that sounds alike', async ({ page }) => {
    await startRound(page, 'words', ['wr1'])
    await page.getByRole('button', { name: 'hatt', exact: true }).click()
    await expect(sheet(page).filter({ hasText: 'rimmar' }).first()).toBeVisible()
  })
})

test.describe('Skapa en saga → Min bok', () => {
  test('make a three-scene book, read it and see it on the shelf', async ({ page }) => {
    const errors = collectErrors(page)
    await fresh(page)
    await page.goto('/#/saga')
    await page.getByText('Rymden', { exact: true }).click()
    await page.getByText('3 scener').click()
    await page.getByRole('button', { name: 'Lägg till raket', exact: true }).first().click()
    await page.getByRole('button', { name: 'Lägg till Det var en gång', exact: true }).first().click()
    await page.getByRole('button', { name: 'Lägg till en raket', exact: true }).first().click()
    await page.getByRole('button', { name: 'Lägg till .', exact: true }).first().click()
    await page.getByRole('button', { name: /Nästa scen/ }).click()
    await page.getByRole('button', { name: /Nästa scen/ }).click()
    await page.getByRole('button', { name: /Gör min bok/ }).click()
    await page.getByText('Resan till månen').click({ timeout: 10_000 })
    await page.getByRole('button', { name: /Spara min bok/ }).click()
    await expect(page.getByRole('heading', { name: 'Resan till månen' }).or(page.getByText('Resan till månen').filter({ visible: true }).first())).toBeVisible()
    await page.getByRole('button', { name: 'Nästa sida' }).click()
    await expect(page.getByText('Det var en gång en raket.')).toBeVisible()
    await page.goto('/#/bocker')
    await expect(page.getByRole('button', { name: 'Öppna Resan till månen' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('the book downloads as a PDF', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'covered on desktop')
    await fresh(page)
    await page.evaluate(() =>
      localStorage.setItem(
        'storyblocks:books',
        JSON.stringify([
          {
            id: 'demo1',
            title: 'Testboken',
            author: 'Test',
            theme: 'space',
            cover: { color: '#2a64d0', sticker: 'rocket', pattern: 'stars' },
            createdAt: 1,
            updatedAt: 1,
            pages: [{ scene: { bg: 'moon', actors: [{ s: 'rocket', x: 400, y: 300, size: 180, key: 'k' }] }, text: 'Raketen landar på månen.' }],
          },
        ]),
      ),
    )
    await page.goto('/#/bok/demo1')
    await page.getByRole('button', { name: 'Skriv ut / PDF' }).click()
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Ladda ner PDF/ }).first().click()])
    expect(dl.suggestedFilename()).toMatch(/\.pdf$/)
    const path = await dl.path()
    const { readFileSync } = await import('node:fs')
    expect(readFileSync(path).subarray(0, 4).toString()).toBe('%PDF')
  })
})

test.describe('Äventyrsstigen', () => {
  test('finish the first stone and the next one opens', async ({ page }) => {
    await fresh(page)
    await page.goto('/#/')
    await page.getByRole('button', { name: /Börja/ }).first().click()
    const answers = [
      ['Dinosaurien', 'äter', 'en', 'banan', '.'],
      ['Hunden', 'springer', 'efter', 'bollen', '.'],
      ['Fisken', 'simmar', 'i', 'havet', '.'],
    ]
    for (const a of answers) {
      await tapWords(page, a)
      await confirmReview(page)
      await pressNext(page)
    }
    await page.getByRole('button', { name: /Vidare på stigen/ }).click()
    await expect(page.locator('[aria-label="Första meningarna, klar"]')).toBeVisible()
    await expect(page.locator('[aria-label="Pussla ord, nästa"]')).toBeVisible()
  })

  test('a locked stone explains instead of starting', async ({ page }) => {
    await fresh(page)
    await page.goto('/#/stig')
    await page.locator('[aria-label="Tokiga meningar, låst"]').click()
    await expect(page.getByText('Gör den lysande stenen först').filter({ visible: true }).first()).toBeVisible()
    await expect(page).toHaveURL(/#\/stig/)
  })

  test('home shows the next stone with one big button', async ({ page }) => {
    await fresh(page)
    await page.evaluate(() => localStorage.setItem('storyblocks:path:done', JSON.stringify(['w1s1'])))
    await page.goto('/#/')
    await page.reload()
    await expect(page.getByText('Sten 2 av 18').filter({ visible: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Fortsätt/ }).first()).toBeVisible()
    void block
  })
})
