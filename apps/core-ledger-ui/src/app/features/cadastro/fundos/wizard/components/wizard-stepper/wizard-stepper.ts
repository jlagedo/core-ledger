import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { WizardStepConfig, WizardStepId, StepValidation, StepStatus } from '../../models/wizard.model';

@Component({
  selector: 'app-wizard-stepper',
  templateUrl: './wizard-stepper.html',
  styleUrl: './wizard-stepper.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WizardStepper {
  // Inputs
  steps = input.required<WizardStepConfig[]>();
  currentStep = input.required<WizardStepId>();
  completedSteps = input.required<Set<WizardStepId>>();
  stepValidation = input.required<Record<WizardStepId, StepValidation>>();
  /** Whether the current step form is valid (enables actionable highlight on next step) */
  currentStepValid = input<boolean>(false);

  // Outputs
  stepClick = output<WizardStepId>();

  /**
   * Calcula o percentual de progresso (0-100)
   */
  progressPercentage = computed(() => {
    const completed = this.completedSteps().size;
    const total = this.steps().length;
    return Math.round((completed / total) * 100);
  });

  /**
   * Gera a barra ASCII de progresso
   * Ex: [======>      ] 40%
   */
  progressBar = computed(() => {
    const percentage = this.progressPercentage();
    const barWidth = 12; // caracteres na barra
    const filled = Math.floor((percentage / 100) * barWidth);
    const empty = barWidth - filled - 1;

    const filledChars = '='.repeat(Math.max(0, filled));
    const emptyChars = ' '.repeat(Math.max(0, empty));
    const arrow = filled > 0 ? '>' : '';

    return `[${filledChars}${arrow}${emptyChars}] ${percentage}%`;
  });

  /**
   * Computes the next actionable step ID.
   * This is the first incomplete step that the user can navigate to:
   * - All previous steps must be completed, OR
   * - It's immediately after the current step AND current step is valid
   */
  nextActionableStep = computed((): WizardStepId | null => {
    const current = this.currentStep();
    const completed = this.completedSteps();
    const visibleSteps = this.steps();
    const currentIsValid = this.currentStepValid();

    // Find the first incomplete step that is reachable
    for (let i = 0; i < visibleSteps.length; i++) {
      const step = visibleSteps[i];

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
      const allPreviousCompleted = visibleSteps.slice(0, i).every((s) => completed.has(s.id));
      const isImmediatelyAfterCurrent =
        i > 0 && visibleSteps[i - 1].id === current && currentIsValid;

      if (allPreviousCompleted || isImmediatelyAfterCurrent) {
        return step.id;
      }
    }

    return null;
  });

  /**
   * Determina o status visual de um passo
   */
  getStepStatus(stepId: WizardStepId): StepStatus {
    if (this.completedSteps().has(stepId)) {
      return 'completed';
    }
    if (stepId === this.currentStep()) {
      return 'current';
    }
    // Check if this is the next actionable step
    if (stepId === this.nextActionableStep()) {
      return 'actionable';
    }
    const validation = this.stepValidation()[stepId];
    if (validation?.errors && validation.errors.length > 0) {
      return 'error';
    }
    return 'pending';
  }

  /**
   * Retorna o indicador de status em português
   */
  getStatusIndicator(stepId: WizardStepId): string {
    const status = this.getStepStatus(stepId);
    switch (status) {
      case 'completed':
        return '[OK]';
      case 'current':
        return '[>>>]';
      case 'actionable':
        return '[→]';
      case 'error':
        return '[ERR]';
      case 'pending':
      default:
        return '[...]';
    }
  }

  /**
   * Verifica se o passo pode ser clicado
   */
  isStepClickable(stepId: WizardStepId): boolean {
    // Pode clicar se estiver concluído, for o passo atual, ou for o próximo acionável
    return (
      this.completedSteps().has(stepId) ||
      stepId === this.currentStep() ||
      stepId === this.nextActionableStep()
    );
  }

  /**
   * Handler de clique no passo
   */
  onStepClick(stepId: WizardStepId): void {
    if (this.isStepClickable(stepId)) {
      this.stepClick.emit(stepId);
    }
  }

  /**
   * Retorna a classe CSS para o passo
   */
  getStepClass(stepId: WizardStepId): string {
    const status = this.getStepStatus(stepId);
    const clickable = this.isStepClickable(stepId);
    return `wizard-step wizard-step--${status} ${clickable ? 'wizard-step--clickable' : ''}`;
  }

  /**
   * Retorna o label do step atual
   * Necessário porque steps condicionais podem alterar a ordem
   */
  getCurrentStepLabel(): string {
    const currentId = this.currentStep();
    const step = this.steps().find((s) => s.id === currentId);
    return step?.label ?? '';
  }
}
