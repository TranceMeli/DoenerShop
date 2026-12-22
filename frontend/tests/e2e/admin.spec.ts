import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// A valid 1x1 PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/kitchen/login')
  await page.getByLabel('E-Mail').fill('admin@example.test')
  await page.getByLabel('Passwort').fill('demo-password')
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await page.getByRole('link', { name: 'Verwaltung' }).click()
  await expect(page.getByRole('heading', { name: 'Verwaltung' })).toBeVisible()
}

test('an admin creates an ingredient, adds an image and deletes it again', async ({ page }) => {
  await loginAsAdmin(page)

  await page.getByTestId('add-ingredient').first().click()
  // the diet has no default, so the form cannot be saved without choosing one
  await page.getByTestId('new-name').fill('Mango Chutney')
  await page.getByTestId('new-price').fill('0.80')
  await expect(page.getByTestId('new-save')).toBeDisabled()
  await page.getByTestId('new-diet').selectOption('VEGAN')
  await page.getByTestId('new-save').click()

  const row = page.getByTestId('ingredient-mango-chutney')
  await expect(row).toBeVisible()
  await expect(row.getByTestId('price')).toHaveValue('0.8')

  await row.getByTestId('image-input').setInputFiles({
    name: 'chutney.png',
    mimeType: 'image/png',
    buffer: PNG,
  })
  await expect(row.getByTestId('image-preview')).toHaveAttribute(
    'src',
    /^\/uploads\/[0-9a-f]{32}\.png$/,
  )

  // a file that only pretends to be an image is refused with a message
  await row.getByTestId('image-input').setInputFiles({
    name: 'x.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<?php echo 1;'),
  })
  await expect(page.getByTestId('admin-notice')).toContainText('Nur PNG, JPEG und WebP')

  await row.getByTestId('image-remove').click()
  await expect(row.getByTestId('image-preview')).toHaveCount(0)

  // deleting needs a second press
  await row.getByTestId('delete').click()
  await expect(row).toBeVisible()
  await row.getByTestId('delete-confirm').click()
  await expect(row).toHaveCount(0)
})

test('an ingredient that belongs to a doener cannot be deleted', async ({ page }) => {
  await loginAsAdmin(page)
  const row = page.getByTestId('ingredient-tasche')

  await row.getByTestId('delete').click()
  await row.getByTestId('delete-confirm').click()

  await expect(page.getByTestId('admin-notice')).toContainText('steckt in einem Gericht')
  await expect(row).toBeVisible()
})

test('axe finds no violations in the ingredient list with the open form', async ({ page }) => {
  await loginAsAdmin(page)
  await page.getByTestId('add-ingredient').first().click()
  await page.getByTestId('new-name').fill('Test')
  await page.waitForLoadState('networkidle')

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})

test('axe finds no violations in the product list', async ({ page }) => {
  await loginAsAdmin(page)
  await page.getByTestId('tab-products').click()
  await page.waitForLoadState('networkidle')

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
})

test('an admin edits the allergens of an ingredient and guests see them', async ({ page }) => {
  await loginAsAdmin(page)
  const row = page.getByTestId('ingredient-tasche')

  await row.getByTestId('allergens-toggle').click()
  await page.getByTestId('allergens-tasche').getByRole('checkbox', { name: 'Sesam' }).check()
  // wait for the save to come back, then look at what guests see
  await expect(
    page.getByTestId('allergens-tasche').getByRole('checkbox', { name: 'Sesam' }),
  ).toBeChecked()

  const menu = await (await page.request.get('/api/menu')).json()
  const bread = menu.categories[0].ingredients.find((i: { code: string }) => i.code === 'tasche')
  expect(bread.allergens).toContain('SESAME')

  await page.getByTestId('allergens-tasche').getByRole('checkbox', { name: 'Sesam' }).uncheck()
  await expect
    .poll(async () => {
      const again = await (await page.request.get('/api/menu')).json()
      return again.categories[0].ingredients.find((i: { code: string }) => i.code === 'tasche')
        .allergens
    })
    .not.toContain('SESAME')
})
