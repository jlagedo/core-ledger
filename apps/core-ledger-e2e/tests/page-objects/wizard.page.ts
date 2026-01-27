import { type Locator, type Page, expect } from '@playwright/test';

/**
 * Page Object for the Fund Registration Wizard (Cadastro de Fundo)
 */
export class WizardPage {
  readonly page: Page;

  // Header elements
  readonly pageTitle: Locator;
  readonly progressBadge: Locator;
  readonly saveStatusIndicator: Locator;

  // Step card elements
  readonly stepIndicator: Locator;
  readonly stepTitle: Locator;
  readonly stepSubtitle: Locator;

  // Navigation buttons
  readonly nextButton: Locator;
  readonly previousButton: Locator;
  readonly submitButton: Locator;
  readonly cancelButton: Locator;

  // Sidebar navigation
  readonly sidebarNavItems: Locator;

  // Status sidebar
  readonly completedStepsCount: Locator;
  readonly pendingStepsCount: Locator;
  readonly currentStepNumber: Locator;
  readonly totalStepsCount: Locator;

  constructor(page: Page) {
    this.page = page;

    // Header
    this.pageTitle = page.locator('app-page-header').getByText('Cadastro de Fundo');
    this.progressBadge = page.locator('.wizard-progress-badge');
    this.saveStatusIndicator = page.locator('app-save-status-indicator');

    // Step card
    this.stepIndicator = page.locator('.wizard-card__step-indicator');
    this.stepTitle = page.locator('.wizard-card__title');
    this.stepSubtitle = page.locator('.wizard-card__subtitle');

    // Navigation
    this.nextButton = page.getByRole('button', { name: /Próximo/i });
    this.previousButton = page.getByRole('button', { name: /Anterior/i });
    this.submitButton = page.getByRole('button', { name: /Submeter|Finalizar/i });
    this.cancelButton = page.getByRole('button', { name: /Cancelar/i });

    // Sidebar
    this.sidebarNavItems = page.locator('.wizard-nav-item');

    // Status
    this.completedStepsCount = page.locator('.wizard-stat__value--success');
    this.pendingStepsCount = page.locator('.wizard-stat__value--pending');
    this.currentStepNumber = page.locator('.wizard-stat__value--current');
    this.totalStepsCount = page.locator('.wizard-stat').last().locator('.wizard-stat__value');
  }

  /**
   * Navigate to the wizard page
   */
  async goto() {
    await this.page.goto('/cadastro/fundos/novo');
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Get the current step number from the step indicator
   */
  async getCurrentStepNumber(): Promise<number> {
    const text = await this.stepIndicator.textContent();
    return parseInt(text?.trim() || '0', 10);
  }

  /**
   * Get the progress percentage from the badge
   */
  async getProgressPercentage(): Promise<number> {
    const text = await this.progressBadge.textContent();
    const match = text?.match(/(\d+)%/);
    return match ? parseInt(match[1], 10) : 0;
  }

  /**
   * Click the Next button and wait for step transition
   */
  async clickNext() {
    await this.nextButton.click();
    await this.page.waitForTimeout(300); // Wait for animation
  }

  /**
   * Click the Previous button and wait for step transition
   */
  async clickPrevious() {
    await this.previousButton.click();
    await this.page.waitForTimeout(300);
  }

  /**
   * Navigate to a specific step using sidebar navigation
   */
  async navigateToStep(stepNumber: number) {
    const stepItem = this.page.locator(`.wizard-nav-item:has-text("${stepNumber.toString().padStart(2, '0')}")`);
    await stepItem.click();
    await this.page.waitForTimeout(300);
  }

  /**
   * Check if a step is completed in the sidebar (has checkmark)
   */
  async isStepCompleted(stepNumber: number): Promise<boolean> {
    const stepItem = this.sidebarNavItems.filter({ hasText: stepNumber.toString().padStart(2, '0') });
    const status = await stepItem.locator('.wizard-nav-item__status').textContent();
    return status?.includes('✓') || false;
  }

  /**
   * Check if a step is the current step in the sidebar
   */
  async isStepCurrent(stepNumber: number): Promise<boolean> {
    const stepItem = this.sidebarNavItems.filter({ hasText: stepNumber.toString().padStart(2, '0') });
    const hasCurrentClass = await stepItem.evaluate((el) => el.classList.contains('wizard-nav-item--current'));
    return hasCurrentClass;
  }

  /**
   * Verify step validation error message
   */
  async hasStepValidationError(fieldName: string, errorMessage: string): Promise<boolean> {
    const errorLocator = this.page.locator(`.step-field:has([formcontrolname="${fieldName}"]) .step-field__error`);
    const errorText = await errorLocator.textContent();
    return errorText?.includes(errorMessage) || false;
  }

  /**
   * Verify field is valid (has green checkmark styling)
   */
  async isFieldValid(fieldId: string): Promise<boolean> {
    const field = this.page.locator(`#${fieldId}`);
    return await field.evaluate((el) => el.classList.contains('is-valid'));
  }

  /**
   * Verify field is invalid (has red error styling)
   */
  async isFieldInvalid(fieldId: string): Promise<boolean> {
    const field = this.page.locator(`#${fieldId}`);
    return await field.evaluate((el) => el.classList.contains('is-invalid'));
  }
}

/**
 * Page Object for Step 1: Identificacao (Fund Identification)
 */
export class IdentificacaoStepPage {
  readonly page: Page;

  // Form fields
  readonly cnpjField: Locator;
  readonly tipoFundoSelect: Locator;
  readonly razaoSocialField: Locator;
  readonly nomeFantasiaField: Locator;
  readonly nomeCurtoField: Locator;
  readonly dataConstituicaoField: Locator;
  readonly dataInicioAtividadeField: Locator;

  // Validation feedback
  readonly cnpjSpinner: Locator;
  readonly cnpjValidMessage: Locator;
  readonly cnpjErrorMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    // Fields
    this.cnpjField = page.locator('#cnpj');
    this.tipoFundoSelect = page.locator('#tipoFundo');
    this.razaoSocialField = page.locator('#razaoSocial');
    this.nomeFantasiaField = page.locator('#nomeFantasia');
    this.nomeCurtoField = page.locator('#nomeCurto');
    this.dataConstituicaoField = page.locator('#dataConstituicao');
    this.dataInicioAtividadeField = page.locator('#dataInicioAtividade');

    // Validation
    this.cnpjSpinner = page.locator('.step-field__spinner');
    this.cnpjValidMessage = page.locator('.step-field__success').filter({ hasText: 'CNPJ valido e disponivel' });
    this.cnpjErrorMessage = page.locator('.step-field:has(#cnpj) .step-field__error');
  }

  /**
   * Fill the CNPJ field with formatting
   */
  async fillCnpj(cnpj: string) {
    await this.cnpjField.fill(cnpj);
    // Trigger blur to start validation
    await this.cnpjField.blur();
  }

  /**
   * Wait for CNPJ validation to complete
   */
  async waitForCnpjValidation() {
    // Wait for spinner to appear (if it will)
    await this.page.waitForTimeout(500);
    // Wait for spinner to disappear
    await this.cnpjSpinner.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    // Additional wait for validation result to render
    await this.page.waitForTimeout(500);
  }

  /**
   * Select fund type from dropdown
   */
  async selectTipoFundo(tipoFundo: string) {
    await this.tipoFundoSelect.selectOption({ label: new RegExp(tipoFundo) });
  }

  /**
   * Fill the Razao Social field
   */
  async fillRazaoSocial(value: string) {
    await this.razaoSocialField.fill(value);
  }

  /**
   * Fill the Nome Fantasia field
   */
  async fillNomeFantasia(value: string) {
    await this.nomeFantasiaField.fill(value);
  }

  /**
   * Fill the Nome Curto field
   */
  async fillNomeCurto(value: string) {
    await this.nomeCurtoField.fill(value);
  }

  /**
   * Fill date using the input field (format: dd/mm/yyyy)
   */
  async fillDataConstituicao(date: string) {
    await this.dataConstituicaoField.fill(date);
  }

  /**
   * Fill date using the input field (format: dd/mm/yyyy)
   */
  async fillDataInicioAtividade(date: string) {
    await this.dataInicioAtividadeField.fill(date);
  }

  /**
   * Fill all required fields for Step 1
   */
  async fillAllRequiredFields(data: {
    cnpj: string;
    tipoFundo: string;
    razaoSocial: string;
    nomeFantasia: string;
    dataConstituicao: string;
    dataInicioAtividade: string;
    nomeCurto?: string;
  }) {
    await this.fillCnpj(data.cnpj);
    await this.waitForCnpjValidation();
    await this.selectTipoFundo(data.tipoFundo);
    await this.fillRazaoSocial(data.razaoSocial);
    await this.fillNomeFantasia(data.nomeFantasia);
    if (data.nomeCurto) {
      await this.fillNomeCurto(data.nomeCurto);
    }
    await this.fillDataConstituicao(data.dataConstituicao);
    await this.fillDataInicioAtividade(data.dataInicioAtividade);
    // Trigger final blur
    await this.dataInicioAtividadeField.blur();
    await this.page.waitForTimeout(300);
  }

  /**
   * Get current field values
   */
  async getFieldValues() {
    return {
      cnpj: await this.cnpjField.inputValue(),
      tipoFundo: await this.tipoFundoSelect.inputValue(),
      razaoSocial: await this.razaoSocialField.inputValue(),
      nomeFantasia: await this.nomeFantasiaField.inputValue(),
      nomeCurto: await this.nomeCurtoField.inputValue(),
      dataConstituicao: await this.dataConstituicaoField.inputValue(),
      dataInicioAtividade: await this.dataInicioAtividadeField.inputValue(),
    };
  }
}

/**
 * Page Object for Step 2: Classificacao (Fund Classification)
 */
export class ClassificacaoStepPage {
  readonly page: Page;

  // Form fields
  readonly classificacaoCvmSelect: Locator;
  readonly classificacaoAnbimaSelect: Locator;
  readonly codigoAnbimaField: Locator;
  readonly publicoAlvoSelect: Locator;
  readonly tributacaoSelect: Locator;

  // Loading indicator
  readonly anbimaSpinner: Locator;

  constructor(page: Page) {
    this.page = page;

    // Fields
    this.classificacaoCvmSelect = page.locator('#classificacaoCvm');
    this.classificacaoAnbimaSelect = page.locator('#classificacaoAnbima');
    this.codigoAnbimaField = page.locator('#codigoAnbima');
    this.publicoAlvoSelect = page.locator('#publicoAlvo');
    this.tributacaoSelect = page.locator('#tributacao');

    // Loading
    this.anbimaSpinner = page.locator('.step-field:has(#classificacaoAnbima) .step-field__spinner');
  }

  /**
   * Select CVM Classification
   */
  async selectClassificacaoCvm(option: string) {
    await this.classificacaoCvmSelect.selectOption({ label: new RegExp(option) });
  }

  /**
   * Wait for ANBIMA options to load
   */
  async waitForAnbimaOptions() {
    await this.page.waitForTimeout(500);
    await this.anbimaSpinner.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(300);
  }

  /**
   * Select ANBIMA Classification
   */
  async selectClassificacaoAnbima(option: string) {
    await this.waitForAnbimaOptions();
    await this.classificacaoAnbimaSelect.selectOption({ label: new RegExp(option) });
  }

  /**
   * Select Publico Alvo
   */
  async selectPublicoAlvo(option: string) {
    await this.publicoAlvoSelect.selectOption({ label: new RegExp(option) });
  }

  /**
   * Select Tributacao regime
   */
  async selectTributacao(option: string) {
    await this.tributacaoSelect.selectOption({ label: new RegExp(option) });
  }

  /**
   * Fill all required fields for Step 2
   */
  async fillAllRequiredFields(data: {
    classificacaoCvm: string;
    publicoAlvo: string;
    tributacao?: string;
    classificacaoAnbima?: string;
  }) {
    await this.selectClassificacaoCvm(data.classificacaoCvm);
    await this.waitForAnbimaOptions();
    await this.selectPublicoAlvo(data.publicoAlvo);
    if (data.tributacao) {
      await this.selectTributacao(data.tributacao);
    }
    if (data.classificacaoAnbima) {
      await this.selectClassificacaoAnbima(data.classificacaoAnbima);
    }
    await this.page.waitForTimeout(300);
  }

  /**
   * Get current field values
   */
  async getFieldValues() {
    return {
      classificacaoCvm: await this.classificacaoCvmSelect.inputValue(),
      classificacaoAnbima: await this.classificacaoAnbimaSelect.inputValue(),
      codigoAnbima: await this.codigoAnbimaField.inputValue(),
      publicoAlvo: await this.publicoAlvoSelect.inputValue(),
      tributacao: await this.tributacaoSelect.inputValue(),
    };
  }

  /**
   * Get the selected option text for a select element
   */
  async getSelectedOptionText(selectLocator: Locator): Promise<string> {
    return await selectLocator.evaluate((select: HTMLSelectElement) => {
      return select.options[select.selectedIndex]?.text || '';
    });
  }
}
