/**
 * AssistenteService Tests
 *
 * Tests for the static tips service.
 * Verifies tip retrieval, filtering, and sorting behavior.
 */

import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { AssistenteService } from './assistente.service';
import { Dica, DicasResponse } from '../models/assistente.model';

describe('AssistenteService', () => {
  let service: AssistenteService;

  beforeEach(() => {
    vi.useFakeTimers();

    TestBed.configureTestingModule({
      providers: [AssistenteService],
    });

    service = TestBed.inject(AssistenteService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('obterDicasPorEtapa', () => {
    it('should return tips for a valid step key', async () => {
      const responsePromise = firstValueFrom(service.obterDicasPorEtapa('identificacao'));

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas.length).toBeGreaterThan(0);
      expect(response.temMaisDicas).toBe(false);
    });

    it('should return empty array for unknown step key', async () => {
      const responsePromise = firstValueFrom(service.obterDicasPorEtapa('unknown-step'));

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas).toEqual([]);
      expect(response.temMaisDicas).toBe(false);
    });

    it('should return tips sorted by relevancia descending', async () => {
      const responsePromise = firstValueFrom(service.obterDicasPorEtapa('taxas'));

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas.length).toBeGreaterThan(1);

      // Verify descending order
      const relevancias = response.dicas.map((d) => d.relevancia);
      for (let i = 1; i < relevancias.length; i++) {
        expect(relevancias[i - 1]).toBeGreaterThanOrEqual(relevancias[i]);
      }
    });

    it('should simulate ~800ms delay', async () => {
      let completed = false;

      service.obterDicasPorEtapa('identificacao').subscribe(() => {
        completed = true;
      });

      // Should not be completed immediately
      expect(completed).toBe(false);

      // Should not be completed at 700ms
      vi.advanceTimersByTime(700);
      expect(completed).toBe(false);

      // Should be completed at 800ms
      vi.advanceTimersByTime(100);
      expect(completed).toBe(true);
    });

    it('should return tips for all wizard step keys', async () => {
      const stepKeys = [
        'identificacao',
        'classificacao',
        'caracteristicas',
        'parametrosCota',
        'taxas',
        'prazos',
        'classes',
        'parametrosFidc',
        'vinculos',
        'documentos',
        'revisao',
      ];

      for (const stepKey of stepKeys) {
        const responsePromise = firstValueFrom(service.obterDicasPorEtapa(stepKey));

        vi.advanceTimersByTime(800);

        const response = await responsePromise;

        expect(response).toBeDefined();
        expect(Array.isArray(response.dicas)).toBe(true);
      }
    });
  });

  describe('obterDicasPorCampo', () => {
    it('should filter tips by campo', async () => {
      const responsePromise = firstValueFrom(
        service.obterDicasPorCampo('taxas', 'taxaPerformance')
      );

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas.length).toBeGreaterThan(0);

      // All returned tips should relate to taxaPerformance
      for (const dica of response.dicas) {
        expect(dica.camposRelacionados).toContain('taxaPerformance');
      }
    });

    it('should return empty array when no tips match campo', async () => {
      const responsePromise = firstValueFrom(
        service.obterDicasPorCampo('taxas', 'campoInexistente')
      );

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas).toEqual([]);
    });

    it('should return empty array for unknown step key', async () => {
      const responsePromise = firstValueFrom(
        service.obterDicasPorCampo('unknown-step', 'campo')
      );

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas).toEqual([]);
    });

    it('should simulate ~800ms delay', async () => {
      let completed = false;

      service.obterDicasPorCampo('taxas', 'taxaAdministracao').subscribe(() => {
        completed = true;
      });

      expect(completed).toBe(false);
      vi.advanceTimersByTime(800);
      expect(completed).toBe(true);
    });
  });

  describe('obterTodasDicas', () => {
    it('should return all tips organized by step key', async () => {
      const resultPromise = firstValueFrom(service.obterTodasDicas());

      vi.advanceTimersByTime(800);

      const result = await resultPromise;

      expect(result).toBeDefined();
      expect(typeof result).toBe('object');
      expect(Object.keys(result).length).toBeGreaterThan(0);

      // Check some expected keys
      expect(result['identificacao']).toBeDefined();
      expect(result['taxas']).toBeDefined();
      expect(result['revisao']).toBeDefined();
    });

    it('should simulate ~800ms delay', async () => {
      let completed = false;

      service.obterTodasDicas().subscribe(() => {
        completed = true;
      });

      expect(completed).toBe(false);
      vi.advanceTimersByTime(800);
      expect(completed).toBe(true);
    });
  });

  describe('Dica structure', () => {
    it('should return dicas with required fields', async () => {
      const responsePromise = firstValueFrom(service.obterDicasPorEtapa('taxas'));

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      expect(response).toBeDefined();
      expect(response.dicas.length).toBeGreaterThan(0);

      const dica = response.dicas[0];

      // Required fields
      expect(dica.id).toBeDefined();
      expect(typeof dica.id).toBe('string');
      expect(dica.tipo).toMatch(/^(referencia|sugestao|alerta|informacao)$/);
      expect(dica.titulo).toBeDefined();
      expect(typeof dica.titulo).toBe('string');
      expect(dica.conteudo).toBeDefined();
      expect(typeof dica.conteudo).toBe('string');
      expect(typeof dica.relevancia).toBe('number');
      expect(dica.relevancia).toBeGreaterThanOrEqual(0);
      expect(dica.relevancia).toBeLessThanOrEqual(1);
      expect(Array.isArray(dica.camposRelacionados)).toBe(true);
    });

    it('should include fonte for regulatory tips', async () => {
      const responsePromise = firstValueFrom(service.obterDicasPorEtapa('taxas'));

      vi.advanceTimersByTime(800);

      const response = await responsePromise;

      // Find a tip with fonte
      const tipWithFonte = response.dicas.find((d) => d.fonte);

      expect(tipWithFonte).toBeDefined();
      expect(tipWithFonte!.fonte!.documento).toBeDefined();
      expect(tipWithFonte!.fonte!.dataAtualizacao).toBeDefined();
    });

    it('should include variety of tip types', async () => {
      const allTipsPromise = firstValueFrom(service.obterTodasDicas());

      vi.advanceTimersByTime(800);

      const allTips = await allTipsPromise;
      const allDicas = Object.values(allTips).flat();
      const tipos = new Set(allDicas.map((d) => d.tipo));

      // Should have multiple types
      expect(tipos.size).toBeGreaterThan(1);

      // Should include these types
      expect(tipos.has('referencia')).toBe(true);
      expect(tipos.has('sugestao')).toBe(true);
      expect(tipos.has('alerta')).toBe(true);
    });
  });

  describe('Immutability', () => {
    it('should not mutate original data when sorting', async () => {
      // Get tips twice
      const response1Promise = firstValueFrom(service.obterDicasPorEtapa('taxas'));
      vi.advanceTimersByTime(800);
      const response1 = await response1Promise;

      const response2Promise = firstValueFrom(service.obterDicasPorEtapa('taxas'));
      vi.advanceTimersByTime(800);
      const response2 = await response2Promise;

      // Both should have same content
      expect(response1.dicas.length).toBe(response2.dicas.length);
      expect(response1.dicas.map((d) => d.id)).toEqual(
        response2.dicas.map((d) => d.id)
      );
    });
  });
});
