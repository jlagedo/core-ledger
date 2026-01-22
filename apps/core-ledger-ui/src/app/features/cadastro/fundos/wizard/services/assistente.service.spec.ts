/**
 * AssistenteService Tests
 *
 * Tests for the API-integrated tips service.
 * Verifies API integration, caching, retry logic, and error handling.
 */

import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AssistenteService } from './assistente.service';

const API_BASE = '/api/v1/assistente';

// Mock API response
const mockApiResponse = {
  dicas: [
    {
      id: 'tip-1',
      tipo: 'referencia',
      titulo: 'Test Tip 1',
      conteudo: 'Test content 1',
      fonte: {
        documento: 'Test Document',
        secao: 'Section 1',
        dataAtualizacao: '2024-01-15',
      },
      relevancia: 0.95,
      camposRelacionados: ['field1', 'field2'],
    },
    {
      id: 'tip-2',
      tipo: 'sugestao',
      titulo: 'Test Tip 2',
      conteudo: 'Test content 2',
      relevancia: 0.85,
      camposRelacionados: ['field3'],
    },
  ],
  temMaisDicas: false,
};

describe('AssistenteService', () => {
  let service: AssistenteService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();

    TestBed.configureTestingModule({
      providers: [AssistenteService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AssistenteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  // ==========================================================================
  // API Integration Tests
  // ==========================================================================

  describe('API Integration', () => {
    it('should call API with correct URL for step', () => {
      service.obterDicasPorEtapa('taxas').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      expect(req.request.method).toBe('GET');
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (taxas → 5)', () => {
      service.obterDicasPorEtapa('taxas').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (identificacao → 1)', () => {
      service.obterDicasPorEtapa('identificacao').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/1`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (classificacao → 2)', () => {
      service.obterDicasPorEtapa('classificacao').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/2`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (caracteristicas → 3)', () => {
      service.obterDicasPorEtapa('caracteristicas').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/3`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (parametrosCota → 4)', () => {
      service.obterDicasPorEtapa('parametrosCota').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/4`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (prazos → 6)', () => {
      service.obterDicasPorEtapa('prazos').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/6`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (classes → 7)', () => {
      service.obterDicasPorEtapa('classes').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/7`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (parametrosFidc → 8)', () => {
      service.obterDicasPorEtapa('parametrosFidc').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/8`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (vinculos → 9)', () => {
      service.obterDicasPorEtapa('vinculos').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/9`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (documentos → 10)', () => {
      service.obterDicasPorEtapa('documentos').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/10`);
      req.flush(mockApiResponse);
    });

    it('should map step ID correctly to API etapa (revisao → 11)', () => {
      service.obterDicasPorEtapa('revisao').subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/11`);
      req.flush(mockApiResponse);
    });

    it('should map response fields correctly (id, tipo, titulo, conteudo)', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);

      expect(result.dicas[0].id).toBe('tip-1');
      expect(result.dicas[0].tipo).toBe('referencia');
      expect(result.dicas[0].titulo).toBe('Test Tip 1');
      expect(result.dicas[0].conteudo).toBe('Test content 1');
    });

    it('should map fonte when present in API response', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);

      expect(result.dicas[0].fonte).toBeDefined();
      expect(result.dicas[0].fonte.documento).toBe('Test Document');
      expect(result.dicas[0].fonte.secao).toBe('Section 1');
      expect(result.dicas[0].fonte.dataAtualizacao).toBe('2024-01-15');
    });

    it('should map fonte as undefined when absent in API response', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);

      expect(result.dicas[1].fonte).toBeUndefined();
    });

    it('should map tipo correctly (string → enum)', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush({
        dicas: [
          { id: '1', tipo: 'referencia', titulo: 't', conteudo: 'c', relevancia: 0.5 },
          { id: '2', tipo: 'sugestao', titulo: 't', conteudo: 'c', relevancia: 0.5 },
          { id: '3', tipo: 'alerta', titulo: 't', conteudo: 'c', relevancia: 0.5 },
          { id: '4', tipo: 'informacao', titulo: 't', conteudo: 'c', relevancia: 0.5 },
          { id: '5', tipo: 'invalid-type', titulo: 't', conteudo: 'c', relevancia: 0.5 },
        ],
        temMaisDicas: false,
      });

      expect(result.dicas[0].tipo).toBe('referencia');
      expect(result.dicas[1].tipo).toBe('sugestao');
      expect(result.dicas[2].tipo).toBe('alerta');
      expect(result.dicas[3].tipo).toBe('informacao');
      expect(result.dicas[4].tipo).toBe('informacao'); // Invalid type defaults to 'informacao'
    });
  });

  // ==========================================================================
  // Caching Tests
  // ==========================================================================

  describe('Caching', () => {
    it('should return cached response for repeated requests to same step (1 API call)', () => {
      // First request
      service.obterDicasPorEtapa('taxas').subscribe();
      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);

      // Second request - should use cache
      service.obterDicasPorEtapa('taxas').subscribe();

      // No additional HTTP request should be made
      httpMock.expectNone(`${API_BASE}/dicas/etapa/5`);
    });

    it('should make new API call for different steps', () => {
      // First step
      service.obterDicasPorEtapa('taxas').subscribe();
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush(mockApiResponse);

      // Different step
      service.obterDicasPorEtapa('prazos').subscribe();
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/6`);
      req2.flush(mockApiResponse);
    });

    it('should invalidate cache and force new call after limparCache()', () => {
      // First request
      service.obterDicasPorEtapa('taxas').subscribe();
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush(mockApiResponse);

      // Clear cache
      service.limparCache();

      // Second request - should make new API call
      service.obterDicasPorEtapa('taxas').subscribe();
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush(mockApiResponse);
    });

    it('should expire cache after TTL (5 minutes)', () => {
      // First request
      service.obterDicasPorEtapa('taxas').subscribe();
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush(mockApiResponse);

      // Advance time past TTL (5 minutes + 1ms)
      vi.advanceTimersByTime(5 * 60 * 1000 + 1);

      // Second request - should make new API call due to expired cache
      service.obterDicasPorEtapa('taxas').subscribe();
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush(mockApiResponse);
    });

    it('should not expire cache before TTL', () => {
      // First request
      service.obterDicasPorEtapa('taxas').subscribe();
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush(mockApiResponse);

      // Advance time but stay within TTL (4 minutes 59 seconds)
      vi.advanceTimersByTime(4 * 60 * 1000 + 59 * 1000);

      // Second request - should use cache
      service.obterDicasPorEtapa('taxas').subscribe();

      // No additional HTTP request should be made
      httpMock.expectNone(`${API_BASE}/dicas/etapa/5`);
    });
  });

  // ==========================================================================
  // Retry Logic Tests
  // ==========================================================================

  describe('Retry Logic', () => {
    it('should retry with exponential backoff on 5xx error (1s, 2s, 4s)', () => {
      let completed = false;
      service.obterDicasPorEtapa('taxas').subscribe(() => (completed = true));

      // First request - returns 500
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });
      expect(completed).toBe(false);

      // Wait 1s for first retry
      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });
      expect(completed).toBe(false);

      // Wait 2s for second retry
      vi.advanceTimersByTime(2000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });
      expect(completed).toBe(false);

      // Wait 4s for third retry
      vi.advanceTimersByTime(4000);
      const req4 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req4.flush(mockApiResponse);
      expect(completed).toBe(true);
    });

    it('should retry maximum 3 times before final failure', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      // Initial request + 3 retries = 4 total requests
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(2000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(4000);
      const req4 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req4.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // After all retries exhausted, should return empty response
      expect(result).toEqual({ dicas: [], temMaisDicas: false });
    });

    it('should return empty response after retry exhaustion', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      // Exhaust all retries
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(2000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(4000);
      const req4 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req4.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(result).toEqual({ dicas: [], temMaisDicas: false });
    });

    it('should NOT retry on 4xx error', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      // 400 error - should not retry
      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush('Bad Request', { status: 400, statusText: 'Bad Request' });

      // Advance time - no retry should occur
      vi.advanceTimersByTime(5000);

      // No additional requests
      httpMock.expectNone(`${API_BASE}/dicas/etapa/5`);

      // Should return empty response immediately
      expect(result).toEqual({ dicas: [], temMaisDicas: false });
    });

    it('should retry on network error (status 0)', () => {
      let completed = false;
      service.obterDicasPorEtapa('taxas').subscribe(() => (completed = true));

      // Network error
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.error(new ProgressEvent('error'), { status: 0, statusText: 'Network Error' });
      expect(completed).toBe(false);

      // Wait for retry
      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush(mockApiResponse);
      expect(completed).toBe(true);
    });
  });

  // ==========================================================================
  // Error Handling Tests
  // ==========================================================================

  describe('Error Handling', () => {
    it('should return empty response on API error (never throws)', () => {
      let result: any;
      let error: any;

      service.obterDicasPorEtapa('taxas').subscribe({
        next: (r) => (result = r),
        error: (e) => (error = e),
      });

      // Exhaust retries
      const req1 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(2000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(4000);
      const req4 = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req4.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Should have result, not error
      expect(result).toEqual({ dicas: [], temMaisDicas: false });
      expect(error).toBeUndefined();
    });

    it('should return of(undefined) on feedback error (never fails)', () => {
      let completed = false;
      let error: any;

      service.registrarFeedback('tip-1', true).subscribe({
        next: () => (completed = true),
        error: (e) => (error = e),
      });

      // Feedback error
      const req = httpMock.expectOne(`${API_BASE}/feedback`);
      req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      expect(completed).toBe(true);
      expect(error).toBeUndefined();
    });
  });

  // ==========================================================================
  // Data Mapping Tests
  // ==========================================================================

  describe('Data Mapping', () => {
    it('should map camposRelacionados as empty array when absent', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush({
        dicas: [{ id: '1', tipo: 'info', titulo: 't', conteudo: 'c', relevancia: 0.5 }],
        temMaisDicas: false,
      });

      expect(result.dicas[0].camposRelacionados).toEqual([]);
    });

    it('should map relevancia correctly', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush(mockApiResponse);

      expect(result.dicas[0].relevancia).toBe(0.95);
      expect(result.dicas[1].relevancia).toBe(0.85);
    });

    it('should map temMaisDicas correctly', () => {
      let result: any;
      service.obterDicasPorEtapa('taxas').subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      req.flush({ ...mockApiResponse, temMaisDicas: true });

      expect(result.temMaisDicas).toBe(true);
    });
  });

  // ==========================================================================
  // Contextual Tips Tests
  // ==========================================================================

  describe('obterDicasContextuais', () => {
    it('should call POST endpoint with context', () => {
      service
        .obterDicasContextuais('taxas', {
          tipoFundo: 'FIM',
          classificacaoCvm: 'Multimercado',
          publicoAlvo: 'Qualificado',
          campoAtivo: 'taxaPerformance',
        })
        .subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        etapa: 5,
        tipoFundo: 'FIM',
        classificacaoCvm: 'Multimercado',
        publicoAlvo: 'Qualificado',
        contextoFormulario: undefined,
        campoAtivo: 'taxaPerformance',
      });
      req.flush(mockApiResponse);
    });

    it('should NOT use cache for contextual requests', () => {
      // First request
      service.obterDicasContextuais('taxas', { tipoFundo: 'FIM' }).subscribe();
      const req1 = httpMock.expectOne(`${API_BASE}/dicas`);
      req1.flush(mockApiResponse);

      // Second request - should make new API call (no cache)
      service.obterDicasContextuais('taxas', { tipoFundo: 'FIM' }).subscribe();
      const req2 = httpMock.expectOne(`${API_BASE}/dicas`);
      req2.flush(mockApiResponse);
    });
  });

  // ==========================================================================
  // Feedback Tests
  // ==========================================================================

  describe('registrarFeedback', () => {
    it('should call POST endpoint with correct payload', () => {
      service
        .registrarFeedback('tip-1', true, {
          etapa: 5,
          tipoFundo: 'FIM',
        })
        .subscribe();

      const req = httpMock.expectOne(`${API_BASE}/feedback`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        dicaId: 'tip-1',
        util: true,
        contexto: {
          etapa: 5,
          tipoFundo: 'FIM',
        },
      });
      req.flush(null);
    });

    it('should call POST with util=false for negative feedback', () => {
      service.registrarFeedback('tip-1', false).subscribe();

      const req = httpMock.expectOne(`${API_BASE}/feedback`);
      expect(req.request.body.util).toBe(false);
      req.flush(null);
    });

    it('should handle optional contexto', () => {
      service.registrarFeedback('tip-1', true).subscribe();

      const req = httpMock.expectOne(`${API_BASE}/feedback`);
      expect(req.request.body.contexto).toBeUndefined();
      req.flush(null);
    });
  });

  // ==========================================================================
  // obterDicasComContexto Tests (Slice 12)
  // ==========================================================================

  describe('obterDicasComContexto', () => {
    const mockContexto = {
      etapa: 5,
      etapaId: 'taxas' as const,
      tipoFundo: 'FIM',
      classificacaoCvm: 'MULTIMERCADO',
      publicoAlvo: 'QUALIFICADO',
      valoresFormulario: { taxaAdministracao: 1.5 },
    };

    it('should send all context fields in request', () => {
      service.obterDicasComContexto(mockContexto).subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({
        etapa: 5,
        tipoFundo: 'FIM',
        classificacaoCvm: 'MULTIMERCADO',
        publicoAlvo: 'QUALIFICADO',
        contextoFormulario: { taxaAdministracao: 1.5 },
      });
      req.flush(mockApiResponse);
    });

    it('should include etapa, tipoFundo, classificacaoCvm, publicoAlvo, contextoFormulario in request', () => {
      service.obterDicasComContexto(mockContexto).subscribe();

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      const body = req.request.body;
      expect(body.etapa).toBe(5);
      expect(body.tipoFundo).toBe('FIM');
      expect(body.classificacaoCvm).toBe('MULTIMERCADO');
      expect(body.publicoAlvo).toBe('QUALIFICADO');
      expect(body.contextoFormulario).toEqual({ taxaAdministracao: 1.5 });
      req.flush(mockApiResponse);
    });

    it('should retry 2x with 1s delay on API failure', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      // First request - returns 500
      const req1 = httpMock.expectOne(`${API_BASE}/dicas`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Wait 1s for first retry
      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Wait 1s for second retry
      vi.advanceTimersByTime(1000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas`);
      req3.flush(mockApiResponse);

      expect(result.fonte).toBe('claude');
    });

    it('should fallback to obterDicasPorEtapa after retry failure', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      // First request - returns 500
      const req1 = httpMock.expectOne(`${API_BASE}/dicas`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Wait 1s for first retry
      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Wait 1s for second retry
      vi.advanceTimersByTime(1000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Should now call fallback (obterDicasPorEtapa)
      const fallbackReq = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      fallbackReq.flush(mockApiResponse);

      expect(result.fonte).toBe('static');
    });

    it('should return static tips from fallback', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      // Exhaust retries
      const req1 = httpMock.expectOne(`${API_BASE}/dicas`);
      req1.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(1000);
      const req2 = httpMock.expectOne(`${API_BASE}/dicas`);
      req2.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      vi.advanceTimersByTime(1000);
      const req3 = httpMock.expectOne(`${API_BASE}/dicas`);
      req3.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

      // Fallback should succeed
      const fallbackReq = httpMock.expectOne(`${API_BASE}/dicas/etapa/5`);
      fallbackReq.flush(mockApiResponse);

      expect(result.dicas.length).toBe(2);
      expect(result.fonte).toBe('static');
    });

    it('should return fonte: claude on success', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      req.flush(mockApiResponse);

      expect(result.fonte).toBe('claude');
    });

    it('should set state to success when dicas length > 0', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      req.flush(mockApiResponse);

      expect(result.dicas.length).toBeGreaterThan(0);
    });

    it('should return empty dicas array when response has no dicas', () => {
      let result: any;
      service.obterDicasComContexto(mockContexto).subscribe((r) => (result = r));

      const req = httpMock.expectOne(`${API_BASE}/dicas`);
      req.flush({ dicas: [], temMaisDicas: false });

      expect(result.dicas).toEqual([]);
    });
  });
});
