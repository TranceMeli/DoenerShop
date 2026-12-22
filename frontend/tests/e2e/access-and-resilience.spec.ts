import { expect, test, type Page } from '@playwright/test'

async function login(page: Page, email: string, password = 'demo-password'): Promise<void> {
  await page.goto('/kitchen/login')
  await page.getByLabel('E-Mail').fill(email)
  await page.getByLabel('Passwort').fill(password)
  await page.getByRole('button', { name: 'Anmelden' }).click()
}

test.describe('access rules in the browser', () => {
  test('guests are sent to the login when they open the kitchen or the admin area', async ({
    page,
  }) => {
    for (const path of ['/kitchen', '/admin']) {
      await page.goto(path)
      await expect(page).toHaveURL(/\/kitchen\/login$/)
      await expect(page.getByRole('heading', { name: 'Anmeldung Personal' })).toBeVisible()
    }
  })

  test('a wrong password shows a message and no token is stored', async ({ page }) => {
    await login(page, 'kitchen@example.test', 'wrong-password')

    await expect(page.getByRole('alert')).toContainText('E-Mail oder Passwort ist falsch')
    await expect(page).toHaveURL(/\/kitchen\/login$/)
    expect(await page.evaluate(() => sessionStorage.getItem('doenercrime.token'))).toBeNull()
  })

  test('kitchen staff do not get into the admin area and see no admin link', async ({ page }) => {
    await login(page, 'kitchen@example.test')
    await expect(page).toHaveURL(/\/kitchen$/)
    await expect(page.getByRole('link', { name: 'Verwaltung' })).toHaveCount(0)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/kitchen$/)
  })

  test('after logging out the kitchen is locked again, also with the back button', async ({
    page,
  }) => {
    await login(page, 'kitchen@example.test')
    await page.getByRole('button', { name: 'Abmelden' }).click()
    await expect(page).toHaveURL(/\/kitchen\/login$/)

    await page.goBack()
    await expect(page).toHaveURL(/\/kitchen\/login$/)
    expect(await page.evaluate(() => sessionStorage.getItem('doenercrime.token'))).toBeNull()
  })

  test('a token the server no longer accepts logs the user out', async ({ page }) => {
    await login(page, 'kitchen@example.test')
    await expect(page).toHaveURL(/\/kitchen$/)

    await page.route('**/api/kitchen/orders', (route) =>
      route.fulfill({ status: 401, json: { code: 'http_401', message: 'Unauthorized' } }),
    )
    await page.reload()

    await expect(page).toHaveURL(/\/kitchen\/login$/)
  })
})

test.describe('when things go wrong', () => {
  test('the menu shows an error and loads after a retry', async ({ page }) => {
    let fail = true
    await page.route('**/api/menu', (route) =>
      fail ? route.abort('connectionfailed') : route.continue(),
    )
    await page.goto('/menu')
    await expect(page.getByRole('alert')).toContainText('Das Menü konnte nicht geladen werden')

    fail = false
    await page.getByRole('button', { name: 'Erneut versuchen' }).click()
    await expect(page.getByTestId('preset-klassik')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('a lost connection while paying keeps the cart and allows another try', async ({ page }) => {
    await page.goto('/menu')
    await page.getByRole('button', { name: /^Ayran(?! auf)/ }).click()
    await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
    await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
    await page.getByTestId('service-DINE_IN').click()
    await page.getByTestId('method-CASH').click()

    let offline = true
    await page.route('**/api/orders', (route) =>
      offline ? route.abort('connectionfailed') : route.continue(),
    )
    await page.getByTestId('pay-cash').click()
    await expect(page.getByTestId('checkout-error')).toBeVisible()
    await expect(page).toHaveURL(/\/checkout$/)

    offline = false
    await page.getByTestId('pay-cash').click()
    await expect(page.getByTestId('pickup-number')).toHaveText(/^A-\d{2,3}$/)
  })

  test('a rejected order shows an error and does not empty the cart', async ({ page }) => {
    await page.goto('/menu')
    await page.getByRole('button', { name: /^Ayran(?! auf)/ }).click()
    await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
    await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
    await page.getByTestId('service-DINE_IN').click()
    await page.getByTestId('method-CASH').click()

    await page.route('**/api/orders', (route) =>
      route.fulfill({ status: 422, json: { code: 'invalid_configuration', violations: [] } }),
    )
    await page.getByTestId('pay-cash').click()

    await expect(page.getByTestId('checkout-error')).toBeVisible()
    await expect(page.getByTestId('checkout-lines')).toBeVisible()
  })
})

test.describe('keyboard use', () => {
  test('a guest can start and put a preset in the cart with the keyboard only', async ({
    page,
  }) => {
    await page.goto('/')
    const start = page.getByRole('link', { name: 'Bestellung starten' })
    await start.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/menu$/)

    const add = page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' })
    await add.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('link', { name: /Warenkorb \(1\)/ })).toBeVisible()
  })

  test('the focused control is always visibly marked', async ({ page }) => {
    await page.goto('/menu')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as Element)
      return { width: style.outlineWidth, style: style.outlineStyle, shadow: style.boxShadow }
    })
    const visible =
      (outline.style !== 'none' && outline.width !== '0px') || outline.shadow !== 'none'
    expect(visible).toBe(true)
  })
})
