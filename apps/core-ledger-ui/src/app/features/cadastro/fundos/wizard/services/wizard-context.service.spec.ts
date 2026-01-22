/**
 * WizardContextService Tests
 *
 * Tests for the wizard context builder service.
 * Verifies step mapping and context building logic.
 *
 * Note: RxJS debounceTime doesn't work with vi.useFakeTimers() because
 * RxJS uses its own async scheduler. Integration tests for debounce
 * behavior should be done at a higher level (E2E or component tests).
 */

import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { WizardContextService } from './wizard-context.service';
import { WizardStepIdString } from '../models/assistente.model';

describe('WizardContextService', () => {
  let service: WizardContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [WizardContextService],
    });

    service = TestBed.inject(WizardContextService);
  });

  // ==========================================================================
  // Computed Properties Tests
  // ==========================================================================

  describe('Computed Properties', () => {
    it('should have initial currentStep of 1', () => {
      expect(service.currentStep()).toBe(1);
    });

    it('should have initial currentStepId of identificacao', () => {
      expect(service.currentStepId()).toBe('identificacao');
    });

    it('should compute correct currentStepId for each step', () => {
      const stepMappings: Array<{ step: number; expected: WizardStepIdString }> = [
        { step: 1, expected: 'identificacao' },
        { step: 2, expected: 'classificacao' },
        { step: 3, expected: 'caracteristicas' },
        { step: 4, expected: 'parametros-cota' },
        { step: 5, expected: 'taxas' },
        { step: 6, expected: 'prazos' },
        { step: 7, expected: 'classes' },
        { step: 11, expected: 'revisao' },
      ];

      stepMappings.forEach(({ step, expected }) => {
        service.currentStep.set(step);
        expect(service.currentStepId()).toBe(expected);
      });
    });

    it('should return identificacao for unknown step', () => {
      service.currentStep.set(999);
      expect(service.currentStepId()).toBe('identificacao');
    });
  });

  // ==========================================================================
  // Service Instantiation Tests
  // ==========================================================================

  describe('Service Instantiation', () => {
    it('should be provided in root', () => {
      expect(service).toBeTruthy();
    });

    it('should have a contexto$ observable', () => {
      expect(service.contexto$).toBeDefined();
    });

    it('should have a connectToStore method', () => {
      expect(typeof service.connectToStore).toBe('function');
    });
  });
});
