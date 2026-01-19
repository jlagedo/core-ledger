# Slice 18: Contextual Tips

## Objective

Enhance the frontend to send form context to the backend, enabling truly contextual tips based on filled values.

## Scope

- Collect form values from wizard steps
- Send context with tip requests
- Debounce context changes
- Update tips based on active field

## Technical Details

### Form Context Interface

```typescript
// assistente.types.ts (additions)
export interface WizardContexto {
  etapa: WizardStepId;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  campoAtivo?: string;
  valoresFormulario: Record<string, unknown>;
}
```

### Context Collector Service

```typescript
// wizard-context.service.ts
import { Injectable, inject, signal, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { WizardContexto, WizardStepId } from './assistente.types';

@Injectable({
  providedIn: 'root'
})
export class WizardContextService {
  private readonly store = inject(Store);

  // Current step from store
  private readonly currentStep$ = this.store.select(selectCurrentWizardStep);
  currentStep = toSignal(this.currentStep$, { initialValue: 0 });

  // Active field (focused input)
  campoAtivo = signal<string | null>(null);

  // Form values from store
  private readonly formValues$ = this.store.select(selectWizardFormValues);

  // Debounced context for API calls
  contexto$ = this.formValues$.pipe(
    debounceTime(500),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
    map(valores => this.buildContexto(valores))
  );

  contexto = toSignal(this.contexto$);

  // Step ID mapping
  private readonly stepIdMap: WizardStepId[] = [
    'identificacao', 'classificacao', 'caracteristicas',
    'parametros-cota', 'taxas', 'prazos', 'classes', 'revisao'
  ];

  currentStepId = computed(() => this.stepIdMap[this.currentStep()] || 'identificacao');

  setActiveField(campo: string | null): void {
    this.campoAtivo.set(campo);
  }

  private buildContexto(valores: Record<string, unknown>): WizardContexto {
    return {
      etapa: this.currentStepId(),
      tipoFundo: valores['tipoFundo'] as string | undefined,
      classificacaoCvm: valores['classificacaoCvm'] as string | undefined,
      publicoAlvo: valores['publicoAlvo'] as string | undefined,
      campoAtivo: this.campoAtivo() ?? undefined,
      valoresFormulario: this.getRelevantValues(valores)
    };
  }

  private getRelevantValues(valores: Record<string, unknown>): Record<string, unknown> {
    // Only include non-null values for current step
    const stepFields = this.getStepFields(this.currentStepId());
    return Object.fromEntries(
      Object.entries(valores)
        .filter(([key, value]) => stepFields.includes(key) && value != null)
    );
  }

  private getStepFields(step: WizardStepId): string[] {
    const fieldsByStep: Record<WizardStepId, string[]> = {
      'identificacao': ['nome', 'nomeFantasia', 'cnpj'],
      'classificacao': ['tipoFundo', 'classificacaoCvm', 'classificacaoAnbima'],
      'caracteristicas': ['publicoAlvo', 'prazoIndeterminado', 'fundoExclusivo'],
      'parametros-cota': ['tipoCota', 'casasDecimais', 'valorCotaInicial'],
      'taxas': ['taxaAdministracao', 'taxaPerformance', 'benchmark', 'highWaterMark'],
      'prazos': ['prazoCotizacao', 'prazoResgate', 'carencia'],
      'classes': ['classes'],
      'revisao': []
    };
    return fieldsByStep[step] || [];
  }
}
```

### Updated Wizard Container

```typescript
// wizard-container.component.ts (updated)
export class WizardContainerComponent implements OnInit, OnDestroy {
  private readonly assistenteService = inject(AssistenteService);
  private readonly contextService = inject(WizardContextService);
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    // React to context changes (debounced)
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
      next: (response) => {
        this.dicas.set(response.dicas);
        this.temMaisDicas.set(response.temMaisDicas);
        this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
      },
      error: () => {
        this.assistenteState.set('error');
      }
    });
  }

  // Track active field
  onFieldFocus(campo: string): void {
    this.contextService.setActiveField(campo);
  }

  onFieldBlur(): void {
    // Keep active field for a moment after blur
    setTimeout(() => this.contextService.setActiveField(null), 200);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
```

### Field Focus Tracking Directive

```typescript
// track-field-focus.directive.ts
import { Directive, inject, HostListener, Input } from '@angular/core';
import { WizardContextService } from '../services/wizard-context.service';

@Directive({
  selector: '[appTrackFieldFocus]',
  standalone: true
})
export class TrackFieldFocusDirective {
  private readonly contextService = inject(WizardContextService);

  @Input('appTrackFieldFocus') fieldName!: string;

  @HostListener('focus')
  onFocus(): void {
    this.contextService.setActiveField(this.fieldName);
  }

  @HostListener('blur')
  onBlur(): void {
    setTimeout(() => {
      if (this.contextService.campoAtivo() === this.fieldName) {
        this.contextService.setActiveField(null);
      }
    }, 200);
  }
}
```

### Updated Service Method

```typescript
// assistente.service.ts (addition)
obterDicasContextuais(contexto: WizardContexto): Observable<LocalDicasResponse> {
  const request: DicasRequest = {
    etapa: this.stepIdToEtapa[contexto.etapa],
    tipoFundo: contexto.tipoFundo,
    classificacaoCvm: contexto.classificacaoCvm,
    publicoAlvo: contexto.publicoAlvo,
    campoAtivo: contexto.campoAtivo,
    contextoFormulario: contexto.valoresFormulario
  };

  return this.apiClient.obterDicas(request).pipe(
    map(response => this.mapApiResponse(response)),
    retry({ count: 2, delay: 1000 }),
    catchError(error => {
      console.error('Failed to fetch contextual tips:', error);
      // Fall back to step-based tips
      return this.obterDicasPorEtapa(contexto.etapa);
    })
  );
}
```

### Form Template Usage

```html
<!-- Example form field with focus tracking -->
<div class="form-group">
  <label for="taxaAdministracao">Taxa de Administração</label>
  <input
    id="taxaAdministracao"
    type="number"
    class="form-control"
    formControlName="taxaAdministracao"
    appTrackFieldFocus="taxaAdministracao">
</div>
```

## Acceptance Criteria

- [ ] WizardContextService collects form values
- [ ] Context debounced at 500ms
- [ ] Active field tracked on focus
- [ ] Context sent with tip requests
- [ ] Tips update when context changes
- [ ] TrackFieldFocusDirective for easy field tracking
- [ ] Falls back to step-based tips on error

## Test Plan

### Unit Tests

```typescript
describe('WizardContextService', () => {
  it('should debounce context changes', fakeAsync(() => {
    // Change values rapidly
    // Verify only one emission after 500ms
  }));

  it('should track active field', () => {
    service.setActiveField('taxaAdministracao');
    expect(service.campoAtivo()).toBe('taxaAdministracao');
  });
});

describe('TrackFieldFocusDirective', () => {
  it('should set active field on focus', () => {
    // Focus input
    // Verify service called
  });
});
```

### Manual Testing

1. Navigate to Taxas step
2. Focus on Taxa de Administração field
3. Verify tips update to show relevant tips
4. Change value - verify tips update after debounce
5. Move to another field - verify tips update

## Dependencies

- Slice 09: API Client Integration
- Slice 17: RAG Orchestration

## Estimated Effort

Medium - Context collection and reactive updates
