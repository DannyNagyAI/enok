import { expect, test, type Page } from '@playwright/test'
import { confirmReview, fresh, sheet, startRound, tapWords } from './helpers'

/** Record everything Saga says instead of playing it. */
async function recordSpeech(page: Page) {
  await page.addInitScript(() => {
    const said: string[] = []
    ;(window as unknown as { __said: string[] }).__said = said
    window.speechSynthesis.speak = (u: SpeechSynthesisUtterance) => {
      said.push(u.text)
    }
  })
}
const said = (page: Page) => page.evaluate(() => (window as unknown as { __said: string[] }).__said)
const count = (list: string[], text: string) => list.filter((t) => t === text).length

test.describe('read-aloud says things once', () => {
  test.beforeEach(async ({ page }) => {
    await recordSpeech(page)
    await fresh(page)
  })

  test('the instruction is read once (not by both the phone and computer Saga)', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await page.waitForTimeout(1200)
    expect(count(await said(page), 'Bygg meningen!')).toBe(1)
  })

  test('on success the praise is said once and the sentence is read once', async ({ page }) => {
    await startRound(page, 'sentences', ['b1'])
    await tapWords(page, ['Dinosaurien', 'äter', 'en', 'banan', '.'])
    // Before checking, the sentence is read once ("listen first")
    await confirmReview(page)
    await expect(sheet(page).filter({ hasText: 'Dinosaurien äter en banan.' }).first()).toBeVisible()
    await page.waitForTimeout(2000)
    const list = await said(page)
    const sentence = 'Dinosaurien äter en banan.'
    // once while reviewing + once in the celebration karaoke – never glued onto the praise
    expect(count(list, sentence)).toBe(2)
    expect(list.some((t) => t.length > sentence.length && t.includes(sentence))).toBe(false)
  })

  test('a word exercise says the finished word once', async ({ page }) => {
    await startRound(page, 'words', ['ws1'])
    await tapWords(page, ['k', 'a', 't', 't'])
    await expect(sheet(page).first()).toBeVisible()
    await page.waitForTimeout(1500)
    const list = await said(page)
    expect(count(list, 'katt')).toBe(1)
    expect(list.some((t) => /Katt/.test(t) && t !== 'Katt')).toBe(false)
  })

  test('rhyme: the chosen word is said once', async ({ page }) => {
    await startRound(page, 'words', ['wr1'])
    await page.waitForTimeout(800)
    await page.getByRole('button', { name: 'hatt', exact: true }).click()
    await page.waitForTimeout(1200)
    expect(count(await said(page), 'hatt')).toBe(1)
  })
})
