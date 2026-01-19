# Slice 09: API Client Integration

## Objective

Connect the Angular frontend to the backend API using the generated NSwag client, replacing the static frontend service with real API calls.

## Scope

- Generate API client for Assistente endpoints
- Update AssistenteService to use API client
- Handle API errors gracefully
- Implement retry logic with exponential backoff

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular services with proper API integration patterns.

## Technical Details

### Prerequisites

After implementing Slice 08, run:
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
// assistente.service.ts (updated)
import { Injectable, inject } from '@angular/core';
import { Observable, of, timer, throwError } from 'rxjs';
import { catchError, map, retry, shareReplay, switchMap, tap } from 'rxjs/operators';
import { AssistenteClient, DicasRequest, DicasResponse } from '@core-ledger/api-client';
import { Dica, DicasResponse as LocalDicasResponse, WizardStepId } from './assistente.types';

@Injectable({
  providedIn: 'root'
})
export class AssistenteService {
  private readonly apiClient = inject(AssistenteClient);

  // Cache for pre-fetched tips by step
  private readonly cache = new Map<string, Observable<LocalDicasResponse>>();

  // Step ID to API etapa number mapping
  private readonly stepIdToEtapa: Record<WizardStepId, number> = {
    'identificacao': 1,
    'classificacao': 2,
    'caracteristicas': 3,
    'parametros-cota': 4,
    'taxas': 5,
    'prazos': 6,
    'classes': 7,
    'revisao': 8
  };

  /**
   * Get tips for a specific wizard step
   */
  obterDicasPorEtapa(etapa: WizardStepId): Observable<LocalDicasResponse> {
    const etapaNum = this.stepIdToEtapa[etapa];
    const cacheKey = `etapa-${etapaNum}`;

    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const request$ = this.apiClient.obterDicasPorEtapa(etapaNum).pipe(
      map(response => this.mapApiResponse(response)),
      retry({
        count: 3,
        delay: (error, retryCount) => {
          // Exponential backoff: 1s, 2s, 4s
          const delayMs = Math.pow(2, retryCount - 1) * 1000;
          console.warn(`Retry ${retryCount} for tips, waiting ${delayMs}ms`);
          return timer(delayMs);
        }
      }),
      catchError(error => {
        console.error('Failed to fetch tips after retries:', error);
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
   * Get contextual tips based on form state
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
      campoAtivo: contexto.campoAtivo
    };

    return this.apiClient.obterDicas(request).pipe(
      map(response => this.mapApiResponse(response)),
      retry({
        count: 2,
        delay: 1000
      }),
      catchError(error => {
        console.error('Failed to fetch contextual tips:', error);
        return of({ dicas: [], temMaisDicas: false });
      })
    );
  }

  /**
   * Submit feedback for a tip
   */
  registrarFeedback(dicaId: string, util: boolean, contexto?: {
    etapa?: number;
    tipoFundo?: string;
    campoAtivo?: string;
  }): Observable<void> {
    return this.apiClient.registrarFeedback({
      dicaId,
      util,
      contexto: contexto ? {
        etapa: contexto.etapa,
        tipoFundo: contexto.tipoFundo,
        campoAtivo: contexto.campoAtivo
      } : undefined
    }).pipe(
      catchError(error => {
        // Log but don't fail - feedback is not critical
        console.warn('Failed to submit feedback:', error);
        return of(undefined);
      })
    );
  }

  /**
   * Clear the tips cache
   */
  limparCache(): void {
    this.cache.clear();
  }

  /**
   * Map API response to local format
   */
  private mapApiResponse(response: DicasResponse): LocalDicasResponse {
    return {
      dicas: response.dicas.map(d => ({
        id: d.id,
        tipo: d.tipo as Dica['tipo'],
        titulo: d.titulo,
        conteudo: d.conteudo,
        fonte: d.fonte ? {
          documento: d.fonte.documento,
          secao: d.fonte.secao,
          dataAtualizacao: d.fonte.dataAtualizacao || ''
        } : undefined,
        relevancia: d.relevancia,
        camposRelacionados: d.camposRelacionados
      })),
      temMaisDicas: response.temMaisDicas
    };
  }
}
```

### Updated Wizard Container

```typescript
// wizard-container.component.ts (updated)
export class WizardContainerComponent {
  private readonly assistenteService = inject(AssistenteService);

  // ... existing code ...

  private loadDicasForStep(stepId: WizardStepId): void {
    this.assistenteState.set('loading');
    this.assistenteError.set(null);

    // Use the API-backed service
    this.assistenteService.obterDicasPorEtapa(stepId).subscribe({
      next: (response) => {
        this.dicas.set(response.dicas);
        this.temMaisDicas.set(response.temMaisDicas);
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

  onDicaFeedback(event: DicaFeedbackEvent): void {
    if (event.feedback) {
      this.assistenteService.registrarFeedback(
        event.dicaId,
        event.feedback === 'positive',
        {
          etapa: this.currentStep() + 1,
          campoAtivo: this.campoAtivo()
        }
      ).subscribe();
    }
  }
}
```

### Error Handling Types

```typescript
// assistente.types.ts (additions)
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
- [ ] AssistenteService updated to use API client
- [ ] Service maps API response to local types
- [ ] Retry logic with exponential backoff implemented
- [ ] Cache implemented for repeated requests
- [ ] Error handling returns empty response gracefully
- [ ] Feedback submission doesn't fail user flow on error
- [ ] Proxy configuration working for development

## Test Plan

### Unit Tests

```typescript
describe('AssistenteService - API Integration', () => {
  let service: AssistenteService;
  let mockApiClient: jasmine.SpyObj<AssistenteClient>;

  beforeEach(() => {
    mockApiClient = jasmine.createSpyObj('AssistenteClient', [
      'obterDicasPorEtapa',
      'obterDicas',
      'registrarFeedback'
    ]);

    TestBed.configureTestingModule({
      providers: [
        AssistenteService,
        { provide: AssistenteClient, useValue: mockApiClient }
      ]
    });

    service = TestBed.inject(AssistenteService);
  });

  it('should call API and map response', (done) => {
    const apiResponse: DicasResponse = {
      dicas: [{
        id: 'test-1',
        tipo: 'sugestao',
        titulo: 'Test',
        conteudo: 'Content',
        relevancia: 0.9,
        camposRelacionados: ['campo1']
      }],
      temMaisDicas: false
    };

    mockApiClient.obterDicasPorEtapa.and.returnValue(of(apiResponse));

    service.obterDicasPorEtapa('taxas').subscribe(response => {
      expect(response.dicas.length).toBe(1);
      expect(response.dicas[0].tipo).toBe('sugestao');
      done();
    });
  });

  it('should cache results', (done) => {
    mockApiClient.obterDicasPorEtapa.and.returnValue(of({ dicas: [], temMaisDicas: false }));

    // First call
    service.obterDicasPorEtapa('taxas').subscribe();
    // Second call - should use cache
    service.obterDicasPorEtapa('taxas').subscribe(() => {
      expect(mockApiClient.obterDicasPorEtapa).toHaveBeenCalledTimes(1);
      done();
    });
  });

  it('should retry on failure', fakeAsync(() => {
    let attempts = 0;
    mockApiClient.obterDicasPorEtapa.and.callFake(() => {
      attempts++;
      if (attempts < 3) {
        return throwError(() => new HttpErrorResponse({ status: 500 }));
      }
      return of({ dicas: [], temMaisDicas: false });
    });

    service.obterDicasPorEtapa('taxas').subscribe();

    tick(1000); // First retry
    tick(2000); // Second retry

    expect(attempts).toBe(3);
  }));

  it('should return empty on final failure', (done) => {
    mockApiClient.obterDicasPorEtapa.and.returnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    service.obterDicasPorEtapa('taxas').subscribe(response => {
      expect(response.dicas).toEqual([]);
      done();
    });
  });

  it('should submit feedback without failing on error', (done) => {
    mockApiClient.registrarFeedback.and.returnValue(
      throwError(() => new Error('Network error'))
    );

    service.registrarFeedback('test-1', true).subscribe({
      next: () => done(),
      error: () => fail('Should not error')
    });
  });
});
```

### Integration Tests

```typescript
describe('Assistente E2E', () => {
  it('should load tips from API', async () => {
    await page.goto('/fundos/wizard');
    await page.waitForSelector('.dica-card');

    const tips = await page.locator('.dica-card').count();
    expect(tips).toBeGreaterThan(0);
  });
});
```

### Manual Testing

1. Start API: `nx serve core-ledger-api`
2. Start UI: `nx serve core-ledger-ui`
3. Navigate to wizard
4. Verify tips load from API (check Network tab)
5. Stop API - verify graceful degradation (no crash)
6. Restart API - verify tips load on retry/refresh
7. Click feedback button - verify API call in Network tab

## Dependencies

- Slice 03: Static Tips Service (to replace)
- Slice 08: Backend Controller

## Estimated Effort

Medium - API integration and error handling
