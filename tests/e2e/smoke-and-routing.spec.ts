import { expect, test } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/schemes',
  '/eligibility',
  '/disaster',
  '/how-to-apply',
  '/about',
  '/login',
  '/register',
  '/admin/login',
];

test.describe('Public Routing, Language Switching & Auth Guards', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`renders ${route} cleanly without console or page errors`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }

  test('switches language across English, Telugu, and Hindi cleanly', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    const viewport = page.viewportSize();
    if (viewport && viewport.width < 1024) {
      await page
        .getByRole('button', { name: /open navigation menu|navigation menu/i })
        .click();
    }

    const teBtn = page.getByRole('button', { name: /Telugu|తెలుగు/i }).first();
    await teBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'te');

    const hiBtn = page.getByRole('button', { name: /Hindi|हिंदी/i }).first();
    await hiBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');

    const enBtn = page.getByRole('button', { name: /English/i }).first();
    await enBtn.click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('redirects unauthenticated visitors away from protected farmer and admin routes', async ({
    page,
  }) => {
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/saved', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/profile', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin', { waitUntil: 'networkidle' });
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
