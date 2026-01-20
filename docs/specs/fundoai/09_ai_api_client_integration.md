# Slice 09: API Client Integration (Offcanvas Edition)

## Objective

Connect the Angular frontend to the backend API using the generated NSwag client, replacing the static frontend service with real API calls. This slice integrates with the new lightbulb trigger + offcanvas architecture.

## Scope

- Generate API client for Assistente endpoints
- Update `AssistenteService` to use API client
- Handle API errors gracefully
- Implement retry logic with exponential backoff
- Integrate with `WizardContainer` for lightbulb state and offcanvas data

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular services with proper API integration patterns.

## Technical Details

### Prerequisites

After implementing Slice 08 (Backend Controller), run:

```bash
nx serve core-ledger-api    # Start API
npm run api:export-spec     # Export OpenAPI spec
npm run api:generate-client # Generate TypeScript client
```

This will generate `AssistenteClient` in `libs/api-client/`.

### Generated Client (Expected)

```typescript
// libs/api-client/src/generated/api-client.ts (auto-generated)
export class AssistenteClient {
  constructor(private http: HttpClient, private baseUrl: string);

  obterDicas(request: DicasRequest): Observable<DicasResponse>;
  obterDicasPorEtapa(etapaId: number, tipoFundo?: string, publicoAlvo?: string): Observable<DicasResponse>;
  registrarFeedback(request: FeedbackRequest): Observable<void>;
}
```

### Updated AssistenteService

```typescript
// assistente.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable, of, timer, throwError } from 'rxjs';
import { catchError, map, retry, shareReplay, tap } from 'rxjs/operators';
import { AssistenteClient, DicasRequest, DicasResponse } from '@core-ledger/api-client';
import {
  Dica,
  DicasResponse as LocalDicasResponse,
  WizardStepId,
} from '../models/assistente.model';

@Injectable({
  providedIn: 'root',
})
export class AssistenteService {
  private readonly apiClient = inject(AssistenteClient);

  // Cache for pre-fetched tips by step
  private readonly cache = new Map<string, Observable<LocalDicasResponse>>();

  // Step ID to API etapa number mapping
  private readonly stepIdToEtapa: Record<WizardStepId, number> = {
    identificacao: 1,
    classificacao: 2,
    caracteristicas: 3,
    'parametros-cota': 4,
    taxas: 5,
    prazos: 6,
    classes: 7,
    revisao: 8,
  };

  /**
   * Get tips for a specific wizard step.
   * Used by the lightbulb trigger to determine tip count and state.
   */
  obterDicasPorEtapa(etapa: WizardStepId): Observable<LocalDicasResponse> {
    const etapaNum = this.stepIdToEtapa[etapa];
    const cacheKey = `etapa-${etapaNum}`;

    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const request$ = this.apiClient.obterDicasPorEtapa(etapaNum).pipe(
      map((response) => this.mapApiResponse(response)),
      retry({
        count: 3,
        delay: (error, retryCount) => {
          // Exponential backoff: 1s, 2s, 4s
          const delayMs = Math.pow(2, retryCount - 1) * 1000;
          console.warn(`[Assistente] Retry ${retryCount} for tips, waiting ${delayMs}ms`);
          return timer(delayMs);
        },
      }),
      catchError((error) => {
        console.error('[Assistente] Failed to fetch tips after retries:', error);
        // Return empty response on failure
        return of({ dicas: [], temMaisDicas: false });
      }),
      shareReplay(1) // Cache the result
    );

    this.cache.set(cacheKey, request$);

    // Clear cache after 5 minutes
    setTimeout(() => this.cache.delete(cacheKey), 5 * 60 * 1000);

    return request$;
  }

  /**
   * Get contextual tips based on form state.
   * Called when user opens offcanvas for more specific tips.
   */
  obterDicasContextuais(
    etapa: WizardStepId,
    contexto: {
      tipoFundo?: string;
      classificacaoCvm?: string;
      publicoAlvo?: string;
      contextoFormulario?: Record<string, unknown>;
      campoAtivo?: string;
    }
  ): Observable<LocalDicasResponse> {
    const request: DicasRequest = {
      etapa: this.stepIdToEtapa[etapa],
      tipoFundo: contexto.tipoFundo,
      classificacaoCvm: contexto.classificacaoCvm,
      publicoAlvo: contexto.publicoAlvo,
      contextoFormulario: contexto.contextoFormulario,
      campoAtivo: contexto.campoAtivo,
    };

    return this.apiClient.obterDicas(request).pipe(
      map((response) => this.mapApiResponse(response)),
      retry({
        count: 2,
        delay: 1000,
      }),
      catchError((error) => {
        console.error('[Assistente] Failed to fetch contextual tips:', error);
        return of({ dicas: [], temMaisDicas: false });
      })
    );
  }

  /**
   * Submit feedback for a tip.
   * Called when user clicks thumbs up/down in offcanvas.
   */
  registrarFeedback(
    dicaId: string,
    util: boolean,
    contexto?: {
      etapa?: number;
      tipoFundo?: string;
      campoAtivo?: string;
    }
  ): Observable<void> {
    return this.apiClient
      .registrarFeedback({
        dicaId,
        util,
        contexto: contexto
          ? {
              etapa: contexto.etapa,
              tipoFundo: contexto.tipoFundo,
              campoAtivo: contexto.campoAtivo,
            }
          : undefined,
      })
      .pipe(
        catchError((error) => {
          // Log but don't fail - feedback is not critical
          console.warn('[Assistente] Failed to submit feedback:', error);
          return of(undefined);
        })
      );
  }

  /**
   * Clear the tips cache (e.g., when form data changes significantly)
   */
  limparCache(): void {
    this.cache.clear();
  }

  /**
   * Map API response to local format
   */
  private mapApiResponse(response: DicasResponse): LocalDicasResponse {
    return {
      dicas: response.dicas.map((d) => ({
        id: d.id,
        tipo: d.tipo as Dica['tipo'],
        titulo: d.titulo,
        conteudo: d.conteudo,
        fonte: d.fonte
          ? {
              documento: d.fonte.documento,
              secao: d.fonte.secao,
              dataAtualizacao: d.fonte.dataAtualizacao || '',
            }
          : undefined,
        relevancia: d.relevancia,
        camposRelacionados: d.camposRelacionados,
      })),
      temMaisDicas: response.temMaisDicas,
    };
  }
}
```

### Updated WizardContainer (Offcanvas + Lightbulb Integration)

```typescript
// wizard-container.ts (updated for offcanvas architecture)
import { Component, inject, signal, effect, computed } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AssistenteService } from './services/assistente.service';
import { AssistenteLightbulbTrigger } from './components/assistente-lightbulb-trigger/assistente-lightbulb-trigger';
import { AssistenteDicasOffcanvas } from './components/assistente-dicas-offcanvas/assistente-dicas-offcanvas';
import { DicaFeedbackEvent } from './components/dica-card/dica-card';
import {
  Dica,
  AssistentePanelState,
  AssistentePanelError,
  WizardStepId,
} from './models/assistente.model';

@Component({
  selector: 'app-wizard-container',
  standalone: true,
  imports: [
    AssistenteLightbulbTrigger,
    // ... other imports
  ],
  templateUrl: './wizard-container.html',
  styleUrl: './wizard-container.scss',
})
export class WizardContainerComponent {
  private readonly assistenteService = inject(AssistenteService);
  private readonly offcanvasService = inject(NgbOffcanvas);

  // State for lightbulb trigger
  readonly assistenteState = signal<AssistentePanelState>('loading');
  readonly dicas = signal<Dica[]>([]);
  readonly assistenteError = signal<AssistentePanelError | null>(null);

  // Computed for lightbulb display
  readonly tipCount = computed(() => this.dicas().length);
  readonly hasTips = computed(() =>
    this.assistenteState() === 'success' && this.tipCount() > 0
  );

  constructor() {
    // Load tips when step changes
    effect(() => {
      const stepConfig = this.currentStepConfig();
      if (stepConfig) {
        this.loadDicasForStep(stepConfig.key as WizardStepId);
      }
    });
  }

  /**
   * Load tips for current step (updates lightbulb state)
   */
  private loadDicasForStep(stepId: WizardStepId): void {
    this.assistenteState.set('loading');
    this.assistenteError.set(null);

    this.assistenteService.obterDicasPorEtapa(stepId).subscribe({
      next: (response) => {
        this.dicas.set(response.dicas);
        this.assistenteState.set(response.dicas.length > 0 ? 'success' : 'empty');
      },
      error: (err) => {
        console.error('[Wizard] Error loading tips:', err);
        this.assistenteError.set({
          message: 'Não foi possível carregar as dicas.',
          canRetry: true,
        });
        this.assistenteState.set('error');
      },
    });
  }

  /**
   * Open offcanvas panel with tips
   * Called when user clicks the lightbulb
   */
  openAssistenteOffcanvas(): void {
    const ref = this.offcanvasService.open(AssistenteDicasOffcanvas, {
      position: 'end',
      panelClass: 'assistente-offcanvas',
      ariaLabelledBy: 'offcanvas-assistente-title',
    });

    // Pass current state to offcanvas
    const instance = ref.componentInstance;
    instance.titulo = 'Dicas para ' + this.currentStepConfig()?.label;
    instance.state = this.assistenteState();
    instance.dicas = this.dicas();
    instance.error = this.assistenteError();

    // Handle retry requests
    instance.retryRequested.subscribe(() => {
      this.onRetryLoadDicas();
      // Update offcanvas state after retry
      instance.state = this.assistenteState();
      instance.dicas = this.dicas();
      instance.error = this.assistenteError();
    });

    // Handle feedback submissions
    instance.feedbackSubmitted.subscribe((event: DicaFeedbackEvent) => {
      this.onDicaFeedback(event);
    });
  }

  /**
   * Retry loading tips
   */
  onRetryLoadDicas(): void {
    const stepConfig = this.currentStepConfig();
    if (stepConfig) {
      this.assistenteService.limparCache();
      this.loadDicasForStep(stepConfig.key as WizardStepId);
    }
  }

  /**
   * Handle feedback from offcanvas
   */
  onDicaFeedback(event: DicaFeedbackEvent): void {
    if (event.feedback) {
      const stepConfig = this.currentStepConfig();
      this.assistenteService
        .registrarFeedback(event.dicaId, event.feedback === 'positive', {
          etapa: stepConfig ? this.stepIdToEtapa[stepConfig.key as WizardStepId] : undefined,
          campoAtivo: this.campoAtivo(),
        })
        .subscribe();
    }
  }

  // Step ID mapping (duplicated from service for local use)
  private readonly stepIdToEtapa: Record<WizardStepId, number> = {
    identificacao: 1,
    classificacao: 2,
    caracteristicas: 3,
    'parametros-cota': 4,
    taxas: 5,
    prazos: 6,
    classes: 7,
    revisao: 8,
  };
}
```

### Updated Wizard Template (Header with Lightbulb)

```html
<!-- wizard-container.html (header section) -->
<div class="wizard-card__header">
  <div class="wizard-card__header-content">
    <div class="wizard-card__step-indicator font-monospace">
      {{ currentStep().toString().padStart(2, '0') }}
    </div>
    <div class="wizard-card__header-text">
      <h2 class="wizard-card__title">{{ currentStepConfig()?.label }}</h2>
      <p class="wizard-card__subtitle">{{ currentStepConfig()?.descricao }}</p>
    </div>
  </div>

  <!-- Lightbulb Trigger (replaces step icon) -->
  <app-assistente-lightbulb-trigger
    [state]="assistenteState()"
    [tipCount]="tipCount()"
    (triggerClick)="openAssistenteOffcanvas()"
  />
</div>
```

### Error Handling Types

```typescript
// assistente.model.ts (additions)
export interface AssistenteApiError {
  status: number;
  message: string;
  retryable: boolean;
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof HttpErrorResponse) {
    // Retry on 5xx errors and network errors
    return error.status >= 500 || error.status === 0;
  }
  return false;
}
```

### Proxy Configuration (Development)

Ensure the Angular proxy forwards API requests:

```json
// apps/core-ledger-ui/proxy.conf.json
{
  "/api": {
    "target": "http://localhost:5071",
    "secure": false
  }
}
```

## Acceptance Criteria

- [ ] API client generated with NSwag
- [ ] `AssistenteService` updated to use API client
- [ ] Service maps API response to local types
- [ ] Retry logic with exponential backoff (1s, 2s, 4s)
- [ ] Cache implemented with 5-minute expiry
- [ ] Error handling returns empty response gracefully
- [ ] Feedback submission doesn't fail user flow on error
- [ ] Lightbulb trigger reflects API state:
  - Loading: dim/unlit
  - Success with tips: lit with glow + badge
  - Empty/Error: dim/unlit
- [ ] Offcanvas receives data from API
- [ ] Proxy configuration working for development

## Test Plan

> **Testing Directive**: This slice tests a service with API integration. Per `docs/testing/angular-ui-testing-directive.md`, service unit tests are acceptable since they have no user-visible output. Use Vitest patterns (`vi.useFakeTimers()`, `vi.fn()`) for async operations and mocking.

### Unit Tests

```typescript
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { vi } from 'vitest';
import { of, throwError } from 'rxjs';
import { AssistenteService } from './assistente.service';
import { AssistenteClient, DicasResponse } from '@core-ledger/api-client';

describe('AssistenteService - API Integration', () => {
  let service: AssistenteService;
  let mockApiClient: {
    obterDicasPorEtapa: ReturnType<typeof vi.fn>;
    obterDicas: ReturnType<typeof vi.fn>;
    registrarFeedback: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers();

    mockApiClient = {
      obterDicasPorEtapa: vi.fn(),
      obterDicas: vi.fn(),
      registrarFeedback: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        AssistenteService,
        { provide: AssistenteClient, useValue: mockApiClient },
      ],
    });

    service = TestBed.inject(AssistenteService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls API and maps response to local format', async () => {
    const apiResponse: DicasResponse = {
      dicas: [
        {
          id: 'test-1',
          tipo: 'sugestao',
          titulo: 'Test',
          conteudo: 'Content',
          relevancia: 0.9,
          camposRelacionados: ['campo1'],
        },
      ],
      temMaisDicas: false,
    };

    mockApiClient.obterDicasPorEtapa.mockReturnValue(of(apiResponse));

    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe((response) => {
        expect(response.dicas.length).toBe(1);
        expect(response.dicas[0].tipo).toBe('sugestao');
        expect(response.dicas[0].titulo).toBe('Test');
        expect(mockApiClient.obterDicasPorEtapa).toHaveBeenCalledWith(5); // taxas = step 5
        resolve();
      });
    });

    await responsePromise;
  });

  it('caches results for repeated requests to same step', async () => {
    mockApiClient.obterDicasPorEtapa.mockReturnValue(of({ dicas: [], temMaisDicas: false }));

    await new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(() => {
        service.obterDicasPorEtapa('taxas').subscribe(() => {
          expect(mockApiClient.obterDicasPorEtapa).toHaveBeenCalledTimes(1);
          resolve();
        });
      });
    });
  });

  it('makes separate API calls for different steps', async () => {
    mockApiClient.obterDicasPorEtapa.mockReturnValue(of({ dicas: [], temMaisDicas: false }));

    await new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(() => {
        service.obterDicasPorEtapa('prazos').subscribe(() => {
          expect(mockApiClient.obterDicasPorEtapa).toHaveBeenCalledTimes(2);
          resolve();
        });
      });
    });
  });

  it('retries failed requests with exponential backoff', async () => {
    let attempts = 0;
    mockApiClient.obterDicasPorEtapa.mockImplementation(() => {
      attempts++;
      if (attempts < 3) {
        return throwError(() => new HttpErrorResponse({ status: 500 }));
      }
      return of({ dicas: [], temMaisDicas: false });
    });

    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(() => {
        resolve();
      });
    });

    // Advance through retry delays: 1s, 2s (exponential backoff)
    vi.advanceTimersByTime(1000);
    vi.advanceTimersByTime(2000);

    await responsePromise;
    expect(attempts).toBe(3);
  });

  it('returns empty response after all retries exhausted', async () => {
    mockApiClient.obterDicasPorEtapa.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe((response) => {
        expect(response.dicas).toEqual([]);
        expect(response.temMaisDicas).toBe(false);
        resolve();
      });
    });

    // Advance through all retry delays
    vi.advanceTimersByTime(10000);
    await responsePromise;
  });

  it('submits feedback successfully', async () => {
    mockApiClient.registrarFeedback.mockReturnValue(of(undefined));

    await new Promise<void>((resolve) => {
      service.registrarFeedback('test-1', true, { etapa: 5 }).subscribe(() => {
        expect(mockApiClient.registrarFeedback).toHaveBeenCalledWith({
          dicaId: 'test-1',
          util: true,
          contexto: { etapa: 5, tipoFundo: undefined, campoAtivo: undefined },
        });
        resolve();
      });
    });
  });

  it('handles feedback submission failure gracefully without throwing', async () => {
    mockApiClient.registrarFeedback.mockReturnValue(
      throwError(() => new Error('Network error'))
    );

    let completed = false;
    let errored = false;

    await new Promise<void>((resolve) => {
      service.registrarFeedback('test-1', true).subscribe({
        next: () => {
          completed = true;
        },
        error: () => {
          errored = true;
        },
        complete: () => {
          resolve();
        },
      });
    });

    expect(completed).toBe(true);
    expect(errored).toBe(false);
  });

  it('clears cache when limparCache called', async () => {
    mockApiClient.obterDicasPorEtapa.mockReturnValue(of({ dicas: [], temMaisDicas: false }));

    await new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(() => {
        service.limparCache();
        service.obterDicasPorEtapa('taxas').subscribe(() => {
          expect(mockApiClient.obterDicasPorEtapa).toHaveBeenCalledTimes(2);
          resolve();
        });
      });
    });
  });

  it('maps fonte data correctly from API response', async () => {
    const apiResponse: DicasResponse = {
      dicas: [
        {
          id: 'test-1',
          tipo: 'referencia',
          titulo: 'Test',
          conteudo: 'Content',
          relevancia: 0.9,
          camposRelacionados: [],
          fonte: {
            documento: 'CVM 175',
            secao: 'Art. 8',
            dataAtualizacao: '2026-01-01',
          },
        },
      ],
      temMaisDicas: false,
    };

    mockApiClient.obterDicasPorEtapa.mockReturnValue(of(apiResponse));

    await new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('classificacao').subscribe((response) => {
        expect(response.dicas[0].fonte).toEqual({
          documento: 'CVM 175',
          secao: 'Art. 8',
          dataAtualizacao: '2026-01-01',
        });
        resolve();
      });
    });
  });
});

describe('WizardContainer - Lightbulb + Offcanvas Integration', () => {
  // Integration tests for the wizard container
  // verifying lightbulb state updates and offcanvas data flow
});
```

### Integration Tests

```typescript
describe('Assistente E2E', () => {
  it('should show lit lightbulb when tips available', async () => {
    await page.goto('/fundos/wizard');
    await page.waitForSelector('.lightbulb-trigger--lit');

    const badge = await page.locator('.lightbulb-trigger__badge').textContent();
    expect(parseInt(badge || '0')).toBeGreaterThan(0);
  });

  it('should open offcanvas with tips when lightbulb clicked', async () => {
    await page.goto('/fundos/wizard');
    await page.waitForSelector('.lightbulb-trigger--lit');

    await page.click('.lightbulb-trigger');
    await page.waitForSelector('.assistente-offcanvas');

    const tips = await page.locator('.dica-card').count();
    expect(tips).toBeGreaterThan(0);
  });
});
```

### Manual Testing

1. Start API: `nx serve core-ledger-api`
2. Start UI: `nx serve core-ledger-ui`
3. Navigate to wizard
4. Verify lightbulb state:
   - Loading: dim/unlit
   - Success: lit with glow and badge count
   - Empty: dim/unlit
5. Click lightbulb - verify offcanvas opens
6. Verify tips load from API (check Network tab)
7. Click feedback button - verify API call in Network tab
8. Stop API - verify graceful degradation (lightbulb stays dim, no crash)
9. Restart API - verify tips load on retry/refresh

## Dependencies

- Slice 05: Dica Card Component (Offcanvas Edition)
- Slice 06: Feedback UI (Offcanvas Edition)
- Slice 08: Backend Controller
- `000_component_rework.md`: Design specification

## Estimated Effort

Medium - API integration with offcanvas architecture
