/**
 * Assistente de Dicas Service
 *
 * Provides contextual tips for each wizard step via backend API integration.
 * Implements retry logic with exponential backoff, caching, and graceful error handling.
 */

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of, timer, throwError, catchError, map, retry, shareReplay, switchMap, tap, delay } from 'rxjs';
import { Dica, DicasResponse, TipoDica, FonteDica, FeedbackType, WizardContexto } from '../models/assistente.model';
import { WizardStepId } from '../models/wizard.model';

// =============================================================================
// API DTOs (matching backend contracts)
// =============================================================================

/** Request DTO for obterDicas endpoint */
interface ApiDicasRequest {
  etapa: number;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  contextoFormulario?: Record<string, unknown>;
  campoAtivo?: string;
}

/** Response DTO from API */
interface ApiDicasResponse {
  dicas: ApiDicaDto[];
  temMaisDicas: boolean;
  cacheKey?: string;
}

/** Dica DTO from API */
interface ApiDicaDto {
  id: string;
  tipo: string;
  titulo: string;
  conteudo: string;
  fonte?: ApiFonteDicaDto;
  relevancia: number;
  camposRelacionados?: string[];
}

/** Fonte DTO from API */
interface ApiFonteDicaDto {
  documento: string;
  secao?: string;
  dataAtualizacao?: string;
}

/** Feedback request DTO */
interface ApiFeedbackRequest {
  dicaId: string;
  util: boolean;
  contexto?: {
    etapa?: number;
    tipoFundo?: string;
    campoAtivo?: string;
  };
}

// =============================================================================
// Constants
// =============================================================================

/** API base path */
const API_BASE = '/api/v1/assistente';

/** Cache TTL in milliseconds (5 minutes) */
const CACHE_TTL_MS = 5 * 60 * 1000;

/** Retry delays in milliseconds [1s, 2s, 4s] */
const RETRY_DELAYS_MS = [1000, 2000, 4000];

/** Maximum number of retries */
const MAX_RETRIES = 3;

/** Retry configuration for contextual tips: 2 retries with 1s delay */
const CONTEXTUAL_RETRY_COUNT = 2;
const CONTEXTUAL_RETRY_DELAY_MS = 1000;

/** Step ID to API Etapa mapping */
const STEP_TO_ETAPA: Record<string, number> = {
  identificacao: 1,
  classificacao: 2,
  caracteristicas: 3,
  parametrosCota: 4,
  taxas: 5,
  prazos: 6,
  classes: 7,
  parametrosFidc: 8,
  vinculos: 9,
  documentos: 10,
  revisao: 11,
};

// =============================================================================
// Service
// =============================================================================

interface CacheEntry {
  observable: Observable<DicasResponse>;
  timestamp: number;
}

/**
 * Service that provides contextual tips for wizard steps via backend API.
 *
 * Features:
 * - Retry logic with exponential backoff (1s, 2s, 4s)
 * - Cache with 5-minute TTL using shareReplay(1)
 * - Graceful error handling (never throws, returns empty response)
 * - Step ID to API etapa mapping
 *
 * @example
 * ```typescript
 * const assistente = inject(AssistenteService);
 *
 * // Get tips for a step
 * assistente.obterDicasPorEtapa('taxas').subscribe(response => {
 *   console.log(response.dicas); // Tips sorted by relevancia
 * });
 *
 * // Submit feedback
 * assistente.registrarFeedback('dica-123', true).subscribe();
 * ```
 */
@Injectable({ providedIn: 'root' })
export class AssistenteService {
  private readonly http = inject(HttpClient);

  /** Cache storage: Map of step key to cached observable with timestamp */
  private readonly cache = new Map<string, CacheEntry>();

  /**
   * Get tips for a specific wizard step.
   * Returns cached response if available and not expired.
   * Implements retry logic with exponential backoff.
   *
   * @param stepKey - The wizard step key (e.g., 'identificacao', 'taxas')
   * @returns Observable with tips, never throws
   */
  obterDicasPorEtapa(stepKey: string): Observable<DicasResponse> {
    const etapa = this.mapStepKeyToEtapa(stepKey);
    const cacheKey = `etapa-${etapa}`;

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && this.isCacheValid(cached)) {
      return cached.observable;
    }

    // Create new request with retry and caching
    const observable = this.http
      .get<ApiDicasResponse>(`${API_BASE}/dicas/etapa/${etapa}`)
      .pipe(
        this.retryWithBackoff(),
        map((response) => this.mapApiResponse(response)),
        catchError((error) => this.handleError(error)),
        shareReplay(1)
      );

    // Store in cache
    this.cache.set(cacheKey, {
      observable,
      timestamp: Date.now(),
    });

    return observable;
  }

  /**
   * Get tips with full context (form data, active field, etc.).
   * Does NOT use cache since context is dynamic.
   * Implements retry logic with exponential backoff.
   *
   * @param stepKey - The wizard step key
   * @param contexto - Additional context for filtering tips
   * @returns Observable with tips, never throws
   */
  obterDicasContextuais(
    stepKey: string,
    contexto: {
      tipoFundo?: string;
      classificacaoCvm?: string;
      publicoAlvo?: string;
      contextoFormulario?: Record<string, unknown>;
      campoAtivo?: string;
    }
  ): Observable<DicasResponse> {
    const request: ApiDicasRequest = {
      etapa: this.mapStepKeyToEtapa(stepKey),
      tipoFundo: contexto.tipoFundo,
      classificacaoCvm: contexto.classificacaoCvm,
      publicoAlvo: contexto.publicoAlvo,
      contextoFormulario: contexto.contextoFormulario,
      campoAtivo: contexto.campoAtivo,
    };

    return this.http.post<ApiDicasResponse>(`${API_BASE}/dicas`, request).pipe(
      this.retryWithBackoff(),
      map((response) => this.mapApiResponse(response)),
      catchError((error) => this.handleError(error))
    );
  }

  /**
   * Get contextual tips from WizardContexto with retry and fallback.
   *
   * This method is specifically designed for Slice 12 requirements:
   * - Retry 2x with 1s delay on failure
   * - Fallback to obterDicasPorEtapa() (static tips) after retry exhaustion
   * - Returns fonte: 'claude' on success, fonte: 'static' on fallback
   *
   * @param contexto - The wizard context with form data
   * @returns Observable with tips, never throws
   */
  obterDicasComContexto(contexto: WizardContexto): Observable<DicasResponse> {
    const request: ApiDicasRequest = {
      etapa: contexto.etapa,
      tipoFundo: contexto.tipoFundo,
      classificacaoCvm: contexto.classificacaoCvm,
      publicoAlvo: contexto.publicoAlvo,
      contextoFormulario: contexto.valoresFormulario,
    };

    return this.http.post<ApiDicasResponse>(`${API_BASE}/dicas`, request).pipe(
      // Retry 2x with 1s delay
      retry({
        count: CONTEXTUAL_RETRY_COUNT,
        delay: (error: HttpErrorResponse, retryCount: number) => {
          // Don't retry on 4xx errors (client errors)
          if (error.status >= 400 && error.status < 500) {
            return throwError(() => error);
          }
          console.warn(
            `[AssistenteService] Contextual retry ${retryCount}/${CONTEXTUAL_RETRY_COUNT} after ${CONTEXTUAL_RETRY_DELAY_MS}ms`
          );
          return timer(CONTEXTUAL_RETRY_DELAY_MS);
        },
      }),
      map((response) => ({
        ...this.mapApiResponse(response),
        fonte: 'claude' as const,
      })),
      catchError(() => {
        // Fallback to static tips
        console.warn('[AssistenteService] Falling back to static tips');
        return this.obterDicasPorEtapa(contexto.etapaId).pipe(
          map((response) => ({
            ...response,
            fonte: 'static' as const,
          }))
        );
      })
    );
  }

  /**
   * Submit feedback for a tip.
   * Never throws - logs warning on error.
   *
   * @param dicaId - The tip ID
   * @param util - Whether the tip was useful
   * @param contexto - Optional context for the feedback
   * @returns Observable that completes without value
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
    const request: ApiFeedbackRequest = {
      dicaId,
      util,
      contexto,
    };

    return this.http.post<void>(`${API_BASE}/feedback`, request).pipe(
      catchError((error) => {
        console.warn('[AssistenteService] Feedback error (non-fatal):', error);
        return of(undefined);
      })
    );
  }

  /**
   * Clear all cached responses.
   * Should be called when forcing a refresh (e.g., retry button).
   */
  limparCache(): void {
    this.cache.clear();
  }

  // ===========================================================================
  // Private Methods
  // ===========================================================================

  /**
   * Map frontend step key to backend etapa number.
   * Falls back to 1 for unknown keys.
   */
  private mapStepKeyToEtapa(stepKey: string): number {
    return STEP_TO_ETAPA[stepKey] ?? 1;
  }

  /**
   * Check if a cache entry is still valid (not expired).
   */
  private isCacheValid(entry: CacheEntry): boolean {
    return Date.now() - entry.timestamp < CACHE_TTL_MS;
  }

  /**
   * Map API response to local model.
   */
  private mapApiResponse(response: ApiDicasResponse): DicasResponse {
    return {
      dicas: response.dicas.map((dto) => this.mapDicaDto(dto)),
      temMaisDicas: response.temMaisDicas,
    };
  }

  /**
   * Map API DicaDto to local Dica model.
   */
  private mapDicaDto(dto: ApiDicaDto): Dica {
    return {
      id: dto.id,
      tipo: this.mapTipoDica(dto.tipo),
      titulo: dto.titulo,
      conteudo: dto.conteudo,
      fonte: dto.fonte ? this.mapFonteDica(dto.fonte) : undefined,
      relevancia: dto.relevancia,
      camposRelacionados: dto.camposRelacionados ?? [],
    };
  }

  /**
   * Map API tipo string to TipoDica enum.
   */
  private mapTipoDica(tipo: string): TipoDica {
    const validTypes: TipoDica[] = ['referencia', 'sugestao', 'alerta', 'informacao'];
    return validTypes.includes(tipo as TipoDica) ? (tipo as TipoDica) : 'informacao';
  }

  /**
   * Map API FonteDicaDto to local FonteDica model.
   */
  private mapFonteDica(dto: ApiFonteDicaDto): FonteDica {
    return {
      documento: dto.documento,
      secao: dto.secao,
      dataAtualizacao: dto.dataAtualizacao ?? '',
    };
  }

  /**
   * RxJS operator for retry with exponential backoff.
   * Only retries on 5xx errors, network errors (status 0), and timeouts.
   * Does NOT retry on 4xx errors.
   */
  private retryWithBackoff<T>(): (source: Observable<T>) => Observable<T> {
    return (source: Observable<T>) =>
      source.pipe(
        retry({
          count: MAX_RETRIES,
          delay: (error: HttpErrorResponse, retryCount: number) => {
            // Don't retry on 4xx errors (client errors)
            if (error.status >= 400 && error.status < 500) {
              return throwError(() => error);
            }

            // Retry on 5xx (server errors), 0 (network error), or timeout
            if (retryCount <= MAX_RETRIES) {
              const delayMs = RETRY_DELAYS_MS[retryCount - 1] ?? RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1];
              console.warn(
                `[AssistenteService] Retry ${retryCount}/${MAX_RETRIES} after ${delayMs}ms for error:`,
                error.status
              );
              return timer(delayMs);
            }

            return throwError(() => error);
          },
        })
      );
  }

  /**
   * Handle API errors gracefully.
   * Always returns an empty response, never throws.
   */
  private handleError(error: unknown): Observable<DicasResponse> {
    console.error('[AssistenteService] API error (returning empty response):', error);
    return of({
      dicas: [],
      temMaisDicas: false,
    });
  }
}
