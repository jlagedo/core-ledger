import { test, expect } from '@playwright/test';
import { WizardPage, IdentificacaoStepPage, ClassificacaoStepPage } from '../page-objects/wizard.page';

/**
 * Test data for Step 1 (Identificacao)
 */
const step1Data = {
  cnpj: '11.222.333/0001-81',
  tipoFundo: 'FI - Fundo de Investimento',
  razaoSocial: 'Fundo de Investimento Teste SA',
  nomeFantasia: 'Fundo Teste',
  nomeCurto: 'FI-TESTE',
  dataConstituicao: '01/01/2024',
  dataInicioAtividade: '15/01/2024',
};

/**
 * Test data for Step 2 (Classificacao)
 */
const step2Data = {
  classificacaoCvm: 'Renda Fixa',
  publicoAlvo: 'Investidores Qualificados',
  tributacao: 'Longo Prazo',
};

test.describe('Fund Wizard - Data Persistence', () => {
  test.describe('Step Navigation Data Persistence', () => {
    test('should preserve data when navigating between Step 1 and Step 2', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);
      const step2Page = new ClassificacaoStepPage(page);

      // 1. Navigate to the wizard
      await wizardPage.goto();

      // 2. Verify we're on Step 1 (Identificacao)
      await expect(wizardPage.stepTitle).toContainText('Identificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);

      // 3. Fill CNPJ and wait for validation
      await step1Page.fillCnpj(step1Data.cnpj);
      await step1Page.waitForCnpjValidation();

      // 4. Verify CNPJ is valid
      await expect(step1Page.cnpjValidMessage).toBeVisible();

      // 5. Select Tipo de Fundo
      await step1Page.selectTipoFundo(step1Data.tipoFundo);

      // 6. Verify Nome Curto is auto-filled with 'FI' prefix
      const nomeCurtoValue = await step1Page.nomeCurtoField.inputValue();
      expect(nomeCurtoValue).toBe('FI');

      // 7. Fill remaining Step 1 fields
      await step1Page.fillRazaoSocial(step1Data.razaoSocial);
      await step1Page.fillNomeFantasia(step1Data.nomeFantasia);
      await step1Page.fillNomeCurto(step1Data.nomeCurto);
      await step1Page.fillDataConstituicao(step1Data.dataConstituicao);
      await step1Page.fillDataInicioAtividade(step1Data.dataInicioAtividade);

      // Trigger blur to complete form interaction
      await step1Page.dataInicioAtividadeField.blur();
      await page.waitForTimeout(500);

      // 8. Verify Next button is enabled
      await expect(wizardPage.nextButton).toBeEnabled();

      // 9. Verify Step 1 shows checkmark in sidebar
      const step1Status = await page.locator('.wizard-nav-item').first().locator('.wizard-nav-item__status').textContent();
      expect(step1Status).toContain('✓');

      // 10. Verify progress is approximately 10%
      const progress = await wizardPage.getProgressPercentage();
      expect(progress).toBeGreaterThanOrEqual(9);
      expect(progress).toBeLessThanOrEqual(15);

      // 11. Click Next to go to Step 2
      await wizardPage.clickNext();

      // 12. Verify we're on Step 2 (Classificacao)
      await expect(wizardPage.stepTitle).toContainText('Classificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(2);

      // 13. Verify Tributacao is pre-filled with 'Longo Prazo' (based on FI fund type)
      const tributacaoValue = await step2Page.getSelectedOptionText(step2Page.tributacaoSelect);
      expect(tributacaoValue).toContain('Longo Prazo');

      // 14. Fill Step 2 fields
      await step2Page.selectClassificacaoCvm(step2Data.classificacaoCvm);
      await step2Page.waitForAnbimaOptions();
      await step2Page.selectPublicoAlvo(step2Data.publicoAlvo);

      // 15. Verify Next button is enabled
      await expect(wizardPage.nextButton).toBeEnabled();

      // 16. Verify Step 2 shows checkmark
      const step2NavItem = page.locator('.wizard-nav-item').nth(1);
      const step2StatusText = await step2NavItem.locator('.wizard-nav-item__status').textContent();
      expect(step2StatusText).toContain('✓');

      // 17. Verify progress is approximately 20%
      const progress2 = await wizardPage.getProgressPercentage();
      expect(progress2).toBeGreaterThanOrEqual(18);
      expect(progress2).toBeLessThanOrEqual(25);

      // 18. Click Previous to go back to Step 1
      await wizardPage.clickPrevious();

      // 19. Verify we're back on Step 1
      await expect(wizardPage.stepTitle).toContainText('Identificacao');
      expect(await wizardPage.getCurrentStepNumber()).toBe(1);

      // 20. Verify all Step 1 data is preserved
      const preservedValues = await step1Page.getFieldValues();
      expect(preservedValues.cnpj).toBe(step1Data.cnpj);
      expect(preservedValues.razaoSocial).toBe(step1Data.razaoSocial);
      expect(preservedValues.nomeFantasia).toBe(step1Data.nomeFantasia);
      expect(preservedValues.nomeCurto).toBe(step1Data.nomeCurto);
      expect(preservedValues.dataConstituicao).toBe(step1Data.dataConstituicao);
      expect(preservedValues.dataInicioAtividade).toBe(step1Data.dataInicioAtividade);

      // 21. Verify Tipo de Fundo is still selected
      const tipoFundoSelectedText = await page.locator('#tipoFundo option:checked').textContent();
      expect(tipoFundoSelectedText).toContain('FI');

      // 22. Wait for CNPJ re-validation (if triggered)
      await step1Page.waitForCnpjValidation();

      // 23. Navigate to Step 2 using sidebar
      await page.locator('.wizard-nav-item').nth(1).click();
      await page.waitForTimeout(300);

      // 24. Verify we're on Step 2
      await expect(wizardPage.stepTitle).toContainText('Classificacao');

      // 25. Verify all Step 2 data is preserved
      const step2Values = await step2Page.getFieldValues();

      // Verify Classificacao CVM
      const cvmText = await step2Page.getSelectedOptionText(step2Page.classificacaoCvmSelect);
      expect(cvmText).toContain('Renda Fixa');

      // Verify Publico Alvo
      const publicoText = await step2Page.getSelectedOptionText(step2Page.publicoAlvoSelect);
      expect(publicoText).toContain('Investidores Qualificados');

      // Verify Tributacao
      const tributacao2 = await step2Page.getSelectedOptionText(step2Page.tributacaoSelect);
      expect(tributacao2).toContain('Longo Prazo');
    });

    test('should preserve Step 1 data after multiple back-and-forth navigations', async ({ page }) => {
      const wizardPage = new WizardPage(page);
      const step1Page = new IdentificacaoStepPage(page);

      // Navigate to wizard
      await wizardPage.goto();

      // Fill Step 1
      await step1Page.fillAllRequiredFields({
        cnpj: '22.333.444/0001-92',
        tipoFundo: 'FIC - Fundo de Investimento em Cotas',
        razaoSocial: 'Fundo de Investimento em Cotas Teste',
        nomeFantasia: 'FIC Teste',
        dataConstituicao: '10/06/2023',
        dataInicioAtividade: '01/07/2023',
        nomeCurto: 'FIC-TESTE-01',
      });

      // Navigate forward
      await wizardPage.clickNext();
      await expect(wizardPage.stepTitle).toContainText('Classificacao');

      // Navigate back
      await wizardPage.clickPrevious();
      await expect(wizardPage.stepTitle).toContainText('Identificacao');

      // Verify first round of data preservation
      let values = await step1Page.getFieldValues();
      expect(values.cnpj).toBe('22.333.444/0001-92');
      expect(values.nomeCurto).toBe('FIC-TESTE-01');

      // Navigate forward again
      await wizardPage.clickNext();
      await expect(wizardPage.stepTitle).toContainText('Classificacao');

      // Navigate back again
      await wizardPage.clickPrevious();
      await expect(wizardPage.stepTitle).toContainText('Identificacao');

      // Verify second round of data preservation
      values = await step1Page.getFieldValues();
      expect(values.cnpj).toBe('22.333.444/0001-92');
      expect(values.razaoSocial).toBe('Fundo de Investimento em Cotas Teste');
      expect(values.nomeFantasia).toBe('FIC Teste');
      expect(values.nomeCurto).toBe('FIC-TESTE-01');
      expect(values.dataConstituicao).toBe('10/06/2023');
      expect(values.dataInicioAtividade).toBe('01/07/2023');
    });
  });
});
