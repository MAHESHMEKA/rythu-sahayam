import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800, isMobile: true },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
  { name: 'tablet-768', width: 768, height: 1024, isMobile: true },
  { name: 'laptop-1024', width: 1024, height: 768, isMobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false },
] as const;

const CORE_ROUTES = ['/', '/schemes', '/eligibility', '/disaster', '/login'];

test.describe('Responsive Matrix Verification (360px / 390px / 768px / 1024px / 1440px)', () => {
  for (const vp of VIEWPORTS) {
    test(`zero horizontal overflow and accessible navigation at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of CORE_ROUTES) {
        await page.goto(route, { waitUntil: 'networkidle' });
        await expect(page.locator('header')).toBeVisible();
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('footer')).toBeVisible();

        const overflowCheck = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflowCheck.scrollWidth,
          `Horizontal overflow on ${route} at ${vp.width}px`
        ).toBeLessThanOrEqual(overflowCheck.innerWidth + 1);
      }

      if (vp.isMobile) {
        await page.goto('/', { waitUntil: 'networkidle' });
        const menuButton = page.getByRole('button', {
          name: /open navigation menu|navigation menu/i,
        });
        await expect(menuButton).toBeVisible();
        const box = await menuButton.boundingBox();
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);

        await menuButton.click();
        await expect(
          page.getByRole('navigation', { name: /mobile navigation/i })
        ).toBeVisible();
      }
    });
  }
});
