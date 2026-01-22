import { ChangeDetectionStrategy, Component, DestroyRef, HostListener, inject, OnInit, signal, isDevMode, computed, effect } from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DirtyComponent } from './guards/unsaved-changes.guard';
import { WizardStore } from './wizard-store';
import { WIZARD_STEPS, WizardStepId } from './models/wizard.model';
import { WizardDraft } from './models/persistence.model';
import { WizardPersistenceService } from './services/wizard-persistence.service';
import { WizardNavigation } from './components/wizard-navigation/wizard-navigation';
import { RecoveryBanner } from './components/recovery-banner/recovery-banner';
import { SaveStatusIndicator } from './components/save-status-indicator/save-status-indicator';
import { PlaceholderStep } from './steps/placeholder-step/placeholder-step';
import { IdentificacaoStep } from './steps/identificacao-step/identificacao-step';
import { ClassificacaoStep } from './steps/classificacao-step/classificacao-step';
import { CaracteristicasStep } from './steps/caracteristicas-step/caracteristicas-step';
import { ParametrosCotaStep } from './steps/parametros-cota-step/parametros-cota-step';
import { TaxasStep } from './steps/taxas-step/taxas-step';
import { PrazosStep } from './steps/prazos-step/prazos-step';
import { ParametrosFidcStep } from './steps/parametros-fidc-step/parametros-fidc-step';
import { ClassesStep } from './steps/classes-step/classes-step';
import { VinculosStep } from './steps/vinculos-step/vinculos-step';
import { DocumentosStep } from './steps/documentos-step/documentos-step';
import { RevisaoStep } from './steps/revisao-step/revisao-step';
import { PageHeader } from '../../../../layout/page-header/page-header';
import { ToastService } from '../../../../services/toast-service';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AssistenteLightbulbTrigger } from './components/assistente-lightbulb-trigger/assistente-lightbulb-trigger';
import { AssistenteDicasOffcanvas } from './components/assistente-dicas-offcanvas/assistente-dicas-offcanvas';
import { AssistenteService } from './services/assistente.service';
import { WizardContextService } from './services/wizard-context.service';
import { AssistentePanelState, AssistentePanelError, Dica, DicaFeedbackEvent, WizardContexto } from './models/assistente.model';

@Component({
  selector: 'app-wizard-container',
  imports: [
    KeyValuePipe,
    PageHeader,
    WizardNavigation,
    RecoveryBanner,
    SaveStatusIndicator,
    PlaceholderStep,
    IdentificacaoStep,
    ClassificacaoStep,
    CaracteristicasStep,
    ParametrosCotaStep,
    TaxasStep,
    PrazosStep,
    ParametrosFidcStep,
    ClassesStep,
    VinculosStep,
    DocumentosStep,
    RevisaoStep,
    AssistenteLightbulbTrigger,
  ],
  providers: [WizardStore], // Store com escopo do componente
  templateUrl: './wizard-container.html',
  styleUrl: './wizard-container.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WizardContainer implements DirtyComponent, OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toastService = inject(ToastService);
  private readonly persistenceService = inject(WizardPersistenceService);
  private readonly assistenteService = inject(AssistenteService);
  private readonly wizardContextService = inject(WizardContextService);
  private readonly offcanvasService = inject(NgbOffcanvas);
  private readonly destroyRef = inject(DestroyRef);

  // Wizard Store
  readonly store = inject(WizardStore);

  // Dev mode check
  readonly isDevMode = isDevMode();

  // Recovery state
  readonly showRecoveryBanner = signal(false);
  readonly recoveryDraft = signal<WizardDraft | null>(null);

  // Assistente de Dicas state
  readonly assistenteState = signal<AssistentePanelState>('idle');
  readonly dicas = signal<Dica[]>([]);
  readonly dicasFonte = signal<'claude' | 'static' | undefined>(undefined);
  readonly assistenteError = signal<AssistentePanelError | null>(null);

  // Computed signals for lightbulb
  readonly tipCount = computed(() => this.dicas().length);
  readonly hasTips = computed(() => this.dicas().length > 0);

  /**
   * Prevents accidental browser close/refresh when there are unsaved changes.
   * Shows the browser's native "Leave site?" dialog.
   */
  @HostListener('window:beforeunload', ['$event'])
  handleBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.isDirty()) {
      event.preventDefault();
      // Setting returnValue is required for some browsers
      event.returnValue = '';
    }
  }

  // Lista de passos (todos os passos, para referência)
  readonly steps = WIZARD_STEPS;

  // Lista de passos visíveis (filtra condicionais não aplicáveis)
  readonly visibleSteps = this.store.visibleSteps;

  // Computed: Check if fund is FIDC type (delegado ao store)
  readonly isFidc = this.store.isFidc;

  // Signals públicos para template
  readonly currentStep = this.store.currentStep;
  readonly currentStepConfig = this.store.currentStepConfig;
  readonly canGoNext = this.store.canGoNext;
  readonly canGoPrevious = this.store.canGoPrevious;
  readonly canSubmit = this.store.canSubmit;
  readonly isFirstStep = this.store.isFirstStep;
  readonly isLastStep = this.store.isLastStep;
  readonly isSubmitting = this.store.isSubmitting;

  /**
   * Computes the next actionable step ID.
   * This is the first incomplete step that the user can navigate to:
   * - All previous steps must be completed, OR
   * - It's immediately after the current step AND current step is valid
   */
  readonly nextActionableStep = computed((): WizardStepId | null => {
    const current = this.currentStep();
    const completed = this.store.completedSteps();
    const visible = this.visibleSteps();
    const currentIsValid = this.canGoNext();

    // Find the first incomplete step that is reachable
    for (let i = 0; i < visible.length; i++) {
      const step = visible[i];

      // Skip completed steps
      if (completed.has(step.id)) {
        continue;
      }

      // Skip current step
      if (step.id === current) {
        continue;
      }

      // Check if this step is reachable:
      // 1. All previous steps are completed, OR
      // 2. It's immediately after the current step AND current step is valid
      const allPreviousCompleted = visible.slice(0, i).every((s) => completed.has(s.id));
      const isImmediatelyAfterCurrent =
        i > 0 && visible[i - 1].id === current && currentIsValid;

      if (allPreviousCompleted || isImmediatelyAfterCurrent) {
        return step.id;
      }
    }

    return null;
  });

  /**
   * Checks if a step is the next actionable step
   */
  isStepActionable(stepId: WizardStepId): boolean {
    return stepId === this.nextActionableStep();
  }

  /**
   * Checks if a step can be clicked (completed, current, or actionable)
   */
  isStepClickable(stepId: WizardStepId): boolean {
    return (
      this.store.completedSteps().has(stepId) ||
      stepId === this.currentStep() ||
      stepId === this.nextActionableStep()
    );
  }

  /**
   * DirtyComponent interface implementation.
   * Returns true if there are unsaved changes and we're not currently submitting.
   * Used by unsavedChangesGuard and beforeunload handler.
   */
  isDirty(): boolean {
    return this.store.isDirty() && !this.store.isSubmitting();
  }

  /**
   * Constructor: Sets up the subscription to contexto$ for contextual tips.
   */
  constructor() {
    // Note: contexto$ subscription is set up in ngOnInit after store is available
  }

  /**
   * Load tips for the given wizard step (static tips only).
   */
  private loadDicasForStep(stepKey: string): void {
    this.assistenteState.set('loading');
    this.assistenteError.set(null);

    this.assistenteService.obterDicasPorEtapa(stepKey)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.dicas.set(response.dicas);
          this.dicasFonte.set(response.fonte);
          this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
        },
        error: (err) => {
          console.error('Error loading assistente tips:', err);
          this.assistenteError.set({
            message: 'Não foi possível carregar as dicas.',
            canRetry: true,
          });
          this.assistenteState.set('error');
        },
      });
  }

  /**
   * Load contextual tips using WizardContexto.
   * Uses obterDicasComContexto with retry and fallback logic.
   */
  private loadContextualDicas(contexto: WizardContexto): void {
    this.assistenteState.set('loading');
    this.assistenteError.set(null);

    this.assistenteService.obterDicasComContexto(contexto)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.dicas.set(response.dicas);
          this.dicasFonte.set(response.fonte);
          this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
        },
        error: (err) => {
          console.error('Error loading contextual tips:', err);
          this.assistenteError.set({
            message: 'Não foi possível carregar as dicas.',
            canRetry: true,
          });
          this.assistenteState.set('error');
        },
      });
  }

  /**
   * Retry loading tips for the current step.
   * Clears cache before reloading to ensure fresh data.
   */
  onRetryLoadDicas(): void {
    this.assistenteService.limparCache();
    const stepConfig = this.currentStepConfig();
    if (stepConfig) {
      this.loadDicasForStep(stepConfig.key);
    }
  }

  /**
   * Open the assistente dicas offcanvas panel.
   */
  openAssistenteOffcanvas(): void {
    const ref = this.offcanvasService.open(AssistenteDicasOffcanvas, {
      position: 'end',
      panelClass: 'assistente-offcanvas',
      ariaLabelledBy: 'offcanvas-assistente-title',
    });

    const instance = ref.componentInstance;
    instance.titulo = 'Dicas para ' + this.currentStepConfig()?.label;
    instance.state = this.assistenteState();
    instance.dicas = this.dicas();
    instance.fonte = this.dicasFonte();
    instance.error = this.assistenteError();

    instance.retryRequested
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.onRetryLoadDicas();
      });

    instance.feedbackSubmitted
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event: DicaFeedbackEvent) => {
        this.onDicaFeedback(event);
      });
  }

  /**
   * Handle feedback submitted from assistente dicas.
   * Submits feedback to backend API.
   */
  onDicaFeedback(event: DicaFeedbackEvent): void {
    if (event.feedback === null) {
      return; // No feedback to submit
    }

    const stepConfig = this.currentStepConfig();
    const util = event.feedback === 'positive';

    this.assistenteService
      .registrarFeedback(event.dicaId, util, {
        etapa: stepConfig?.id,
        tipoFundo: undefined, // TODO: Get from store when available
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  /**
   * Initialize the wizard:
   * 1. Subscribe to contexto$ for contextual tips (Slice 12)
   * 2. Cleanup stale drafts (older than 7 days)
   * 3. Check for existing draft (from route param or most recent)
   * 4. Show recovery banner if draft found, otherwise start fresh
   */
  async ngOnInit(): Promise<void> {
    // Subscribe to contexto$ for contextual tips
    this.wizardContextService.connectToStore(this.store)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((contexto) => {
        this.loadContextualDicas(contexto);
      });

    // Cleanup stale drafts first (older than 7 days)
    await this.persistenceService.cleanupStaleDrafts(7);

    // Check for existing draft (from route param or most recent)
    const draftIdFromRoute = this.route.snapshot.queryParamMap.get('draftId');

    const draft = draftIdFromRoute
      ? await this.persistenceService.loadDraft(draftIdFromRoute)
      : await this.persistenceService.getMostRecentDraft();

    if (draft && this.isDraftValid(draft)) {
      this.recoveryDraft.set(draft);
      this.showRecoveryBanner.set(true);
    } else {
      // No valid draft found, start fresh
      this.store.initializeDraft();
    }
  }

  /**
   * Check if a draft is still valid (not older than 7 days)
   */
  private isDraftValid(draft: WizardDraft): boolean {
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
    return Date.now() - draft.updatedAt.getTime() < maxAge;
  }

  /**
   * Restore the saved draft and hide the recovery banner.
   * Awaits the async loadDraft() to ensure data is fully loaded before showing toast.
   */
  async restoreDraft(): Promise<void> {
    const draft = this.recoveryDraft();
    if (!draft) return;

    const success = await this.store.loadDraft(draft.id);

    this.showRecoveryBanner.set(false);

    if (success) {
      this.toastService.success('Rascunho restaurado com sucesso');
    } else {
      this.toastService.error('Erro ao restaurar rascunho. Iniciando novo cadastro.');
      this.store.initializeDraft();
    }
  }

  /**
   * Discard the saved draft and start fresh
   */
  dismissRecovery(): void {
    const draft = this.recoveryDraft();
    if (draft) {
      this.persistenceService.deleteDraft(draft.id);
    }
    this.recoveryDraft.set(null);
    this.showRecoveryBanner.set(false);
    this.store.initializeDraft();
  }

  /**
   * Retry auto-save after an error
   */
  retrySave(): void {
    this.store.retryAutoSave();
  }

  /**
   * Handler do clique em um passo no stepper
   */
  onStepClick(stepId: number): void {
    this.store.goToStep(stepId as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11);
  }

  /**
   * Handler do botão Anterior
   */
  onPrevious(): void {
    this.store.goPrevious();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Handler do botão Próximo
   */
  onNext(): void {
    this.store.goNext();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Handler do botão Cancelar
   */
  onCancel(): void {
    if (!this.isDirty() || confirm('Existem alterações não salvas. Deseja realmente sair?')) {
      this.router.navigate(['/cadastro']);
    }
  }

  /**
   * Handler do botão Salvar Fundo (submissão final)
   */
  async onSubmit(): Promise<void> {
    if (!this.canSubmit()) {
      this.toastService.warning('Complete todos os passos antes de salvar');
      return;
    }

    this.store.setSubmitting(true);

    // Simular submissão (API será implementada no passo de Mock API)
    setTimeout(async () => {
      this.toastService.success('Fundo cadastrado com sucesso!');
      this.store.markAsPristine();
      this.store.setSubmitting(false);

      // Delete the draft after successful submission
      await this.store.deleteDraft();

      // Redirecionar para lista de fundos (a ser implementada)
      this.router.navigate(['/cadastro/fundos']);
    }, 1500);
  }
}
