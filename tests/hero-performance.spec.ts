import { expect, test, type Page } from '@playwright/test'

async function scrollHero(page: Page, progress: number) {
  await page.locator('#hero').evaluate((hero, p) => {
    window.scrollTo(0, (hero.clientHeight - window.innerHeight) * p)
  }, progress)
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('indri-intro-done', '1'))
  await page.setViewportSize({ width: 390, height: 844 })
})

test('the bottle stops drawing during the pour and resumes on reverse scroll', async ({ page }) => {
  await page.goto('/?bottle-front')
  const canvas = page.locator('#hero canvas')
  await expect(canvas).toBeVisible()
  const counters = await canvas.evaluateHandle((element) => {
    const gl = (element as HTMLCanvasElement).getContext('webgl2')!
    const stats = { draws: 0, seeks: 0 }
    const draw = gl.drawElements.bind(gl)
    gl.drawElements = (...args) => {
      stats.draws++
      draw(...args)
    }
    document.querySelector('video')!.addEventListener('seeking', () => stats.seeks++)
    return stats
  })
  const draws = () => counters.evaluate((stats) => stats.draws)
  await expect.poll(draws).toBeGreaterThan(0)
  const dru = page.getByRole('tab', { name: 'Show Indri Dru' })
  await dru.click()
  await expect(dru).toHaveAttribute('aria-selected', 'true')

  await scrollHero(page, 0.3)
  await expect(page.locator('#hero h1').locator('..')).toHaveCSS('opacity', '0')
  expect(await counters.evaluate((stats) => stats.seeks)).toBe(0)

  const video = page.locator('#hero video')
  const time = () => video.evaluate((el: HTMLVideoElement) => el.seeking ? -1 : el.currentTime)
  await scrollHero(page, 0.85)
  await expect.poll(time).toBeGreaterThan(4)
  await expect(page.getByRole('tablist')).toBeHidden()
  const paused = await draws()
  await scrollHero(page, 0.65)
  await expect.poll(time).toBeCloseTo(1.46, 1)
  await scrollHero(page, 1.2)
  await expect.poll(time).toBeGreaterThan(6)
  expect(await draws()).toBe(paused)

  await scrollHero(page, 0)
  await expect.poll(draws).toBeGreaterThan(paused)
  await expect.poll(time).toBe(0)
})

test('reduced motion skips the model and video downloads', async ({ page }) => {
  const media: string[] = []
  page.on('request', (req) => {
    if (/\.(glb|mp4|mov)(\?|$)/.test(req.url())) media.push(req.url())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('#hero img')).toBeVisible()
  await expect(page.locator('#hero canvas, #hero video')).toHaveCount(0)
  expect(media).toEqual([])
})
