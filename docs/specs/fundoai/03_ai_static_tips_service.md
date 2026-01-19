# Slice 03: Static Tips Service

## Objective

Create an Angular service that provides static, hardcoded tips per wizard step. This serves as the foundation for the MVP without backend integration.

## Scope

- Define tip data models/interfaces
- Create AssistenteService with static tip data
- Provide tips filtered by wizard step
- Simulate async behavior with delay

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular services following modern patterns.

## Technical Details

### File Locations

```
apps/core-ledger-ui/src/app/features/cadastros/fundos/wizard/services/
├── assistente.service.ts
└── assistente.types.ts
```

### Type Definitions

```typescript
// assistente.types.ts

export type TipoDica = 'referencia' | 'sugestao' | 'alerta' | 'informacao';

export interface FonteDica {
  documento: string;
  secao?: string;
  dataAtualizacao: string;
}

export interface Dica {
  id: string;
  tipo: TipoDica;
  titulo: string;
  conteudo: string;       // Supports markdown
  fonte?: FonteDica;
  relevancia: number;     // 0-1
  camposRelacionados: string[];
}

export interface DicasResponse {
  dicas: Dica[];
  temMaisDicas: boolean;
}

export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

export interface AssistentePanelError {
  message: string;
  canRetry: boolean;
}

// Wizard step identifiers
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

### AssistenteService

```typescript
// assistente.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable, of, delay } from 'rxjs';
import { Dica, DicasResponse, WizardStepId } from './assistente.types';

@Injectable({
  providedIn: 'root'
})
export class AssistenteService {
  private readonly SIMULATED_DELAY_MS = 800;

  // Static tips database - organized by step
  private readonly dicasPorEtapa: Record<WizardStepId, Dica[]> = {
    identificacao: [
      {
        id: 'id-001',
        tipo: 'informacao',
        titulo: 'Nome do Fundo',
        conteudo: 'O nome deve seguir as regras da **CVM** e incluir a classificação ANBIMA quando aplicável.',
        fonte: {
          documento: 'Resolução CVM 175',
          secao: 'Art. 8º',
          dataAtualizacao: '2025-12-01'
        },
        relevancia: 0.9,
        camposRelacionados: ['nome', 'nomeFantasia']
      },
      {
        id: 'id-002',
        tipo: 'sugestao',
        titulo: 'CNPJ',
        conteudo: 'Certifique-se de que o CNPJ está ativo na Receita Federal antes de prosseguir.',
        relevancia: 0.85,
        camposRelacionados: ['cnpj']
      }
    ],

    classificacao: [
      {
        id: 'cl-001',
        tipo: 'referencia',
        titulo: 'Classificação CVM',
        conteudo: 'A classificação CVM determina as regras de enquadramento e limites de concentração do fundo.',
        fonte: {
          documento: 'Resolução CVM 175',
          secao: 'Anexo Normativo I',
          dataAtualizacao: '2025-12-01'
        },
        relevancia: 0.95,
        camposRelacionados: ['classificacaoCvm']
      },
      {
        id: 'cl-002',
        tipo: 'informacao',
        titulo: 'Classificação ANBIMA',
        conteudo: 'A classificação ANBIMA é **obrigatória** para fundos destinados ao varejo e recomendada para os demais.',
        fonte: {
          documento: 'Código ANBIMA',
          secao: 'Capítulo III',
          dataAtualizacao: '2025-11-15'
        },
        relevancia: 0.9,
        camposRelacionados: ['classificacaoAnbima']
      }
    ],

    caracteristicas: [
      {
        id: 'ca-001',
        tipo: 'sugestao',
        titulo: 'Público Alvo',
        conteudo: 'Fundos para **Investidores Qualificados** possuem maior flexibilidade regulatória, mas menor base de distribuição.',
        relevancia: 0.88,
        camposRelacionados: ['publicoAlvo']
      }
    ],

    'parametros-cota': [
      {
        id: 'pc-001',
        tipo: 'referencia',
        titulo: 'Cota de Abertura vs Fechamento',
        conteudo: 'Fundos de **Renda Fixa** e **Referenciados** geralmente utilizam cota de abertura. Fundos de **Ações** e **Multimercado** utilizam cota de fechamento.',
        fonte: {
          documento: 'Manual de Marcação a Mercado ANBIMA',
          dataAtualizacao: '2025-10-20'
        },
        relevancia: 0.92,
        camposRelacionados: ['tipoCota']
      }
    ],

    taxas: [
      {
        id: 'tx-001',
        tipo: 'referencia',
        titulo: 'Taxa de Administração',
        conteudo: 'Para fundos **Multimercado** destinados a Investidores Qualificados, a taxa média de mercado está entre **1.5% e 2.0% a.a.**',
        fonte: {
          documento: 'Pesquisa de Taxas ANBIMA',
          dataAtualizacao: '2026-01-10'
        },
        relevancia: 0.95,
        camposRelacionados: ['taxaAdministracao']
      },
      {
        id: 'tx-002',
        tipo: 'sugestao',
        titulo: 'High Water Mark',
        conteudo: 'Considere implementar **High Water Mark** para taxa de performance. Esta prática é bem vista pelo mercado e oferece proteção ao cotista.',
        fonte: {
          documento: 'Código ANBIMA de Melhores Práticas',
          secao: 'Art. 15',
          dataAtualizacao: '2025-12-01'
        },
        relevancia: 0.88,
        camposRelacionados: ['highWaterMark', 'taxaPerformance']
      },
      {
        id: 'tx-003',
        tipo: 'alerta',
        titulo: 'Taxa de Performance',
        conteudo: 'Taxas de performance acima de **20%** podem ser questionadas por investidores institucionais. Avalie o posicionamento competitivo.',
        relevancia: 0.82,
        camposRelacionados: ['taxaPerformance']
      }
    ],

    prazos: [
      {
        id: 'pz-001',
        tipo: 'informacao',
        titulo: 'Prazo de Cotização',
        conteudo: 'O prazo de cotização (D+N) impacta diretamente a **liquidez** percebida pelo investidor. Fundos com D+0 ou D+1 são mais atrativos para varejo.',
        relevancia: 0.9,
        camposRelacionados: ['prazoCotizacao']
      },
      {
        id: 'pz-002',
        tipo: 'sugestao',
        titulo: 'Carência',
        conteudo: 'Períodos de carência são comuns em fundos de **crédito privado** e **estruturados**. Para fundos líquidos, evite carência quando possível.',
        relevancia: 0.85,
        camposRelacionados: ['carencia']
      }
    ],

    classes: [
      {
        id: 'cs-001',
        tipo: 'informacao',
        titulo: 'Classes de Cotas',
        conteudo: 'A criação de múltiplas classes permite **diferenciação de taxas** por perfil de investidor, mantendo a gestão unificada.',
        fonte: {
          documento: 'Resolução CVM 175',
          secao: 'Art. 12',
          dataAtualizacao: '2025-12-01'
        },
        relevancia: 0.9,
        camposRelacionados: ['classes']
      }
    ],

    revisao: [
      {
        id: 'rv-001',
        tipo: 'informacao',
        titulo: 'Revisão Final',
        conteudo: 'Verifique todos os dados antes de enviar. Alterações após o registro podem exigir **assembleia de cotistas**.',
        relevancia: 0.95,
        camposRelacionados: []
      }
    ]
  };

  /**
   * Get tips for a specific wizard step
   * Returns Observable to simulate async behavior
   */
  obterDicasPorEtapa(etapa: WizardStepId): Observable<DicasResponse> {
    const dicas = this.dicasPorEtapa[etapa] || [];

    // Sort by relevance (descending)
    const dicasOrdenadas = [...dicas].sort((a, b) => b.relevancia - a.relevancia);

    return of({
      dicas: dicasOrdenadas,
      temMaisDicas: false
    }).pipe(delay(this.SIMULATED_DELAY_MS));
  }

  /**
   * Get tips for a specific field within a step
   */
  obterDicasPorCampo(etapa: WizardStepId, campo: string): Observable<DicasResponse> {
    const todasDicas = this.dicasPorEtapa[etapa] || [];

    const dicasFiltradas = todasDicas.filter(
      dica => dica.camposRelacionados.includes(campo)
    );

    return of({
      dicas: dicasFiltradas,
      temMaisDicas: false
    }).pipe(delay(this.SIMULATED_DELAY_MS));
  }

  /**
   * Get all tips (for debugging/testing)
   */
  obterTodasDicas(): Observable<Record<WizardStepId, Dica[]>> {
    return of(this.dicasPorEtapa);
  }
}
```

## Acceptance Criteria

- [ ] Types defined in separate file (assistente.types.ts)
- [ ] Service is providedIn: 'root'
- [ ] Static tips defined for all wizard steps
- [ ] Tips include variety of tipos (referencia, sugestao, alerta, informacao)
- [ ] Tips include fonte references where applicable
- [ ] obterDicasPorEtapa returns Observable with simulated delay
- [ ] obterDicasPorCampo filters by campo
- [ ] Tips sorted by relevancia

## Test Plan

> **Testing Directive**: This slice tests a service (not a UI component). Per `docs/testing/angular-ui-testing-directive.md`, service unit tests are acceptable to test directly since they have no user-visible output. Use Vitest patterns (`vi.useFakeTimers()`) for async operations.

### Unit Tests

```typescript
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AssistenteService } from './assistente.service';

describe('AssistenteService', () => {
  let service: AssistenteService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(AssistenteService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns tips with proper structure for identificacao step', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('identificacao').subscribe(response => {
        expect(response.dicas.length).toBeGreaterThan(0);
        expect(response.dicas[0]).toHaveProperty('id');
        expect(response.dicas[0]).toHaveProperty('tipo');
        expect(response.dicas[0]).toHaveProperty('titulo');
        expect(response.dicas[0]).toHaveProperty('conteudo');
        expect(response.dicas[0]).toHaveProperty('relevancia');
        expect(response.dicas[0]).toHaveProperty('camposRelacionados');
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('returns multiple tips for taxas step with different tipos', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(response => {
        expect(response.dicas.length).toBeGreaterThanOrEqual(3);
        const tipos = response.dicas.map(d => d.tipo);
        expect(tipos).toContain('referencia');
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('filters tips by campo returning only matching results', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorCampo('taxas', 'taxaAdministracao').subscribe(response => {
        expect(response.dicas.length).toBeGreaterThan(0);
        expect(response.dicas.every(d =>
          d.camposRelacionados.includes('taxaAdministracao')
        )).toBe(true);
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('sorts tips by relevancia in descending order', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('taxas').subscribe(response => {
        for (let i = 1; i < response.dicas.length; i++) {
          expect(response.dicas[i - 1].relevancia)
            .toBeGreaterThanOrEqual(response.dicas[i].relevancia);
        }
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('returns empty array for unknown wizard step', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('unknown' as any).subscribe(response => {
        expect(response.dicas).toEqual([]);
        expect(response.temMaisDicas).toBe(false);
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('includes fonte reference for regulatory tips', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterDicasPorEtapa('classificacao').subscribe(response => {
        const tipWithFonte = response.dicas.find(d => d.fonte);
        expect(tipWithFonte).toBeTruthy();
        expect(tipWithFonte!.fonte!.documento).toBeDefined();
        resolve();
      });
    });

    vi.advanceTimersByTime(1000);
    await responsePromise;
  });

  it('returns all tips across all steps via obterTodasDicas', async () => {
    const responsePromise = new Promise<void>((resolve) => {
      service.obterTodasDicas().subscribe(allTips => {
        expect(allTips).toHaveProperty('identificacao');
        expect(allTips).toHaveProperty('taxas');
        expect(allTips).toHaveProperty('revisao');
        resolve();
      });
    });

    await responsePromise;
  });
});
```

### Manual Testing

1. Import service in a component
2. Call obterDicasPorEtapa('taxas')
3. Verify response contains expected tips
4. Verify delay is observable (~800ms)

## Dependencies

- Slice 01: Tips Panel Skeleton
- Slice 02: Tips Panel States

## Estimated Effort

Small-Medium - Defining data models and static tip content
