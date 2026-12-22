import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('a guest orders a preset doener and pays at the counter', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Bestellung starten' }).click()

  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
  await expect(page.getByTestId('cart-line')).toHaveCount(1)

  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CASH').click()
  await page.getByTestId('pay-cash').click()

  await expect(page.getByTestId('pickup-number')).toHaveText(/^A-\d{2,3}$/)
  await expect(page.getByTestId('payment-note')).toHaveText('Bitte an der Kasse bezahlen')
  // the crime score is revealed with the bill, not before
  await expect(page.getByTestId('bill-line')).toHaveCount(1)
  await expect(page.getByTestId('score-card')).toBeVisible()
  await expect(page.getByTestId('score-points')).toHaveText('0')
  await expect(page.getByTestId('score-level')).toHaveText('Unbescholten')
  await expect(page.getByTestId('score-none')).toBeVisible()
})

test('a guest builds a custom doener and sees the live price but no crime score yet', async ({
  page,
}) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Selbst zusammenstellen' }).click()

  await expect(page.getByTestId('next')).toBeDisabled()
  await page.getByTestId('ingredient-tasche').click()
  await expect(page.getByTestId('live-price')).toContainText('7,00')
  await page.getByTestId('next').click()

  // leaving out the meat is a crime, but the score stays secret until the bill
  await page.getByRole('button', { name: 'Ohne' }).click()
  await expect(page.getByTestId('crime-badge')).toHaveCount(0)
})

test('a declined test card shows a message and keeps the cart', async ({ page }) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: /^Ayran(?! auf)/ }).click()
  await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-DINE_IN').click()
  await page.getByTestId('method-CARD').click()
  await page.getByRole('button', { name: 'Ablehnung testen' }).click()

  await expect(page.getByTestId('checkout-error')).toContainText('abgelehnt')
  await expect(page).toHaveURL(/\/checkout$/)
})

test('the kitchen sees a new order and moves it, the display follows', async ({
  page,
  request,
}) => {
  const menu = await (await request.get('http://localhost:8101/api/menu')).json()
  const drink = menu.drinks[0]
  const placed = await request.post('http://localhost:8101/api/orders', {
    data: {
      serviceType: 'TAKEAWAY',
      paymentMethod: 'CASH',
      items: [{ type: 'drink', productId: drink.id }],
    },
  })
  const { pickupNumber } = await placed.json()

  await page.goto('/kitchen')
  await expect(page).toHaveURL(/\/kitchen\/login$/)
  await page.getByLabel('E-Mail').fill('kitchen@example.test')
  await page.getByLabel('Passwort').fill('demo-password')
  await page.getByRole('button', { name: 'Anmelden' }).click()

  const next = page.getByTestId(`next-${pickupNumber}`)
  await next.click()
  await expect(next).toHaveText('Fertig melden')
  await next.click()
  await expect(next).toHaveText('Ausgeben')

  await page.goto('/display')
  await expect(page.getByTestId('ready')).toContainText(pickupNumber)
})

test('allergens are shown on presets, drinks and in the configurator summary', async ({ page }) => {
  await page.goto('/menu')
  // the demo preset uses a flatbread with gluten and a garlic sauce with milk
  await expect(page.getByTestId('preset-klassik').getByTestId('allergens')).toContainText('Gluten')
  await expect(page.getByTestId('preset-klassik').getByTestId('allergens')).toContainText('Milch')

  await page.getByRole('button', { name: 'Selbst zusammenstellen' }).click()
  await expect(page.getByTestId('allergens')).toHaveCount(0)
  await page.getByTestId('ingredient-tasche').click()
  await expect(page.getByTestId('allergens')).toContainText('Gluten')
})

test('a guest repeats an item with one press and sees the items at checkout', async ({ page }) => {
  await page.goto('/menu')
  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()

  await page.getByTestId('again').click()
  await expect(page.getByTestId('cart-line')).toHaveCount(2)
  await expect(page.getByTestId('cart-total')).toContainText('17,00')

  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await expect(page.getByTestId('checkout-lines').getByRole('listitem')).toHaveCount(2)
})

test('the confirmation page follows the order through the kitchen', async ({ page, request }) => {
  await page.goto('/menu')
  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CASH').click()
  await page.getByTestId('pay-cash').click()

  const number = (await page.getByTestId('pickup-number').textContent())?.trim() ?? ''
  await expect(page.getByTestId('progress-status')).toContainText('wird zubereitet')

  const login = await request.post('http://localhost:8101/api/auth/login', {
    data: { email: 'kitchen@example.test', password: 'demo-password' },
  })
  const { token } = await login.json()
  const headers = { Authorization: `Bearer ${token}` }
  const orders = await (
    await request.get('http://localhost:8101/api/kitchen/orders', { headers })
  ).json()
  const id = orders.find((o: { pickupNumber: string }) => o.pickupNumber === number).id
  const move = (status: string) =>
    request.post(`http://localhost:8101/api/kitchen/orders/${id}/status`, {
      headers,
      data: { status },
    })

  // the page polls every 5 seconds
  await move('IN_PROGRESS')
  await expect(page.getByTestId('progress-status')).toContainText('wird zubereitet', {
    timeout: 15_000,
  })
  await expect(page.getByTestId('progress-preparing')).toHaveAttribute('aria-current', 'step')

  await move('READY')
  await expect(page.getByTestId('progress-status')).toContainText('fertig', { timeout: 15_000 })
  await expect(page.getByTestId('progress-ready')).toHaveAttribute('aria-current', 'step')
})

test('the header shows the cart from the start and leads back and home', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('nav-cart')).toContainText('Warenkorb (0)')
  await expect(page.getByTestId('nav-back')).toHaveCount(0)

  await page.getByRole('link', { name: 'Bestellung starten' }).click()
  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await expect(page.getByTestId('nav-cart')).toContainText('Warenkorb (1)')

  await page.getByTestId('nav-cart').click()
  await expect(page).toHaveURL(/\/review$/)
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await expect(page).toHaveURL(/\/checkout$/)

  await page.getByTestId('nav-back').click()
  await expect(page).toHaveURL(/\/review$/)
  await page.getByTestId('nav-back').click()
  await expect(page).toHaveURL(/\/menu$/)

  // going home keeps the cart
  await page.getByTestId('nav-home').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('nav-cart')).toContainText('Warenkorb (1)')
})

test('the score card on the confirmation page lists the offenses of a custom doener', async ({
  page,
}) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Selbst zusammenstellen' }).click()
  await page.getByTestId('ingredient-tasche').click()
  // bread, then nothing chosen in meat, vegetables, sauce and extras
  for (let step = 0; step < 4; step++) await page.getByTestId('next').click()
  await page.getByTestId('next').click()

  await page.getByTestId('nav-cart').click()
  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CASH').click()
  await page.getByTestId('pay-cash').click()

  // no meat (8), three classic vegetables (3 x 2) and no sauce (3)
  await expect(page.getByTestId('score-points')).toHaveText('17')
  await expect(page.getByTestId('score-level')).toHaveText('Döner-Pate')
  await expect(page.getByTestId('score-stamp')).toHaveText('Schuldig')
  await expect(page.getByTestId('offense')).toHaveCount(5)
  await expect(page.getByTestId('score-card')).toContainText('Ohne Salat')
  await expect(page.getByTestId('score-card')).toContainText('+8')

  // the guilty card has the red stamp and the dark header, both need enough contrast
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})
