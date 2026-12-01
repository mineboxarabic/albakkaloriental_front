import { expect, test, type Page } from '@playwright/test';

// Requires the disposable fixture database from AlimExpressApp/e2e/customer-assistance-db.mjs
// and both applications. Never point this suite at a live customer portal.
const backend = 'http://127.0.0.1:3091';
const screenshotDir = process.env.ASSISTANCE_SCREENSHOTS || 'test-results/customer-assistance-screenshots';
async function login(page: Page, email = 'admin@assistance.test') {
  await page.goto('/pro/login?next=/pro/act-as-customer');
  await page.locator('input[name="identifier"]').fill(email);
  await page.locator('input[name="password"]').fill('Assistance-test-123');
  await page.getByRole('button', { name: /ACCÉDER AU PORTAIL/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
async function select(page: Page, company: string) {
  await page.locator('li').filter({ hasText: company }).getByRole('button', { name: 'Ouvrir le portail client' }).click();
  await expect(page.getByRole('complementary', { name: 'Mode client' })).toContainText(company);
}

test('switches real customer prices and carts, records the admin on checkout, and exits', async ({ page }) => {
  await login(page);
  await expect(page.getByRole('heading', { name: 'Agir en tant que client' })).toBeVisible();
  await select(page, 'Ajeco');
  await expect(page.getByText('4,50', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Modifier le produit', { exact: true })).toHaveCount(0);
  const added = await page.request.post('/api/cart/pro/items', { data: { productId: 'assistance-rice', quantity: 2, saleUnit: 'UNIT' } });
  expect(added.ok()).toBe(true);
  await page.goto('/pro/cart');
  await page.getByRole('button', { name: 'Commander', exact: true }).click();
  await expect(page).toHaveURL(/\/pro\/orders\//);
  const token = (await page.context().cookies()).find(cookie => cookie.name === 'b2b_session')?.value;
  const orderId = new URL(page.url()).pathname.split('/').pop();
  const detail = await page.request.get(`${backend}/api/v1/b2b/orders/${orderId}`, { headers: { authorization: `Bearer ${token}` } });
  const order = (await detail.json()).data.order;
  expect(order.customerId).toBe('assistance-ajeco');
  expect(order.createdById).toBe('assistance-admin');
  expect(order.items[0].unitPrice).toBe(4.5);
  await page.getByRole('link', { name: 'Changer de client', exact: true }).click();
  await select(page, 'Samara');
  await expect(page.getByText('7,00', { exact: false }).first()).toBeVisible();
  const cart = await (await page.request.get('/api/cart/pro')).json();
  expect(cart.cart?.items ?? cart.data?.cart?.items ?? cart.items).toEqual([]);
  await page.getByRole('button', { name: 'Revenir à mon compte' }).click();
  await expect(page).toHaveURL(/\/pro\/account/);
  await expect(page.getByRole('complementary', { name: 'Mode client' })).toHaveCount(0);
  expect((await page.context().cookies()).some(cookie => cookie.name === 'b2b_admin_session')).toBe(false);
});

test('does not expose customer switching to a normal B2B client', async ({ page }) => {
  await login(page, 'ajeco@assistance.test');
  await expect(page).toHaveURL(/\/pro\/account/);
  await expect(page.getByRole('link', { name: 'Agir en tant que client' })).toHaveCount(0);
});

test('shows selector and assistance banner in French and Arabic at all required sizes', async ({ page }) => {
  await login(page);
  for (const language of ['fr', 'ar']) {
    await page.context().addCookies([{ name: 'catalog_language', value: language, url: new URL(page.url()).origin }]);
    await page.goto(page.url().includes('/act-as-customer') ? '/pro/act-as-customer' : '/pro/products');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    for (const [width, height] of [[390, 844], [768, 1024], [1194, 834], [1440, 1000]]) {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('searchbox')).toBeVisible();
      await expect(page.locator('li').filter({ hasText: 'Ajeco' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `${screenshotDir}/pro-selector-${language}-${width}.png`, fullPage: true });
    }
  }
  await page.context().addCookies([{ name: 'catalog_language', value: 'fr', url: new URL(page.url()).origin }]);
  await page.goto('/pro/act-as-customer');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await select(page, 'Ajeco');
  for (const language of ['fr', 'ar']) {
    await page.context().addCookies([{ name: 'catalog_language', value: language, url: new URL(page.url()).origin }]);
    await page.goto(page.url().includes('/act-as-customer') ? '/pro/act-as-customer' : '/pro/products');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    for (const [width, height] of [[390, 844], [768, 1024], [1194, 834], [1440, 1000]]) {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('complementary', { name: language === 'fr' ? 'Mode client' : 'وضع العميل' })).toContainText('Ajeco');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `${screenshotDir}/pro-acting-${language}-${width}.png`, fullPage: true });
    }
  }
});

test('shows the same admin-only entry button in the real back-office header', async ({ page }) => {
  await page.goto(`${backend}/login`);
  await page.locator('input[name="email"]').fill('admin@assistance.test');
  await page.locator('input[name="password"]').fill('Assistance-test-123');
  await page.getByRole('button', { name: /Se connecter/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await page.goto(`${backend}/customers`);
  await expect(page.getByRole('button', { name: 'Agir en tant que client' })).toBeVisible();
  for (const language of ['fr', 'ar']) {
    await page.getByRole('button', { name: language.toUpperCase(), exact: true }).click();
    for (const [width, height] of [[390, 844], [768, 1024], [1194, 834], [1440, 1000]]) {
      await page.setViewportSize({ width, height });
      await expect(page.getByRole('button', { name: language === 'fr' ? 'Agir en tant que client' : 'الدخول باسم عميل' })).toBeVisible();
      await page.screenshot({ path: `${screenshotDir}/admin-button-${language}-${width}.png`, fullPage: true });
    }
  }
});
