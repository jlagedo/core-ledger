# Slice 04: Wizard Integration

## Objective

Integrate the tips panel into the fund wizard, connecting it to wizard navigation so tips update when the step changes.

## Scope

- Add tips panel to wizard container layout
- React to wizard step changes
- Manage panel state based on service responses
- Handle loading and error states

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### Wizard Layout Update

The tips panel will be added as a sidebar to the existing wizard layout. This requires updating the wizard container component.

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Wizard Header (Etapa X de N)                                              │
├────────────────────────────────────┬───────────────────────────────────────┤
│                                    │                                       │
│   Wizard Content Area              │   Tips Panel (Assistente)             │
│   (Existing step forms)            │                                       │
│                                    │   - Loading state                     │
│                                    │   - Tips list                         │
│                                    │   - Empty state                       │
│                                    │                                       │
├────────────────────────────────────┴───────────────────────────────────────┤
│  Wizard Footer (Navigation buttons)                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

### Container Component Update

```typescript
// wizard-container.component.ts (updated)
import { Component, inject, signal, computed, effect } from '@angular/core';
import { AssistenteService, WizardStepId, Dica, AssistentePanelState } from '../services/assistente.service';
import { AssistenteDicasPanelComponent } from '../components/assistente-dicas-panel/assistente-dicas-panel.component';
import { DicaCardComponent } from '../components/dica-card/dica-card.component';

@Component({
  selector: 'app-wizard-container',
  standalone: true,
  imports: [
    // ... existing imports
    AssistenteDicasPanelComponent,
    DicaCardComponent
  ],
  templateUrl: './wizard-container.component.html',
  styleUrl: './wizard-container.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WizardContainerComponent {
  private readonly assistenteService = inject(AssistenteService);

  // Existing wizard state
  currentStep = signal<number>(0);

  // Assistente state
  assistenteState = signal<AssistentePanelState>('loading');
  dicas = signal<Dica[]>([]);
  assistenteError = signal<{ message: string; canRetry: boolean } | null>(null);

  // Map step index to step ID
  private readonly stepIdMap: WizardStepId[] = [
    'identificacao',
    'classificacao',
    'caracteristicas',
    'parametros-cota',
    'taxas',
    'prazos',
    'classes',
    'revisao'
  ];

  // Computed step ID
  currentStepId = computed(() => this.stepIdMap[this.currentStep()] || 'identificacao');

  constructor() {
    // React to step changes
    effect(() => {
      const stepId = this.currentStepId();
      this.loadDicasForStep(stepId);
    });
  }

  private loadDicasForStep(stepId: WizardStepId): void {
    this.assistenteState.set('loading');
    this.assistenteError.set(null);

    this.assistenteService.obterDicasPorEtapa(stepId).subscribe({
      next: (response) => {
        this.dicas.set(response.dicas);
        this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
      },
      error: (err) => {
        console.error('Error loading tips:', err);
        this.assistenteError.set({
          message: 'Não foi possível carregar as dicas.',
          canRetry: true
        });
        this.assistenteState.set('error');
      }
    });
  }

  onRetryLoadDicas(): void {
    this.loadDicasForStep(this.currentStepId());
  }

  // ... existing wizard methods
}
```

### Updated Container Template

```html
<!-- wizard-container.component.html -->
<div class="wizard-layout">
  <!-- Header -->
  <header class="wizard-header">
    <!-- Existing header content -->
  </header>

  <!-- Main content with sidebar -->
  <div class="wizard-body">
    <main class="wizard-content">
      <!-- Existing step content -->
      <router-outlet></router-outlet>
    </main>

    <!-- Tips Panel Sidebar -->
    <app-assistente-dicas-panel
      [state]="assistenteState()"
      [error]="assistenteError()"
      (retryRequested)="onRetryLoadDicas()">

      @for (dica of dicas(); track dica.id) {
        <app-dica-card [dica]="dica" />
      }

    </app-assistente-dicas-panel>
  </div>

  <!-- Footer -->
  <footer class="wizard-footer">
    <!-- Existing navigation buttons -->
  </footer>
</div>
```

### Updated Container Styles

```scss
// wizard-container.component.scss (additions)

.wizard-layout {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.wizard-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.wizard-content {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

// Responsive: Hide sidebar on small screens by default
@media (max-width: 992px) {
  .wizard-body {
    position: relative;
  }
}
```

### Step ID Mapping

Create a utility to map between step indices and step IDs:

```typescript
// wizard-step.utils.ts
import { WizardStepId } from '../services/assistente.types';

export const WIZARD_STEPS: { index: number; id: WizardStepId; label: string }[] = [
  { index: 0, id: 'identificacao', label: 'Identificação' },
  { index: 1, id: 'classificacao', label: 'Classificação' },
  { index: 2, id: 'caracteristicas', label: 'Características' },
  { index: 3, id: 'parametros-cota', label: 'Parâmetros da Cota' },
  { index: 4, id: 'taxas', label: 'Taxas' },
  { index: 5, id: 'prazos', label: 'Prazos' },
  { index: 6, id: 'classes', label: 'Classes' },
  { index: 7, id: 'revisao', label: 'Revisão' }
];

export function getStepIdByIndex(index: number): WizardStepId {
  return WIZARD_STEPS[index]?.id || 'identificacao';
}

export function getStepIndexById(id: WizardStepId): number {
  const step = WIZARD_STEPS.find(s => s.id === id);
  return step?.index ?? 0;
}
```

## Acceptance Criteria

- [ ] Tips panel appears in wizard layout as sidebar
- [ ] Tips load automatically when wizard step changes
- [ ] Loading state shows while fetching tips
- [ ] Success state shows tips when loaded
- [ ] Empty state shows when no tips for step
- [ ] Error state shows with retry button on failure
- [ ] Retry button reloads tips for current step
- [ ] Layout is responsive (sidebar behavior on mobile)
- [ ] Uses Angular signals and effects for reactivity

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. This is an integration test verifying the wizard and tips panel work together. Use DOM-based assertions to verify rendered output.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { WizardContainerComponent } from './wizard-container.component';
import { AssistenteService } from '../services/assistente.service';

describe('WizardContainerComponent - Assistente Integration', () => {
  let fixture: ComponentFixture<WizardContainerComponent>;
  let mockAssistenteService: {
    obterDicasPorEtapa: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockAssistenteService = {
      obterDicasPorEtapa: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [WizardContainerComponent],
      providers: [
        { provide: AssistenteService, useValue: mockAssistenteService },
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WizardContainerComponent);
  });

  it('displays loading skeleton in tips panel when step changes', () => {
    mockAssistenteService.obterDicasPorEtapa.mockReturnValue(
      of({ dicas: [], temMaisDicas: false })
    );
    fixture.detectChanges();

    // Before response arrives, loading state should be visible
    const skeleton = fixture.nativeElement.querySelector('.assistente-panel__skeleton');
    // Note: In real test, use a Subject to control when response arrives
  });

  it('displays tip cards when tips loaded successfully', async () => {
    const mockDicas = [
      { id: '1', tipo: 'sugestao', titulo: 'Test Tip', conteudo: 'Content', relevancia: 1, camposRelacionados: [] }
    ];
    mockAssistenteService.obterDicasPorEtapa.mockReturnValue(
      of({ dicas: mockDicas, temMaisDicas: false })
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tipCards = fixture.nativeElement.querySelectorAll('app-dica-card');
    expect(tipCards.length).toBe(1);
  });

  it('displays empty state message when no tips available for step', async () => {
    mockAssistenteService.obterDicasPorEtapa.mockReturnValue(
      of({ dicas: [], temMaisDicas: false })
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('.assistente-panel__empty');
    expect(emptyState).toBeTruthy();
    expect(emptyState.textContent).toContain('Nenhuma dica');
  });

  it('displays error message with retry button when fetch fails', async () => {
    mockAssistenteService.obterDicasPorEtapa.mockReturnValue(
      throwError(() => new Error('Network error'))
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const errorState = fixture.nativeElement.querySelector('.assistente-panel__error');
    const retryBtn = fixture.nativeElement.querySelector('.assistente-panel__error button');

    expect(errorState).toBeTruthy();
    expect(errorState.textContent).toContain('Não foi possível carregar');
    expect(retryBtn).toBeTruthy();
  });

  it('reloads tips when retry button clicked after error', async () => {
    // First call fails
    mockAssistenteService.obterDicasPorEtapa
      .mockReturnValueOnce(throwError(() => new Error('Error')))
      .mockReturnValueOnce(of({ dicas: [{ id: '1', tipo: 'info', titulo: 'Tip', conteudo: 'C', relevancia: 1, camposRelacionados: [] }], temMaisDicas: false }));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Click retry
    const retryBtn = fixture.nativeElement.querySelector('.assistente-panel__error button');
    retryBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tipCards = fixture.nativeElement.querySelectorAll('app-dica-card');
    expect(tipCards.length).toBe(1);
    expect(mockAssistenteService.obterDicasPorEtapa).toHaveBeenCalledTimes(2);
  });

  it('updates tips panel content when wizard navigates to different step', async () => {
    const stepOneTips = [{ id: '1', tipo: 'info', titulo: 'Step 1 Tip', conteudo: 'C', relevancia: 1, camposRelacionados: [] }];
    const stepTwoTips = [{ id: '2', tipo: 'sugestao', titulo: 'Step 2 Tip', conteudo: 'C', relevancia: 1, camposRelacionados: [] }];

    mockAssistenteService.obterDicasPorEtapa
      .mockReturnValueOnce(of({ dicas: stepOneTips, temMaisDicas: false }))
      .mockReturnValueOnce(of({ dicas: stepTwoTips, temMaisDicas: false }));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Verify step 1 tip
    let tipTitle = fixture.nativeElement.querySelector('.dica-card__title');
    expect(tipTitle?.textContent).toContain('Step 1 Tip');

    // Navigate to step 2 (simulate via component signal)
    fixture.componentInstance.currentStep.set(1);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Verify step 2 tip
    tipTitle = fixture.nativeElement.querySelector('.dica-card__title');
    expect(tipTitle?.textContent).toContain('Step 2 Tip');
  });

  it('calls service with correct step ID when navigating', async () => {
    mockAssistenteService.obterDicasPorEtapa.mockReturnValue(
      of({ dicas: [], temMaisDicas: false })
    );

    fixture.componentInstance.currentStep.set(4); // taxas step
    fixture.detectChanges();
    await fixture.whenStable();

    expect(mockAssistenteService.obterDicasPorEtapa).toHaveBeenCalledWith('taxas');
  });
});
```

### Manual Testing

1. Open wizard at step 1 (Identificação)
2. Verify loading skeleton appears briefly
3. Verify tips appear in sidebar
4. Navigate to step 5 (Taxas)
5. Verify loading state, then new tips appear
6. Simulate error (e.g., network offline)
7. Verify error state with retry button
8. Click retry, verify tips load

## Dependencies

- Slice 01: Tips Panel Skeleton
- Slice 02: Tips Panel States
- Slice 03: Static Tips Service

## Notes

- This slice assumes DicaCardComponent exists (created in Slice 05)
- For initial testing, use a simple placeholder for dica card

## Estimated Effort

Medium - Layout changes and reactive state management
