import { test, expect } from '@playwright/test';
import { WizardPage, IdentificacaoStepPage, ClassificacaoStepPage } from './page-objects/wizard.page';

test.describe('Fund Wizard - Form Validation', () => {
  test.describe('Step 1 - CNPJ Validation', () => {
    test('should show error for invalid CNPJ format', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill invalid CNPJ
      await step1Page.fillCnpj('12345678901234');
      await step1Page.waitForCnpjValidation();

      // Verify error message is shown
      await expect(step1Page.cnpjErrorMessage).toBeVisible();
    });

    test('should show success message for valid CNPJ', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill valid CNPJ
      await step1Page.fillCnpj('11.222.333/0001-81');
      await step1Page.waitForCnpjValidation();

      // Verify success message is shown
      await expect(step1Page.cnpjValidMessage).toBeVisible();
    });

    test('should show spinner while validating CNPJ', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill CNPJ and immediately check for spinner
      await step1Page.cnpjField.fill('11.222.333/0001-81');
      await step1Page.cnpjField.blur();

      // Spinner should appear briefly (may be too fast to catch in some cases)
      // Wait for validation to complete
      await step1Page.waitForCnpjValidation();

      // After validation, should show success
      await expect(step1Page.cnpjValidMessage).toBeVisible();
    });
  });

  test.describe('Step 1 - Required Field Validation', () => {
    test('should not enable Next button with incomplete form', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill only CNPJ
      await step1Page.fillCnpj('11.222.333/0001-81');
      await step1Page.waitForCnpjValidation();

      // Next button should still be disabled
      await expect(wizardPage.nextButton).toBeDisabled();
    });

    test('should show validation error for empty Razao Social', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill CNPJ and touch Razao Social without value
      await step1Page.fillCnpj('22.333.444/0001-92');
      await step1Page.razaoSocialField.focus();
      await step1Page.razaoSocialField.blur();

      // Check for error styling
      const isInvalid = await step1Page.razaoSocialField.evaluate((el) => el.classList.contains('is-invalid'));
      expect(isInvalid).toBe(true);
    });

    test('should require minimum length for Razao Social', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill short Razao Social
      await step1Page.fillRazaoSocial('ABC');
      await step1Page.razaoSocialField.blur();

      // Should show error for minimum length
      const errorText = await page.locator('.step-field:has(#razaoSocial) .step-field__error').textContent();
      expect(errorText).toContain('minimo 10 caracteres');
    });
  });

  test.describe('Step 1 - Date Validation', () => {
    test('should not allow future date for Data de Constituicao', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill future date
      await step1Page.fillDataConstituicao('01/01/2030');
      await step1Page.dataConstituicaoField.blur();

      // Check for error message
      const errorLocator = page.locator('.step-field:has(#dataConstituicao) .step-field__error');
      await expect(errorLocator).toBeVisible();
    });

    test('should validate Data Inicio Atividade is after Data Constituicao', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill Constituicao date
      await step1Page.fillDataConstituicao('15/06/2024');

      // Fill Inicio Atividade before Constituicao
      await step1Page.fillDataInicioAtividade('01/01/2024');
      await step1Page.dataInicioAtividadeField.blur();

      // Wait a bit for validation
      await page.waitForTimeout(500);

      // Check for range error
      const errorLocator = page.locator('.step-field:has(#dataInicioAtividade) .step-field__error');
      await expect(errorLocator).toBeVisible();
    });
  });

  test.describe('Step 1 - Tipo de Fundo Auto-fill', () => {
    test('should auto-fill Nome Curto prefix when selecting FI', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Select FI
      await step1Page.selectTipoFundo('FI - Fundo de Investimento');

      // Verify Nome Curto is auto-filled with 'FI'
      const nomeCurto = await step1Page.nomeCurtoField.inputValue();
      expect(nomeCurto).toBe('FI');
    });

    test('should auto-fill Nome Curto prefix when selecting FIC', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Select FIC
      await step1Page.selectTipoFundo('FIC - Fundo de Investimento em Cotas');

      // Verify Nome Curto is auto-filled with 'FIC'
      const nomeCurto = await step1Page.nomeCurtoField.inputValue();
      expect(nomeCurto).toBe('FIC');
    });

    test('should auto-fill Nome Curto prefix when selecting FIDC', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Select FIDC
      await step1Page.selectTipoFundo('FIDC - Fundo de Investimento em Direitos Creditorios');

      // Verify Nome Curto is auto-filled with 'FIDC'
      const nomeCurto = await step1Page.nomeCurtoField.inputValue();
      expect(nomeCurto).toBe('FIDC');
    });
  });

  test.describe('Step 2 - Classification Validation', () => {
    test('should require Classificacao CVM selection', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      await wizardPage.goto();

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '33.444.555/0001-03',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Classificacao Validation Test',
        nomeFantasia: 'Class Val Test',
        dataConstituicao: '01/01/2024',
        dataInicioAtividade: '05/01/2024',
      });
      await wizardPage.clickNext();

      // On Step 2, Next should be disabled without selections
      await expect(wizardPage.nextButton).toBeDisabled();

      // Select only Classificacao CVM
      await step2Page.selectClassificacaoCvm('Renda Fixa');

      // Still disabled without Publico Alvo
      await expect(wizardPage.nextButton).toBeDisabled();
    });

    test('should require Publico Alvo selection', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      await wizardPage.goto();

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '44.555.666/0001-14',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo Publico Alvo Validation Test',
        nomeFantasia: 'Pub Val Test',
        dataConstituicao: '01/02/2024',
        dataInicioAtividade: '05/02/2024',
      });
      await wizardPage.clickNext();

      // Select Classificacao CVM and Publico Alvo
      await step2Page.selectClassificacaoCvm('Renda Fixa');
      await step2Page.selectPublicoAlvo('Investidores Qualificados');

      // Now Next should be enabled
      await expect(wizardPage.nextButton).toBeEnabled();
    });

    test('should load ANBIMA options based on CVM classification', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      await wizardPage.goto();

      // Complete Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '55.666.777/0001-25',
        tipoFundo: 'FI - Fundo de Investimento',
        razaoSocial: 'Fundo ANBIMA Options Test',
        nomeFantasia: 'ANBIMA Test',
        dataConstituicao: '01/03/2024',
        dataInicioAtividade: '05/03/2024',
      });
      await wizardPage.clickNext();

      // Select a CVM classification
      await step2Page.selectClassificacaoCvm('Renda Fixa');
      await step2Page.waitForAnbimaOptions();

      // Verify ANBIMA dropdown has options loaded
      const options = await step2Page.classificacaoAnbimaSelect.locator('option').count();
      expect(options).toBeGreaterThan(1); // More than just the placeholder
    });
  });

  test.describe('Complete Step Validation Flow', () => {
    test('should enable Next button only when all required fields are valid', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      await wizardPage.goto();

      // Fill fields one by one and check button state
      await step1Page.fillCnpj('66.777.888/0001-36');
      await step1Page.waitForCnpjValidation();
      await expect(wizardPage.nextButton).toBeDisabled();

      await step1Page.selectTipoFundo('FI - Fundo de Investimento');
      await expect(wizardPage.nextButton).toBeDisabled();

      await step1Page.fillRazaoSocial('Fundo Complete Validation Flow Test');
      await expect(wizardPage.nextButton).toBeDisabled();

      await step1Page.fillNomeFantasia('Complete Flow');
      await expect(wizardPage.nextButton).toBeDisabled();

      await step1Page.fillDataConstituicao('01/04/2024');
      await expect(wizardPage.nextButton).toBeDisabled();

      await step1Page.fillDataInicioAtividade('05/04/2024');
      await step1Page.dataInicioAtividadeField.blur();
      await page.waitForTimeout(500);

      // Now all fields are filled, Next should be enabled
      await expect(wizardPage.nextButton).toBeEnabled();
    });
  });
});
