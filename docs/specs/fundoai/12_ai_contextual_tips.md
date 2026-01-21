# Slice 12: Contextual Tips

## Objective

Enhance the frontend to send form context (wizard step and field values) to the backend, enabling Claude to generate tips based on the current state of the fund being configured.

## Scope

- Collect form values from wizard steps
- Send context with tip requests
- Debounce context changes to avoid excessive API calls
- Update tips when step or form values change

> **Note**: This is a simplified version focused on pure model integration. The original Slice 18 (now deferred) included RAG dependencies.

## Technical Details

### Form Context Interface

```typescript
// assistente.types.ts (additions)
export interface WizardContexto {
  etapa: number;
  etapaId: WizardStepId;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  valoresFormulario: Record<string, unknown>;
}

export type WizardStepId =
  | 'identificacao'
  | 'classificacao'
  | 'caracteristicas'
  | 'parametros-cota'
  | 'taxas'
  | 'prazos'
  | 'classes'
  | 'revisao';
```

### Context Collector Service

```typescript
// wizard-context.service.ts
import { Injectable, inject, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { debounceTime, distinctUntilChanged, map, filter } from 'rxjs';
import { WizardContexto, WizardStepId } from './assistente.types';
import {
  selectCurrentWizardStep,
  selectWizardFormValues
} from '../store/wizard.selectors';

@Injectable({
  providedIn: 'root'
})
export class WizardContextService {
  private readonly store = inject(Store);

  // Step ID mapping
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

  // Current step from store
  private readonly currentStep$ = this.store.select(selectCurrentWizardStep);
  readonly currentStep = toSignal(this.currentStep$, { initialValue: 0 });

  readonly currentStepId = computed(
    () => this.stepIdMap[this.currentStep()] || 'identificacao'
  );

  // Form values from store
  private readonly formValues$ = this.store.select(selectWizardFormValues);

  // Debounced context for API calls (500ms after last change)
  readonly contexto$ = this.formValues$.pipe(
    debounceTime(500),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    filter(valores => valores !== null),
    map(valores => this.buildContexto(valores))
  );

  readonly contexto = toSignal(this.contexto$);

  private buildContexto(valores: Record<string, unknown>): WizardContexto {
    const stepIndex = this.currentStep();
    return {
      etapa: stepIndex + 1, // API uses 1-based indexing
      etapaId: this.currentStepId(),
      tipoFundo: valores['tipoFundo'] as string | undefined,
      classificacaoCvm: valores['classificacaoCvm'] as string | undefined,
      publicoAlvo: valores['publicoAlvo'] as string | undefined,
      valoresFormulario: this.getRelevantValues(valores)
    };
  }

  private getRelevantValues(
    valores: Record<string, unknown>
  ): Record<string, unknown> {
    // Only include non-null values for current step
    const stepFields = this.getStepFields(this.currentStepId());
    return Object.fromEntries(
      Object.entries(valores).filter(
        ([key, value]) => stepFields.includes(key) && value != null
      )
    );
  }

  private getStepFields(step: WizardStepId): string[] {
    const fieldsByStep: Record<WizardStepId, string[]> = {
      identificacao: ['nome', 'nomeFantasia', 'cnpj'],
      classificacao: ['tipoFundo', 'classificacaoCvm', 'classificacaoAnbima'],
      caracteristicas: ['publicoAlvo', 'prazoIndeterminado', 'fundoExclusivo'],
      'parametros-cota': ['tipoCota', 'casasDecimais', 'valorCotaInicial'],
      taxas: [
        'taxaAdministracao',
        'taxaPerformance',
        'benchmark',
        'highWaterMark'
      ],
      prazos: ['prazoCotizacao', 'prazoResgate', 'carencia'],
      classes: ['classes'],
      revisao: []
    };
    return fieldsByStep[step] || [];
  }
}
```

### Updated Assistente Service

```typescript
// assistente.service.ts (additions)
import { WizardContexto } from './assistente.types';

@Injectable({ providedIn: 'root' })
export class AssistenteService {
  private readonly apiClient = inject(AssistenteClient);

  private readonly stepIdToEtapa: Record<WizardStepId, number> = {
    identificacao: 1,
    classificacao: 2,
    caracteristicas: 3,
    'parametros-cota': 4,
    taxas: 5,
    prazos: 6,
    classes: 7,
    revisao: 8
  };

  /**
   * Get contextual tips based on wizard state
   */
  obterDicasContextuais(contexto: WizardContexto): Observable<DicasResponse> {
    const request: DicasRequest = {
      etapa: contexto.etapa,
      tipoFundo: contexto.tipoFundo,
      classificacaoCvm: contexto.classificacaoCvm,
      publicoAlvo: contexto.publicoAlvo,
      contextoFormulario: contexto.valoresFormulario
    };

    return this.apiClient.obterDicas(request).pipe(
      retry({ count: 2, delay: 1000 }),
      catchError(error => {
        console.error('Failed to fetch contextual tips:', error);
        // Fall back to step-based tips (no context)
        return this.obterDicasPorEtapa(contexto.etapaId);
      })
    );
  }

  /**
   * Get tips for a specific step (no context)
   */
  obterDicasPorEtapa(stepId: WizardStepId): Observable<DicasResponse> {
    const etapa = this.stepIdToEtapa[stepId];
    return this.apiClient.obterDicasPorEtapa(etapa);
  }
}
```

### Updated Wizard Container

```typescript
// wizard-container.component.ts
import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, takeUntil } from 'rxjs';
import { AssistenteService } from './assistente.service';
import { WizardContextService } from './wizard-context.service';
import { DicaDto, DicasResponse } from './assistente.types';

@Component({
  selector: 'app-wizard-container',
  // ... template
})
export class WizardContainerComponent implements OnInit, OnDestroy {
  private readonly assistenteService = inject(AssistenteService);
  private readonly contextService = inject(WizardContextService);
  private readonly destroy$ = new Subject<void>();

  // State signals
  readonly dicas = signal<DicaDto[]>([]);
  readonly temMaisDicas = signal(false);
  readonly assistenteState = signal<'idle' | 'loading' | 'success' | 'error' | 'empty'>('idle');
  readonly fonte = signal<string>('static');

  ngOnInit(): void {
    // React to context changes (debounced at 500ms)
    this.contextService.contexto$
      .pipe(takeUntil(this.destroy$))
      .subscribe(contexto => {
        if (contexto) {
          this.loadContextualDicas(contexto);
        }
      });
  }

  private loadContextualDicas(contexto: WizardContexto): void {
    this.assistenteState.set('loading');

    this.assistenteService.obterDicasContextuais(contexto).subscribe({
      next: response => {
        this.dicas.set(response.dicas);
        this.temMaisDicas.set(response.temMaisDicas);
        this.fonte.set(response.fonte || 'static');
        this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
      },
      error: () => {
        this.assistenteState.set('error');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### Optional: Source Indicator

Show users where tips are coming from:

```typescript
// tip-card.component.ts
@Component({
  selector: 'app-tip-card',
  template: `
    <div class="card tip-card" [class]="'tip-' + dica().tipo">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start">
          <h6 class="card-title">{{ dica().titulo }}</h6>
          @if (fonte() === 'claude') {
            <span class="badge bg-primary-subtle text-primary">
              <i class="bi bi-stars"></i> AI
            </span>
          }
        </div>
        <div class="card-text" [innerHTML]="renderedContent()"></div>
        @if (dica().fonte) {
          <small class="text-muted">
            Fonte: {{ dica().fonte.documento }}
          </small>
        }
      </div>
    </div>
  `
})
export class TipCardComponent {
  readonly dica = input.required<DicaDto>();
  readonly fonte = input<string>('static');
  // ...
}
```

## Acceptance Criteria

- [ ] WizardContextService collects form values from store
- [ ] Context is debounced at 500ms to prevent rapid API calls
- [ ] Context includes: etapa, tipoFundo, classificacaoCvm, publicoAlvo, valoresFormulario
- [ ] valoresFormulario only includes relevant fields for current step
- [ ] AssistenteService sends context with obterDicasContextuais()
- [ ] Tips update automatically when context changes
- [ ] Falls back to step-based tips on API error
- [ ] UI shows loading state during API call
- [ ] Optional: Badge indicates AI-generated tips

## Test Plan

### Unit Tests

```typescript
describe('WizardContextService', () => {
  let service: WizardContextService;
  let store: MockStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [WizardContextService, provideMockStore()]
    });
    service = TestBed.inject(WizardContextService);
    store = TestBed.inject(MockStore);
  });

  it('should debounce context changes', fakeAsync(() => {
    const emissions: WizardContexto[] = [];
    service.contexto$.subscribe(c => emissions.push(c));

    // Simulate rapid changes
    store.setState({ wizard: { step: 0, values: { nome: 'A' } } });
    tick(100);
    store.setState({ wizard: { step: 0, values: { nome: 'AB' } } });
    tick(100);
    store.setState({ wizard: { step: 0, values: { nome: 'ABC' } } });
    tick(500);

    expect(emissions.length).toBe(1);
    expect(emissions[0].valoresFormulario['nome']).toBe('ABC');
  }));

  it('should include only relevant fields for current step', () => {
    store.setState({
      wizard: {
        step: 4, // taxas
        values: {
          nome: 'Test Fund',
          taxaAdministracao: '1.5',
          taxaPerformance: '20'
        }
      }
    });

    const contexto = service.contexto();

    expect(contexto?.valoresFormulario).toEqual({
      taxaAdministracao: '1.5',
      taxaPerformance: '20'
    });
    expect(contexto?.valoresFormulario['nome']).toBeUndefined();
  });

  it('should map step index to 1-based etapa', () => {
    store.setState({ wizard: { step: 4, values: {} } }); // 0-indexed

    const contexto = service.contexto();

    expect(contexto?.etapa).toBe(5); // 1-indexed for API
    expect(contexto?.etapaId).toBe('taxas');
  });
});

describe('AssistenteService', () => {
  it('should send context with obterDicasContextuais', () => {
    const apiClient = TestBed.inject(AssistenteClient);
    spyOn(apiClient, 'obterDicas').and.returnValue(of({ dicas: [], temMaisDicas: false }));

    const contexto: WizardContexto = {
      etapa: 5,
      etapaId: 'taxas',
      tipoFundo: 'Multimercado',
      classificacaoCvm: 'Multimercado Livre',
      publicoAlvo: 'Qualificado',
      valoresFormulario: { taxaAdministracao: '1.5' }
    };

    service.obterDicasContextuais(contexto).subscribe();

    expect(apiClient.obterDicas).toHaveBeenCalledWith({
      etapa: 5,
      tipoFundo: 'Multimercado',
      classificacaoCvm: 'Multimercado Livre',
      publicoAlvo: 'Qualificado',
      contextoFormulario: { taxaAdministracao: '1.5' }
    });
  });

  it('should fallback to step-based tips on error', () => {
    const apiClient = TestBed.inject(AssistenteClient);
    spyOn(apiClient, 'obterDicas').and.returnValue(
      throwError(() => new Error('API error'))
    );
    spyOn(apiClient, 'obterDicasPorEtapa').and.returnValue(
      of({ dicas: [{ id: 'static-1' }], temMaisDicas: false })
    );

    const contexto: WizardContexto = {
      etapa: 5,
      etapaId: 'taxas',
      valoresFormulario: {}
    };

    service.obterDicasContextuais(contexto).subscribe(response => {
      expect(response.dicas.length).toBe(1);
      expect(response.dicas[0].id).toBe('static-1');
    });
  });
});
```

### Manual Testing

1. Navigate to fund registration wizard
2. Open browser DevTools Network tab
3. Fill in Step 1 (Identificação) fields
4. Navigate to Step 5 (Taxas)
5. Observe:
   - Single API call after 500ms of inactivity
   - Request body includes tipoFundo if set
   - Response has `fonte: "claude"` (or "static" if Claude unavailable)
6. Change a form value
7. Observe:
   - New API call after 500ms debounce
   - Tips update in the panel
8. Simulate API error (disconnect network)
9. Observe:
   - Falls back to step-based tips
   - No error shown to user

## Dependencies

- Slice 09: API Client Integration
- Slice 11: Pure Model Assistente Service

## Notes

### Performance Considerations

- 500ms debounce prevents excessive API calls
- Only relevant fields are sent (reduces payload)
- Backend caching (future Slice 20) will reduce LLM calls

### Comparison to Original Slice 18

| Aspect | Original (18) | Simplified (12) |
|--------|--------------|-----------------|
| Dependencies | RAG (17) | Pure Model (11) |
| Complexity | High | Medium |
| Document context | Yes | No |
| Time to implement | Longer | Shorter |

When RAG is implemented (Slice 19), the backend will automatically include document context without frontend changes.
