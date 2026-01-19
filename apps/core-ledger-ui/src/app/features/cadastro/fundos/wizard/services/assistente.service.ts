/**
 * Assistente de Dicas Service
 *
 * Provides contextual tips for each wizard step.
 * MVP implementation with static, hardcoded tips.
 * Future versions will integrate with backend AI service.
 */

import { Injectable } from '@angular/core';
import { Observable, of, delay, map } from 'rxjs';
import { Dica, DicasResponse } from '../models/assistente.model';

/** Simulated network delay in milliseconds */
const SIMULATED_DELAY_MS = 800;

/**
 * Static tips data organized by wizard step key.
 * Tips are sorted by relevancia (highest first) when returned.
 */
const STATIC_TIPS: Record<string, Dica[]> = {
  identificacao: [
    {
      id: 'identificacao-nome-1',
      tipo: 'referencia',
      titulo: 'Nomenclatura do Fundo',
      conteudo:
        'O nome do fundo deve seguir o padrão ANBIMA: **[Gestor] [Estratégia] [Classe] FI/FIC**. ' +
        'Exemplo: "XYZ Capital Multimercado Long Biased FIM".',
      fonte: {
        documento: 'Código ANBIMA de Regulação e Melhores Práticas',
        secao: 'Capítulo II - Denominação',
        dataAtualizacao: '2024-01-15',
      },
      relevancia: 0.95,
      camposRelacionados: ['nome', 'nomeFantasia'],
    },
    {
      id: 'identificacao-cnpj-1',
      tipo: 'alerta',
      titulo: 'Validação de CNPJ',
      conteudo:
        'O CNPJ informado será validado junto à base da Receita Federal. ' +
        'Certifique-se de que o fundo já possui **CNPJ ativo** antes de prosseguir.',
      relevancia: 0.9,
      camposRelacionados: ['cnpj'],
    },
  ],

  classificacao: [
    {
      id: 'classificacao-cvm-1',
      tipo: 'referencia',
      titulo: 'Classificação CVM 175',
      conteudo:
        'A Resolução CVM 175 define as categorias de fundos: **Renda Fixa, Ações, Multimercado, Cambial e Previdência**. ' +
        'A classificação determina as regras de composição da carteira.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Anexo Normativo I',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.95,
      camposRelacionados: ['classificacaoCvm', 'tipoFundo'],
    },
    {
      id: 'classificacao-anbima-1',
      tipo: 'sugestao',
      titulo: 'Classificação ANBIMA',
      conteudo:
        'A classificação ANBIMA é mais granular que a CVM. ' +
        'Selecione a categoria que melhor reflete a **estratégia de investimento** do fundo para facilitar a comparação com peers.',
      fonte: {
        documento: 'Diretrizes ANBIMA de Classificação de Fundos',
        dataAtualizacao: '2024-06-01',
      },
      relevancia: 0.85,
      camposRelacionados: ['classificacaoAnbima', 'subclassificacaoAnbima'],
    },
  ],

  caracteristicas: [
    {
      id: 'caracteristicas-publico-1',
      tipo: 'alerta',
      titulo: 'Público Alvo e Adequação',
      conteudo:
        'A definição do público alvo impacta diretamente nos **requisitos de suitability**. ' +
        'Fundos para investidores qualificados ou profissionais possuem regras diferenciadas de divulgação.',
      fonte: {
        documento: 'Resolução CVM 30',
        secao: 'Art. 9º - Adequação do Investimento',
        dataAtualizacao: '2023-05-15',
      },
      relevancia: 0.9,
      camposRelacionados: ['publicoAlvo', 'tipoInvestidor'],
    },
  ],

  parametrosCota: [
    {
      id: 'parametrosCota-abertura-1',
      tipo: 'informacao',
      titulo: 'Cota de Abertura vs Fechamento',
      conteudo:
        'Fundos com **cota de abertura** (D+0) permitem resgate com valor conhecido no momento da solicitação. ' +
        'Fundos com cota de **fechamento** (D+1) calculam o valor após o encerramento do mercado.',
      relevancia: 0.85,
      camposRelacionados: ['tipoCota', 'horaCotizacao'],
    },
  ],

  taxas: [
    {
      id: 'taxas-admin-1',
      tipo: 'referencia',
      titulo: 'Taxa de Administração',
      conteudo:
        'A taxa de administração deve ser expressa em **% ao ano sobre o PL médio**. ' +
        'Inclui remuneração do administrador, gestor, custodiante e distribuidor.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Art. 91 - Encargos do Fundo',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.95,
      camposRelacionados: ['taxaAdministracao', 'taxaAdministracaoMaxima'],
    },
    {
      id: 'taxas-performance-1',
      tipo: 'sugestao',
      titulo: 'Taxa de Performance com HWM',
      conteudo:
        'Recomenda-se utilizar **High Water Mark (HWM)** para cálculo de performance. ' +
        'Isso garante que o gestor só receba performance sobre ganhos que excedam o pico histórico.',
      fonte: {
        documento: 'Código ANBIMA de Regulação e Melhores Práticas',
        secao: 'Capítulo V - Taxa de Performance',
        dataAtualizacao: '2024-01-15',
      },
      relevancia: 0.9,
      camposRelacionados: ['taxaPerformance', 'possuiHWM', 'benchmark'],
    },
    {
      id: 'taxas-performance-2',
      tipo: 'alerta',
      titulo: 'Linha d\'Água e Benchmark',
      conteudo:
        'A taxa de performance só pode ser cobrada sobre o que exceder o **benchmark** definido. ' +
        'A linha d\'água (HWM) deve ser aplicada individualmente por cotista.',
      relevancia: 0.85,
      camposRelacionados: ['taxaPerformance', 'benchmark', 'metodologiaHWM'],
    },
  ],

  prazos: [
    {
      id: 'prazos-cotizacao-1',
      tipo: 'informacao',
      titulo: 'Prazos de Cotização',
      conteudo:
        'O prazo de cotização define quando o valor da cota será calculado para a operação. ' +
        '**D+0** significa cotização no mesmo dia; **D+1** no dia útil seguinte.',
      relevancia: 0.9,
      camposRelacionados: ['prazoCotizacaoAplicacao', 'prazoCotizacaoResgate'],
    },
    {
      id: 'prazos-carencia-1',
      tipo: 'alerta',
      titulo: 'Carência e Lock-up',
      conteudo:
        'Fundos com **carência** impedem resgates durante o período definido. ' +
        'Já o **lock-up** permite resgates antecipados com penalidade. Informe claramente no regulamento.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Art. 37 - Carência',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.85,
      camposRelacionados: ['possuiCarencia', 'diasCarencia', 'possuiLockup'],
    },
  ],

  classes: [
    {
      id: 'classes-cvm175-1',
      tipo: 'referencia',
      titulo: 'Classes de Cotas CVM 175',
      conteudo:
        'A CVM 175 permite a criação de **múltiplas classes de cotas** com taxas e prazos diferenciados. ' +
        'Cada classe deve ter seu próprio regulamento anexo com as condições específicas.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Art. 15 - Classes de Cotas',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.95,
      camposRelacionados: ['classes', 'nomeClasse', 'taxaClasse'],
    },
  ],

  parametrosFidc: [
    {
      id: 'parametrosFidc-cessao-1',
      tipo: 'referencia',
      titulo: 'Critérios de Elegibilidade',
      conteudo:
        'Defina claramente os **critérios de elegibilidade** dos direitos creditórios. ' +
        'Inclua prazo máximo, rating mínimo e concentração por cedente.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Anexo Normativo II - FIDC',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.9,
      camposRelacionados: ['criteriosElegibilidade', 'tipoRecebivel'],
    },
  ],

  vinculos: [
    {
      id: 'vinculos-master-1',
      tipo: 'informacao',
      titulo: 'Estrutura Master-Feeder',
      conteudo:
        'Na estrutura **master-feeder**, o fundo feeder aplica seus recursos exclusivamente no fundo master. ' +
        'As taxas devem ser consolidadas para evitar dupla cobrança.',
      relevancia: 0.85,
      camposRelacionados: ['tipoVinculo', 'fundoMaster', 'percentualAlocacao'],
    },
  ],

  documentos: [
    {
      id: 'documentos-regulamento-1',
      tipo: 'alerta',
      titulo: 'Regulamento Atualizado',
      conteudo:
        'O regulamento deve estar **atualizado conforme CVM 175**. ' +
        'Verifique se todas as cláusulas obrigatórias estão presentes antes do upload.',
      fonte: {
        documento: 'Resolução CVM 175',
        secao: 'Art. 8º - Regulamento',
        dataAtualizacao: '2023-10-02',
      },
      relevancia: 0.95,
      camposRelacionados: ['regulamento', 'dataRegulamento'],
    },
  ],

  revisao: [
    {
      id: 'revisao-final-1',
      tipo: 'sugestao',
      titulo: 'Revisão Final',
      conteudo:
        'Antes de submeter, verifique se todos os campos obrigatórios estão preenchidos. ' +
        'Confira especialmente: **CNPJ, classificações, taxas e prazos**.',
      relevancia: 0.9,
      camposRelacionados: [],
    },
  ],
};

/**
 * Service that provides contextual tips for wizard steps.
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
 * // Get tips filtered by field
 * assistente.obterDicasPorCampo('taxas', 'taxaPerformance').subscribe(response => {
 *   console.log(response.dicas); // Tips related to taxaPerformance
 * });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class AssistenteService {
  /**
   * Get tips for a specific wizard step.
   * Returns tips sorted by relevancia (highest first).
   *
   * @param stepKey - The wizard step key (e.g., 'identificacao', 'taxas')
   * @returns Observable with simulated 800ms delay
   */
  obterDicasPorEtapa(stepKey: string): Observable<DicasResponse> {
    const dicas = this.getDicasForStep(stepKey);
    return this.createDelayedResponse(dicas);
  }

  /**
   * Get tips for a specific field within a step.
   * Filters tips by camposRelacionados.
   *
   * @param stepKey - The wizard step key
   * @param campo - The field name to filter by
   * @returns Observable with simulated 800ms delay
   */
  obterDicasPorCampo(stepKey: string, campo: string): Observable<DicasResponse> {
    const allDicas = this.getDicasForStep(stepKey);
    const filteredDicas = allDicas.filter((dica) =>
      dica.camposRelacionados.includes(campo)
    );
    return this.createDelayedResponse(filteredDicas);
  }

  /**
   * Get all tips for all steps.
   * Useful for debugging and testing.
   *
   * @returns Observable with all tips organized by step key
   */
  obterTodasDicas(): Observable<Record<string, Dica[]>> {
    return of(STATIC_TIPS).pipe(delay(SIMULATED_DELAY_MS));
  }

  /**
   * Get tips for a step, sorted by relevancia descending.
   */
  private getDicasForStep(stepKey: string): Dica[] {
    const dicas = STATIC_TIPS[stepKey] ?? [];
    return [...dicas].sort((a, b) => b.relevancia - a.relevancia);
  }

  /**
   * Create a delayed response with the tips.
   */
  private createDelayedResponse(dicas: Dica[]): Observable<DicasResponse> {
    return of(null).pipe(
      delay(SIMULATED_DELAY_MS),
      map(() => ({
        dicas,
        temMaisDicas: false, // Static data, no pagination
      }))
    );
  }
}
