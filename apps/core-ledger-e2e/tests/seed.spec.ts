import { test } from '@playwright/test';

/**
 * Seed file for Playwright tests - Navigates to the Fund Registration Wizard
 *
 * This seed file is used to setup the page for testing by navigating
 * to the wizard starting point.
 */
test('navigate to fund wizard', async ({ page }) => {
  // Navigate to the application root
  await page.goto('/');

  // Wait for the application to fully load
  await page.waitForLoadState('networkidle');

  // Click on 'Cadastro' menu item in the sidebar
  await page.getByRole('button', { name: /Cadastro/i }).click();

  // Wait for submenu to expand
  await page.waitForTimeout(300);

  // Click on 'Fundos' submenu item
  await page.getByRole('link', { name: /Fundos/i }).click();

  // Wait for navigation to complete
  await page.waitForURL('**/cadastro/fundos/novo');
  await page.waitForLoadState('networkidle');

  // Verify we're on the wizard page
  await page.getByText('Cadastro de Fundo').waitFor({ state: 'visible' });
});
