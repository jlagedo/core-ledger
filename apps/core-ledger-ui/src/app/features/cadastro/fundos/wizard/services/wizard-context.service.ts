/**
 * WizardContextService
 *
 * Builds and emits wizard context for contextual tips.
 * Implements debounce (500ms) and distinctUntilChanged to avoid excessive API calls.
 */

import { Injectable, inject, signal, computed, DestroyRef, Injector, runInInjectionContext } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Observable, combineLatest, distinctUntilChanged, debounceTime, map, filter, shareReplay } from 'rxjs';
import { WizardStore } from '../wizard-store';
import { WizardContexto, WizardStepIdString } from '../models/assistente.model';
import { IdentificacaoFormData } from '../models/identificacao.model';
import { ClassificacaoFormData } from '../models/classificacao.model';
import { CaracteristicasFormData } from '../models/caracteristicas.model';

// =============================================================================
// Constants
// =============================================================================

/** Debounce time in milliseconds */
const DEBOUNCE_MS = 500;

/** Step index (0-based) to etapa (1-based) mapping */
const STEP_INDEX_TO_ETAPA: Record<number, number> = {
  1: 1, // identificacao
  2: 2, // classificacao
  3: 3, // caracteristicas
  4: 4, // parametros-cota
  5: 5, // taxas
  6: 6, // prazos
  7: 7, // classes
  11: 8, // revisao (wizard step 11 -> API etapa 8)
};

/** Step ID (numeric) to etapaId (string) mapping */
const STEP_ID_TO_ETAPA_ID: Record<number, WizardStepIdString> = {
  1: 'identificacao',
  2: 'classificacao',
  3: 'caracteristicas',
  4: 'parametros-cota',
  5: 'taxas',
  6: 'prazos',
  7: 'classes',
  11: 'revisao',
};

/** Fields relevant to each etapa */
const ETAPA_FIELDS: Record<WizardStepIdString, string[]> = {
  'identificacao': ['nome', 'nomeFantasia', 'cnpj'],
  'classificacao': ['tipoFundo', 'classificacaoCvm', 'classificacaoAnbima'],
  'caracteristicas': ['publicoAlvo', 'prazoIndeterminado', 'fundoExclusivo'],
  'parametros-cota': ['tipoCota', 'casasDecimais', 'valorCotaInicial'],
  'taxas': ['taxaAdministracao', 'taxaPerformance', 'benchmark', 'highWaterMark'],
  'prazos': ['prazoCotizacao', 'prazoResgate', 'carencia'],
  'classes': ['classes'],
  'revisao': [],
};

// =============================================================================
// Service
// =============================================================================

@Injectable({ providedIn: 'root' })
export class WizardContextService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  // Current step signal (from store)
  readonly currentStep = signal<number>(1);

  // Computed: current etapaId string
  readonly currentStepId = computed<WizardStepIdString>(() => {
    const step = this.currentStep();
    return STEP_ID_TO_ETAPA_ID[step] ?? 'identificacao';
  });

  // Observable for context changes
  readonly contexto$: Observable<WizardContexto>;

  constructor() {
    // We'll initialize contexto$ but it needs the store to be injected
    // This service is provided in root, so we need a different approach
    // The WizardStore is component-scoped, so we'll need to connect it later

    // Create a placeholder observable that will be replaced when connected
    this.contexto$ = new Observable<WizardContexto>();
  }

  /**
   * Connects the context service to a WizardStore instance.
   * Must be called from the WizardContainerComponent after store is available.
   *
   * @param store The WizardStore instance to connect to
   * @returns Observable that emits WizardContexto when context changes
   */
  connectToStore(store: InstanceType<typeof WizardStore>): Observable<WizardContexto> {
    // Run toObservable within injection context
    return runInInjectionContext(this.injector, () => {
      // Create observables from store signals
      const currentStep$ = toObservable(store.currentStep);
      const stepData$ = toObservable(store.stepData);

      // Combine and transform
      return combineLatest([currentStep$, stepData$]).pipe(
        // Update the currentStep signal for computed properties
        map(([stepId, stepData]) => {
          this.currentStep.set(stepId);
          return { stepId, stepData };
        }),
        // Debounce to avoid excessive API calls
        debounceTime(DEBOUNCE_MS),
        // Build the context object
        map(({ stepId, stepData }) => this.buildContext(stepId, stepData)),
        // Filter out invalid contexts
        filter((contexto): contexto is WizardContexto => contexto !== null),
        // Only emit when context actually changes
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        // Share the observable
        shareReplay(1),
        // Cleanup on destroy
        takeUntilDestroyed(this.destroyRef)
      );
    });
  }

  /**
   * Builds the WizardContexto from store data.
   * Filters fields based on current step and removes null values.
   */
  private buildContext(
    stepId: number,
    stepData: Record<string, unknown>
  ): WizardContexto | null {
    const etapaId = STEP_ID_TO_ETAPA_ID[stepId];
    if (!etapaId) {
      return null;
    }

    const etapa = STEP_INDEX_TO_ETAPA[stepId] ?? stepId;

    // Get step-specific form values
    const valoresFormulario = this.getRelevantFieldValues(etapaId, stepData);

    // Extract global context from identificacao and classificacao
    const identificacao = stepData['identificacao'] as IdentificacaoFormData | undefined;
    const classificacao = stepData['classificacao'] as ClassificacaoFormData | undefined;
    const caracteristicas = stepData['caracteristicas'] as CaracteristicasFormData | undefined;

    return {
      etapa,
      etapaId,
      tipoFundo: identificacao?.tipoFundo ?? undefined,
      classificacaoCvm: classificacao?.classificacaoCvm ?? undefined,
      publicoAlvo: classificacao?.publicoAlvo ?? (caracteristicas?.exclusivo ? 'exclusivo' : undefined),
      valoresFormulario,
    };
  }

  /**
   * Gets only the relevant field values for the current step.
   * Filters out null/undefined values.
   */
  private getRelevantFieldValues(
    etapaId: WizardStepIdString,
    stepData: Record<string, unknown>
  ): Record<string, unknown> {
    const relevantFields = ETAPA_FIELDS[etapaId] ?? [];
    const result: Record<string, unknown> = {};

    // Map etapaId to step key for data lookup
    const stepKeyMap: Record<WizardStepIdString, string> = {
      'identificacao': 'identificacao',
      'classificacao': 'classificacao',
      'caracteristicas': 'caracteristicas',
      'parametros-cota': 'parametrosCota',
      'taxas': 'taxas',
      'prazos': 'prazos',
      'classes': 'classes',
      'revisao': 'revisao',
    };

    const stepKey = stepKeyMap[etapaId];
    const currentStepData = stepData[stepKey] as Record<string, unknown> | undefined;

    if (!currentStepData) {
      return result;
    }

    // Filter to only include relevant fields with non-null values
    for (const field of relevantFields) {
      const value = currentStepData[field];
      if (value !== null && value !== undefined) {
        result[field] = value;
      }
    }

    return result;
  }
}
