import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * Automatic checks with axe-core. They find only a part of the possible problems, a clean result
 * is no proof of accessibility and no claim of conformity.
 */
const pages: [string, string][] = [
  ['start', '/'],
  ['menu', '/menu'],
  ['configurator', '/configure'],
  ['staff login', '/kitchen/login'],
  ['pickup display', '/display'],
]

for (const [name, path] of pages) {
  test(`axe finds no violations on the ${name} page`, async ({ page }) => {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
  })
}

test('axe finds no violations in high contrast mode on the menu page', async ({ page }) => {
  await page.goto('/menu')
  await page.getByRole('button', { name: 'Hoher Kontrast' }).click()
  await page.waitForLoadState('networkidle')
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})

test('axe finds no violations on cart, checkout and confirmation', async ({ page }) => {
  const scan = async () => {
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
  }

  await page.goto('/menu')
  await page.getByTestId('preset-klassik').getByRole('button', { name: 'In den Warenkorb' }).click()
  await page.getByRole('link', { name: /Warenkorb \(1\)/ }).click()
  await scan()

  await page.getByRole('link', { name: 'Weiter zur Bezahlung' }).click()
  await page.getByTestId('service-TAKEAWAY').click()
  await page.getByTestId('method-CASH').click()
  await scan()

  await page.getByTestId('pay-cash').click()
  await page.getByTestId('pickup-number').waitFor()
  await scan()
})

test('axe finds no violations on the kitchen board with orders in every column', async ({
  page,
  request,
}) => {
  const menu = await (await request.get('http://localhost:8101/api/menu')).json()
  const login = await request.post('http://localhost:8101/api/auth/login', {
    data: { email: 'kitchen@example.test', password: 'demo-password' },
  })
  const { token } = await login.json()
  const headers = { Authorization: `Bearer ${token}` }
  const ids: number[] = []
  for (let i = 0; i < 4; i++) {
    const placed = await request.post('http://localhost:8101/api/orders', {
      data: {
        serviceType: 'TAKEAWAY',
        paymentMethod: 'CASH',
        items: [{ type: 'drink', productId: menu.drinks[0].id }],
      },
    })
    ids.push((await placed.json()).id)
  }
  const move = (id: number, status: string) =>
    request.post(`http://localhost:8101/api/kitchen/orders/${id}/status`, {
      headers,
      data: { status },
    })
  await move(ids[1]!, 'IN_PROGRESS')
  await move(ids[2]!, 'IN_PROGRESS')
  await move(ids[2]!, 'READY')
  await move(ids[3]!, 'IN_PROGRESS')
  await move(ids[3]!, 'READY')
  await move(ids[3]!, 'HANDED_OUT')

  await page.goto('/kitchen/login')
  await page.getByLabel('E-Mail').fill('kitchen@example.test')
  await page.getByLabel('Passwort').fill('demo-password')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await page.getByRole('heading', { name: /Neu/ }).waitFor()
  await page.waitForLoadState('networkidle')

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})
