import { test, expect } from '@playwright/test';
import { WizardPage, IdentificacaoStepPage, ClassificacaoStepPage } from './page-objects/wizard.page';

test.describe('Fund Wizard - Navigation', () => {
  test.describe('Initial State', () => {
    test('should start on Step 1 (Identificacao)', async ({ page }) => {
      const wizardPage = new WizardPage(page);

      await wizardPage.goto();

      // Verify we're on Step 1
      await expect(wizardPage.stepTitle).toContainText('Identificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);

      // Verify Previous button is disabled on first step
      await expect(wizardPage.previousButton).toBeDisabled();

      // Verify Next button is initially disabled (no data filled)
      await expect(wizardPage.nextButton).toBeDisabled();
    });

    test('should display correct initial progress (0-10%)', async ({ page }) => {
      const wizardPage = new WizardPage(page);

      await wizardPage.goto();

      const progress = await wizardPage.getProgressPercentage();
      expect(progress).toBeLessThanOrEqual(10);
    });

    test('should show all navigation steps in sidebar', async ({ page }) => {
      const wizardPage = new WizardPage(page);

      await wizardPage.goto();

      // Verify sidebar shows navigation items
      const navItems = page.locator('.wizard-nav-item');
      const count = await navItems.count();

      // Should have at least 10 visible steps (Step 8 FIDC may be hidden)
      expect(count).toBeGreaterThanOrEqual(10);

      // Verify first few step labels
      await expect(navItems.nth(0)).toContainText('Identificacao');
      await expect(navItems.nth(1)).toContainText('Classificacao');
    });
  });

  test.describe('Step Navigation', () => {
    test('should enable Next button when Step 1 is valid', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Initially Next should be disabled
      await expect(wizardPage.nextButton).toBeDisabled();

      // Fill all required fields
      await step1Page.fillAllRequiredFields({
        cnpj: '33.444.555/0001-03',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo de Teste Navigation',
        nomeFantasia: 'Teste Nav',
        dataConstituicao: '15/03/2024',
        dataInicioAtividade: '20/03/2024',
      });

      // Now Next should be enabled
      await expect(wizardPage.nextButton).toBeEnabled();
    });

    test('should navigate to Step 2 when clicking Next', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '44.555.666/0001-14',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Next Navigation Test',
        nomeFantasia: 'Next Test',
        dataConstituicao: '01/01/2024',
        dataInicioAtividade: '05/01/2024',
      });

      // Click Next
      await wizardPage.clickNext();

      // Verify we're on Step 2
      await expect(wizardPage.stepTitle).toContainText('Classificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(2);

      // Verify Previous button is now enabled
      await expect(wizardPage.previousButton).toBeEnabled();
    });

    test('should navigate back to Step 1 when clicking Previous', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill Step 1 and navigate to Step 2
      await step1Page.fillAllRequiredFields({
        cnpj: '55.666.777/0001-25',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Previous Navigation Test',
        nomeFantasia: 'Prev Test',
        dataConstituicao: '01/02/2024',
        dataInicioAtividade: '10/02/2024',
      });
      await wizardPage.clickNext();

      // Verify on Step 2
      await expect(wizardPage.stepTitle).toContainText('Classificacao');

      // Click Previous
      await wizardPage.clickPrevious();

      // Verify back on Step 1
      await expect(wizardPage.stepTitle).toContainText('Identificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);
    });
  });

  test.describe('Sidebar Navigation', () => {
    test('should allow clicking on completed steps', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      await wizardPage.goto();

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '66.777.888/0001-36',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Sidebar Navigation Test',
        nomeFantasia: 'Sidebar Test',
        dataConstituicao: '01/03/2024',
        dataInicioAtividade: '05/03/2024',
      });
      await wizardPage.clickNext();

      // Complete Step 2
      await step2Page.fillAllRequiredFields({
        classificacaoCvm: 'Renda Fixa',
        publicoAlvo: 'Investidores Qualificados',
      });
      await wizardPage.clickNext();

      // Verify on Step 3
      expect(await wizardPage.getCurrentStepNumber()).toBe(3);

      // Click on Step 1 in sidebar
      await page.locator('.wizard-nav-item').first().click();
      await page.waitForTimeout(300);

      // Verify navigated to Step 1
      await expect(wizardPage.stepTitle).toContainText('Identificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);

      // Click on Step 2 in sidebar
      await page.locator('.wizard-nav-item').nth(1).click();
      await page.waitForTimeout(300);

      // Verify navigated to Step 2
      await expect(wizardPage.stepTitle).toContainText('Classificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(2);
    });

    test('should not allow clicking on pending steps that are not next actionable', async ({ page }) => {
      const wizardPage = new WizardPage(page);

      await wizardPage.goto();

      // Try to click on Step 3 (should not be clickable as Step 1 is incomplete)
      const step3NavItem = page.locator('.wizard-nav-item').nth(2);

      // Verify Step 3 is not clickable (no wizard-nav-item--clickable class)
      const isClickable = await step3NavItem.evaluate((el) => el.classList.contains('wizard-nav-item--clickable'));
      expect(isClickable).toBe(false);

      // Click on it - should stay on Step 1
      await step3NavItem.click();
      await page.waitForTimeout(300);

      // Verify still on Step 1
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);
    });
  });

  test.describe('Step Status Indicators', () => {
    test('should show checkmark for completed steps', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '77.888.999/0001-47',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Status Indicator Test',
        nomeFantasia: 'Status Test',
        dataConstituicao: '01/04/2024',
        dataInicioAtividade: '05/04/2024',
      });

      // Navigate to Step 2
      await wizardPage.clickNext();

      // Verify Step 1 shows checkmark
      const step1Status = await page.locator('.wizard-nav-item').first().locator('.wizard-nav-item__status').textContent();
      expect(step1Status?.trim()).toBe('✓');
    });

    test('should show arrow for current step', async ({ page }) => {
      const wizardPage = new WizardPage(page);

      await wizardPage.goto();

      // Verify Step 1 shows current indicator
      const step1NavItem = page.locator('.wizard-nav-item').first();
      const step1Status = await step1NavItem.locator('.wizard-nav-item__status').textContent();
      expect(step1Status?.trim()).toBe('▸');

      // Verify Step 1 has current class
      const hasCurrentClass = await step1NavItem.evaluate((el) => el.classList.contains('wizard-nav-item--current'));
      expect(hasCurrentClass).toBe(true);
    });

    test('should update stats sidebar correctly', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Check initial stats
      await expect(wizardPage.completedStepsCount).toHaveText('0');
      await expect(wizardPage.currentStepNumber).toHaveText('1');

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '88.999.000/0001-58',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Stats Test',
        nomeFantasia: 'Stats Test',
        dataConstituicao: '01/05/2024',
        dataInicioAtividade: '05/05/2024',
      });
      await wizardPage.clickNext();

      // Check updated stats
      await expect(wizardPage.completedStepsCount).toHaveText('1');
      await expect(wizardPage.currentStepNumber).toHaveText('2');
    });
  });

  test.describe('Progress Tracking', () => {
    test('should update progress percentage as steps are completed', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      await wizardPage.goto();

      // Initial progress
      const initialProgress = await wizardPage.getProgressPercentage();
      expect(initialProgress).toBeLessThanOrEqual(10);

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '99.000.111/0001-69',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Progress Test',
        nomeFantasia: 'Progress Test',
        dataConstituicao: '01/06/2024',
        dataInicioAtividade: '05/06/2024',
      });
      await wizardPage.clickNext();

      // Progress after Step 1
      const step1Progress = await wizardPage.getProgressPercentage();
      expect(step1Progress).toBeGreaterThan(initialProgress);

      // Complete Step 2
      await step2Page.fillAllRequiredFields({
        classificacaoCvm: 'Renda Fixa',
        publicoAlvo: 'Investidores Qualificados',
      });
      await wizardPage.clickNext();

      // Progress after Step 2
      const step2Progress = await wizardPage.getProgressPercentage();
      expect(step2Progress).toBeGreaterThan(step1Progress);
    });
  });
});
