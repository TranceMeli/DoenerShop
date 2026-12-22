import { test } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Creates the README screenshots from the demo data. It only runs on request:
 * SCREENSHOTS=1 npm run test:e2e -- screenshots
 */
test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to refresh the README screenshots')

const out = resolve(import.meta.dirname, '../../../docs/screenshots')
mkdirSync(out, { recursive: true })
const shot = (name: string) => ({ path: resolve(out, `${name}.png`) })

test('kiosk screens', async ({ page }) => {
  await page.goto('/')
  await page.screenshot(shot('start'))

  await page.goto('/menu')
  await page.getByTestId('preset-klassik').waitFor()
  await page.screenshot(shot('menu'))

  await page.getByTestId('preset-klassik').getByRole('button', { name: 'Anpassen' }).click()
  await page.getByTestId('next').click()
  await page.getByRole('button', { name: 'Ohne' }).click()
  await page.screenshot(shot('configurator'))

  await page.goto('/menu')
  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await page.getByRole('link', { name: /Warenkorb/ }).click()
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CARD').click()
  await page.screenshot(shot('checkout'))
  await page.getByTestId('pay-card').click()
  await page.getByTestId('pickup-number').waitFor()
  await page.screenshot(shot('confirmation'))
})

test.describe('staff screens', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('kitchen, display and admin', async ({ page, request }) => {
    // a few orders in different states so that the boards are not empty
    const menu = await (await request.get('http://localhost:8101/api/menu')).json()
    const login = await request.post('http://localhost:8101/api/auth/login', {
      data: { email: 'kitchen@example.test', password: 'demo-password' },
    })
    const { token } = await login.json()
    const place = async (): Promise<number> => {
      const response = await request.post('http://localhost:8101/api/orders', {
        data: {
          serviceType: 'TAKEAWAY',
          paymentMethod: 'CASH',
          items: [{ type: 'drink', productId: menu.drinks[0].id }],
        },
      })
      return (await response.json()).id
    }
    const move = async (id: number, status: string): Promise<void> => {
      await request.post(`http://localhost:8101/api/kitchen/orders/${id}/status`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { status },
      })
    }
    const preparing = await place()
    await move(preparing, 'IN_PROGRESS')
    const ready = await place()
    await move(ready, 'IN_PROGRESS')
    await move(ready, 'READY')
    await place()

    await page.goto('/display')
    await page.getByTestId('ready').getByRole('listitem').first().waitFor()
    await page.screenshot(shot('display'))

    await page.goto('/kitchen/login')
    await page.getByLabel('E-Mail').fill('admin@example.test')
    await page.getByLabel('Passwort').fill('demo-password')
    await page.getByRole('button', { name: 'Anmelden' }).click()
    await page.getByRole('heading', { name: /Neu/ }).waitFor()
    await page.screenshot(shot('kitchen'))

    // the admin tables are wide, so use a wider window
    await page.setViewportSize({ width: 1680, height: 900 })
    await page.goto('/admin')
    await page.getByRole('heading', { name: 'Verwaltung' }).waitFor()
    // the tables load after the page, so wait for the first row
    await page.getByTestId('ingredient-tasche').waitFor()
    await page.screenshot(shot('admin'))
  })
})

test('score card of a guilty doener', async ({ page }) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Selbst zusammenstellen' }).click()
  await page.getByTestId('ingredient-tasche').click()
  for (let step = 0; step < 4; step++) await page.getByTestId('next').click()
  await page.getByTestId('next').click()
  await page.getByTestId('nav-cart').click()
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CASH').click()
  await page.getByTestId('pay-cash').click()
  await page.getByTestId('score-card').waitFor()
  await page.getByTestId('score-card').screenshot(shot('score-card'))
})
