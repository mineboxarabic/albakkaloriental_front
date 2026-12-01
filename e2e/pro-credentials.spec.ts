import { expect, test, type Page } from '@playwright/test';

// Requires the disposable in-memory AlimExpressApp/e2e/customer-assistance-db.mjs fixture.
// Never run against real customers. All credentials here are synthetic test data.
const backend = 'http://127.0.0.1:3091';
const screenshots = 'test-results/pro-credentials-screenshots';
async function adminLogin(page: Page) {
  await page.goto(`${backend}/login`);
  await page.locator('input[name="email"]').fill('admin@assistance.test');
  await page.locator('input[name="password"]').fill('Assistance-test-123');
  await page.getByRole('button', { name: /Se connecter/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}
async function proLogin(page: Page, identifier: string, password: string, next = '/pro/account') {
  await page.goto(`/pro/login?next=${next}`);
  await page.locator('input[name="identifier"]').fill(identifier);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole('button', { name: /ACCÉDER AU PORTAIL/i }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test('activates a no-email account, logs in, resets and revokes sessions, then acts as the customer', async ({ browser, page }) => {
  const adminContext = await browser.newContext({ baseURL: backend });
  const admin = await adminContext.newPage();
  try {
    await adminLogin(admin);
    await admin.goto(`${backend}/customers/username-customer`);
    await admin.getByRole('button', { name: 'Créer accès portail' }).click();
    const dialog = admin.getByRole('dialog');
    await dialog.getByLabel('Identifiant', { exact: true }).fill('client1');
    await dialog.getByLabel('Mot de passe choisi', { exact: true }).fill('1234');
    await expect(dialog.getByLabel('E-mail (facultatif)', { exact: true })).toHaveValue('');
    await admin.screenshot({ path: `${screenshots}/admin-chosen-credentials-fr.png`, fullPage: true });
    await dialog.getByRole('button', { name: 'Enregistrer les identifiants' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(admin.getByText('Identifiants du portail professionnel', { exact: true })).toBeVisible();

    await proLogin(page, 'CLIENT1', '1234');
    await expect(page.getByRole('heading', { name: 'Client sans e-mail · Test', exact: true })).toBeVisible();
    const token = (await page.context().cookies()).find(cookie => cookie.name === 'b2b_session')!.value;
    const me = await page.request.get(`${backend}/api/v1/b2b/me`, { headers: { authorization: `Bearer ${token}` } });
    expect(me.ok()).toBe(true);
    expect((await me.json()).data.user).toMatchObject({ username: 'client1', email: null });
    await page.screenshot({ path: `${screenshots}/pro-username-account-fr.png`, fullPage: true });

    await admin.getByLabel('Mot de passe choisi', { exact: true }).fill('5678');
    await admin.getByRole('button', { name: 'Enregistrer les identifiants' }).click();
    await expect(admin.getByText('Identifiants enregistrés. Le client peut se connecter.').last()).toBeVisible();
    const expired = await page.request.get(`${backend}/api/v1/b2b/me`, { headers: { authorization: `Bearer ${token}` } });
    expect(expired.status()).toBe(401);
    const oldPassword = await page.request.post(`${backend}/api/v1/b2b/auth/login`, { data: { identifier: 'client1', password: '1234' } });
    expect(oldPassword.status()).toBe(401);
    await page.context().clearCookies();
    await proLogin(page, 'client1', '5678');
    await expect(page).toHaveURL(/\/pro\/account/);

    await page.context().clearCookies();
    await proLogin(page, 'admin@assistance.test', 'Assistance-test-123', '/pro/act-as-customer');
    await page.getByRole('searchbox').fill('client1');
    await page.locator('li').filter({ hasText: 'Client sans e-mail · Test' }).getByRole('button', { name: 'Ouvrir le portail client' }).click();
    await expect(page.getByRole('complementary', { name: 'Mode client' })).toContainText('Client sans e-mail · Test');
    await expect(page.getByText('6,00', { exact: false }).first()).toBeVisible();
    await page.screenshot({ path: `${screenshots}/pro-act-as-username-fr.png`, fullPage: true });

    for (const language of ['fr', 'ar']) {
      await admin.getByRole('button', { name: language.toUpperCase(), exact: true }).click();
      for (const [width, height] of [[390, 844], [768, 1024], [1194, 834], [1440, 1000]]) {
        await admin.setViewportSize({ width, height });
        await expect(admin.getByLabel(language === 'fr' ? 'Identifiant' : 'اسم المستخدم', { exact: true })).toHaveValue('client1');
        expect(await admin.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await admin.screenshot({ path: `${screenshots}/admin-credentials-${language}-${width}.png`, fullPage: true });
      }
    }
  } finally { await adminContext.close(); }
});

test('shows username or email login in French and Arabic at all supported sizes', async ({ page }) => {
  for (const language of ['fr', 'ar']) {
    await page.context().addCookies([{ name: 'catalog_language', value: language, url: 'http://127.0.0.1:4173' }]);
    await page.goto('/pro/login');
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    for (const [width, height] of [[390, 844], [768, 1024], [1194, 834], [1440, 1000]]) {
      await page.setViewportSize({ width, height });
      await expect(page.locator('input[name="identifier"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `${screenshots}/pro-login-${language}-${width}.png`, fullPage: true });
    }
  }
});
