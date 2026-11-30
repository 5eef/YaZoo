import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 1440, height: 900 }, hasTouch: true })

test('mouse hover highlights public navigation and feature cards on a touch-primary desktop', async ({ page }) => {
  await page.goto('/fr')
  expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false)

  const nav = page.locator('header nav a').first()
  const initialColor = await nav.evaluate((element) => getComputedStyle(element).color)
  await nav.hover()
  await expect.poll(() => nav.evaluate((element) => getComputedStyle(element).color)).not.toBe(initialColor)
  await page.mouse.move(1100, 125)
  await expect(nav).toHaveCSS('color', initialColor)

  const card = page.locator('#features article').first()
  const initialBorder = await card.evaluate((element) => getComputedStyle(element).borderTopColor)
  await card.hover()
  await expect.poll(() => card.evaluate((element) => getComputedStyle(element).borderTopColor)).not.toBe(initialBorder)
  await page.mouse.move(5, 125)
  await expect(card).toHaveCSS('border-top-color', initialBorder)

  await nav.focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('header nav a:focus-visible')).toHaveCount(1)
  const login = page.locator('header nav a[href="/login"]:visible')
  await login.click()
  await expect(page).toHaveURL(/\/login$/)
})

test('touch navigation stays usable without enabling mouse hover', async ({ page }) => {
  await page.goto('/fr')
  const link = page.locator('header nav a[href="/login"]:visible')
  await link.tap()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.locator('html')).toHaveAttribute('data-pointer', 'touch')
})
