import { test, expect } from '@playwright/test';

test('home page renders on an Android-sized screen without sideways scroll', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#root')).not.toBeEmpty();
  await page.waitForTimeout(1500);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('staff login fails closed when no auth backend is configured', async ({ page }) => {
  test.skip(!!process.env.VITE_FIREBASE_API_KEY, 'only applies to local mode');
  await page.goto('/admin');
  await page.locator('input[type=email]').fill('admin@example.com');
  await page.locator('input[type=password]').fill('anything123');
  await page.locator('button[type=submit]').filter({ hasText: 'Sign In' }).click();
  await page.waitForTimeout(1500);
  await expect(page.locator('input[type=password]')).toBeVisible();
});
