/**
 * Focused capture of the hero bottle for visual review.
 *
 * The full QA suite walks the whole page; this one only exercises the 3D bottle at
 * the scroll positions where its material and label actually have to hold up, and
 * crops tight so the label is legible in the shot.
 *
 *   BASE=http://localhost:3100 bunx playwright test tests/bottle-shots.spec.ts
 */
import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

const OUT = path.join(__dirname, '__shots__', 'bottle')
const SETTLE = 2200

async function ready(page: Page, query = '') {
  await page.addInitScript(() => sessionStorage.setItem('indri-intro-done', '1'))
  await page.goto(`/${query}`, { waitUntil: 'networkidle' })
  await page.waitForSelector('#hero canvas', { timeout: 30_000 })
  await page.waitForTimeout(SETTLE)
}

async function atScroll(page: Page, frac: number) {
  await page.evaluate((f) => window.scrollTo(0, document.body.scrollHeight * f), frac)
  await page.waitForTimeout(1400)
}

test('hero bottle — desktop', async ({ page }) => {
  fs.mkdirSync(OUT, { recursive: true })
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))

  await page.setViewportSize({ width: 1920, height: 1080 })
  await ready(page, '?bottle-front')

  await page.screenshot({ path: path.join(OUT, '1920-rest.png') })
  // Tight crop on the label: this is where legibility is actually judged.
  const box = await page.locator('#hero canvas').boundingBox()
  if (box) {
    await page.screenshot({
      path: path.join(OUT, '1920-label-crop.png'),
      clip: { x: box.x + box.width * 0.53, y: box.y + box.height * 0.30, width: box.width * 0.20, height: box.height * 0.62 },
    })
  }

  for (const [name, frac] of [
    ['tumble', 0.055],
    ['handoff', 0.085],
  ] as const) {
    await atScroll(page, frac)
    await page.screenshot({ path: path.join(OUT, `1920-${name}.png`) })
  }

  const real = errors.filter((e) => !e.includes('React DevTools') && !e.includes('favicon'))
  expect(real).toEqual([])
})

test('hero bottle — laptop and mobile', async ({ page }) => {
  fs.mkdirSync(OUT, { recursive: true })
  for (const [w, h] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width: w, height: h })
    await ready(page)
    await page.screenshot({ path: path.join(OUT, `${w}-rest.png`) })
  }
})
