import { expect, test } from '@playwright/test'
import { mockApi } from './branding-fixtures'

for (const [width, height] of [[1920, 1080], [1536, 864], [1440, 900], [1366, 768]]) {
  test(`spotlight tracks mouse and clears for touch at ${width}`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width, height } })
    await page.goto('/fr')
    const card = page.locator('#features [data-spotlight]').first()
    await card.scrollIntoViewIfNeeded()
    const opacity = () => card.evaluate(el => Number(getComputedStyle(el, '::after').opacity))
    await card.hover({ position: { x: 30, y: 35 } })
    await expect.poll(opacity).toBe(1)
    const position = () => card.evaluate(el => Number.parseFloat(el.style.getPropertyValue('--spotlight-x')))
    const x = await position()
    await card.hover({ position: { x: 75, y: 45 } })
    await expect.poll(position).toBeGreaterThan(x + 25)
    await card.tap()
    await expect.poll(opacity).toBe(0)
    await card.hover({ position: { x: 52, y: 55 } })
    await expect.poll(opacity).toBe(1)
    await page.mouse.move(1, 1)
    await expect.poll(opacity).toBe(0)
    await page.close()
  })
}

for (const [locale, width, height] of [['fr', 1440, 900], ['en', 360, 800], ['ar', 430, 900]]) {
  test(`Stories preserve controls and progress in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await mockApi(page, true)
    await page.addInitScript(lang => {
      localStorage.setItem('yazoo-locale', lang)
      localStorage.setItem('yazoo-onboarding-v1:1', 'done')
      localStorage.setItem('yazoo-cookie-consent', JSON.stringify({ cookies_necessary: true, cookies_analytics: false }))
    }, locale)
    await page.route('**/demo-backend-status', route => route.fulfill({ json: { status: 'ready' } }))
    const stories = [
      { id: 20, content: 'YaZoo image QA', mediaUrl: '/icon-192.png', mediaKind: 'image' },
      { id: 21, content: 'YaZoo unavailable QA', mediaUrl: '/missing-story-qa.png', mediaKind: 'image' },
    ]
    const viewed = []
    await page.route('**/api/stories/**', route => {
      const id = Number(new URL(route.request().url()).pathname.split('/').at(-2))
      viewed.push(id)
      return route.fulfill({ json: { data: { ...stories.find(story => story.id === id), isViewed: true } } })
    })
    await page.route('**/missing-story-qa.png', route => route.fulfill({ status: 404 }))
    await page.route('**/api/stories', route => route.fulfill({ json: {
      data: [{ id: 'qa-group', user: { id: 19, name: 'YaZoo QA' }, hasUnviewed: true, stories }],
    } }))
    await page.goto('/feed')
    const trigger = page.getByTestId('story-group-19').getByRole('button')
    await trigger.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect.poll(() => viewed).toContain(20)
    await expect(dialog).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    const pause = dialog.getByRole('button', { name: /pause|إيقاف/i })
    await pause.click()
    await expect(dialog.locator('.yz-story-progress div div').first()).toHaveCSS('animation-play-state', 'paused')
    await dialog.getByRole('button', { name: /reprendre|resume|متابعة/i }).click()
    await expect(dialog.locator('.yz-story-progress div div').first()).toHaveCSS('animation-play-state', 'running')
    await page.keyboard.press(locale === 'ar' ? 'ArrowLeft' : 'ArrowRight')
    await expect(dialog.getByRole('alert')).toBeVisible()
    expect(viewed).not.toContain(21)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
}
