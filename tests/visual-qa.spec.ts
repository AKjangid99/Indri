import { test, expect, type Page } from '@playwright/test'
import path from 'path'
import fs from 'fs'

const WIDTHS = [1920, 1440, 1024, 768, 390]
const SECTIONS = ['hero', 'tagline', 'heritage', 'whisky', 'terroir', 'festive', 'awards', 'find', 'contact']

async function autoScroll(page: Page) {
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      let y = 0
      const step = () => {
        y += 700
        window.scrollTo(0, y)
        if (y < document.body.scrollHeight + 900) setTimeout(step, 110)
        else resolve()
      }
      step()
    })
  })
  await page.waitForTimeout(1400)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(700)
}

for (const w of WIDTHS) {
  test(`visual QA @${w}`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.addInitScript(() => sessionStorage.setItem('indri-intro-done', '1'))
    await page.setViewportSize({ width: w, height: w <= 390 ? 844 : 1080 })
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.waitForTimeout(2600)
    await autoScroll(page)

    const shotDir = path.join(__dirname, '__shots__', String(w))
    fs.mkdirSync(shotDir, { recursive: true })
    await page.screenshot({ path: path.join(shotDir, 'full.png'), fullPage: true })
    for (const id of SECTIONS) {
      const el = page.locator(`#${id}`)
      if ((await el.count()) === 0) continue
      await el.scrollIntoViewIfNeeded()
      await page.waitForTimeout(1200)
      await el.screenshot({ path: path.join(shotDir, `${id}.png`) })
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )

    const badImgs = await page.evaluate(() =>
      Array.from(document.images)
        .filter((i) => !i.complete || i.naturalWidth === 0)
        .map((i) => i.src),
    )
    expect(badImgs).toEqual([])

    const heroVisual = await page.evaluate(
      () => !!(document.querySelector('#hero canvas') || document.querySelector('#hero img')),
    )
    expect(heroVisual).toBe(true)

    const offenders = await page.evaluate(() => {
      const clipped = (el: Element) => {
        if (getComputedStyle(el).position === 'fixed') return true
        let n = el.parentElement
        while (n) {
          const o = getComputedStyle(n)
          if (/(hidden|auto|scroll|clip)/.test(o.overflowX)) return true
          n = n.parentElement
        }
        return false
      }
      const bad: string[] = []
      document.querySelectorAll('body *').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.right > window.innerWidth + 1 && !clipped(el)) {
          bad.push(`${el.tagName}.${String(el.className).slice(0, 50)}`)
        }
      })
      return bad.slice(0, 10)
    })
    console.log(`[@${w}] overflow=${overflow} offenders=`, offenders)
    expect(offenders).toEqual([])
    expect(overflow).toBeLessThanOrEqual(1)

    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => {
      const el = document.activeElement
      if (!el) return false
      const s = getComputedStyle(el)
      return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
    })
    expect(ring).toBe(true)

    const realErrors = errors.filter(
      (e) => !e.includes('React DevTools') && !e.includes('favicon'),
    )
    expect(realErrors).toEqual([])
  })
}
