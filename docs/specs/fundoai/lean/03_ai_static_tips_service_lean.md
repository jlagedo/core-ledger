# Slice 03: Static Tips Service (Lean)

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| **Localização** | `apps/core-ledger-ui/src/app/features/cadastros/fundos/wizard/services/` |
| **Arquivos** | `assistente.service.ts`, `assistente.types.ts` |
| **Injectable** | `providedIn: 'root'` |
| **Padrão Angular** | Standalone, `inject()` function |
| **Async Pattern** | RxJS Observable com delay simulado |
| **Delay Simulado** | 800ms |
| **Ordenação** | Dicas ordenadas por `relevancia` (decrescente) |

## 2. Modelo de Dados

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

## 3. Regras de Negócio

### 3.1 Dicas por Etapa (Conteúdo Estático)

| Etapa | ID Dica | Tipo | Título | Relevância | Tem Fonte? |
|-------|---------|------|--------|------------|------------|
| `identificacao` | `id-001` | `informacao` | "Nome do Fundo" | 0.9 | Sim (CVM 175, Art. 8º) |
| `identificacao` | `id-002` | `sugestao` | "CNPJ" | 0.85 | Não |
| `classificacao` | `cl-001` | `referencia` | "Classificação CVM" | 0.95 | Sim (CVM 175, Anexo I) |
| `classificacao` | `cl-002` | `informacao` | "Classificação ANBIMA" | 0.9 | Sim (Código ANBIMA) |
| `caracteristicas` | `ca-001` | `sugestao` | "Público Alvo" | 0.88 | Não |
| `parametros-cota` | `pc-001` | `referencia` | "Cota de Abertura vs Fechamento" | 0.92 | Sim (Manual ANBIMA) |
| `taxas` | `tx-001` | `referencia` | "Taxa de Administração" | 0.95 | Sim (Pesquisa ANBIMA) |
| `taxas` | `tx-002` | `sugestao` | "High Water Mark" | 0.88 | Sim (Código ANBIMA) |
| `taxas` | `tx-003` | `alerta` | "Taxa de Performance" | 0.82 | Não |
| `prazos` | `pz-001` | `informacao` | "Prazo de Cotização" | 0.9 | Não |
| `prazos` | `pz-002` | `sugestao` | "Carência" | 0.85 | Não |
| `classes` | `cs-001` | `informacao` | "Classes de Cotas" | 0.9 | Sim (CVM 175, Art. 12) |
| `revisao` | `rv-001` | `informacao` | "Revisão Final" | 0.95 | Não |

### 3.2 Exemplo de Conteúdo Markdown

- **Nome do Fundo**: "O nome deve seguir as regras da **CVM** e incluir a classificação ANBIMA quando aplicável."
- **Classificação ANBIMA**: "A classificação ANBIMA é **obrigatória** para fundos destinados ao varejo..."
- **Taxa de Administração**: "Para fundos **Multimercado** destinados a Investidores Qualificados, a taxa média de mercado está entre **1.5% e 2.0% a.a.**"

### 3.3 Métodos do Serviço

| Método | Parâmetro | Retorno | Comportamento |
|--------|-----------|---------|---------------|
| `obterDicasPorEtapa()` | `WizardStepId` | `Observable<DicasResponse>` | Retorna dicas da etapa, ordenadas por relevância, com delay de 800ms |
| `obterTodasDicas()` | — | `Observable<Record<WizardStepId, Dica[]>>` | Retorna todas as dicas (debug/testing) |

### 3.4 Tratamento de Etapa Desconhecida

| Condição | Retorno |
|----------|---------|
| Etapa existe no registro | Array de dicas ordenadas |
| Etapa não existe | Array vazio (`[]`) |
| `temMaisDicas` | Sempre `false` (sem paginação no MVP) |

## 4. Testes Requeridos

### 4.1 Estrutura de Dados
- Retornar dicas com estrutura completa (id, tipo, titulo, conteudo, relevancia)
- Incluir `fonte` quando aplicável (dicas regulatórias)
- Retornar múltiplas dicas para etapa 'taxas' com tipos variados

### 4.2 Comportamento do Serviço
- Ordenar dicas por relevância (decrescente)
- Retornar array vazio para etapa desconhecida
- Simular delay assíncrono (~800ms)

### 4.3 Método Debug
- `obterTodasDicas()` deve retornar todas as etapas (identificacao, taxas, revisao, etc.)

### 4.4 Framework de Teste
- Usar Vitest com `vi.useFakeTimers()` e `vi.advanceTimersByTime()`
- Testes de serviço são aceitáveis (sem output visual)

## 5. Referências

- **Padrão de Serviço**: Seguir padrões Angular 21 modernos (standalone, inject)
- **Testing Directive**: `docs/testing/angular-ui-testing-directive.md`
- **Slices Anteriores**:
  - Slice 01: Tips Panel Skeleton
  - Slice 02: Tips Panel States

## 6. Checklist de Validação

- [ ] `assistente.types.ts` criado com todas as interfaces/tipos
- [ ] `AssistenteService` é `@Injectable({ providedIn: 'root' })`
- [ ] Dicas estáticas definidas para todas as 8 etapas do wizard
- [ ] Dicas incluem variedade de `TipoDica` (referencia, sugestao, alerta, informacao)
- [ ] Dicas regulatórias incluem `FonteDica` com documento, seção e data
- [ ] Método `obterDicasPorEtapa()` retorna `Observable` com delay de 800ms
- [ ] Dicas são ordenadas por `relevancia` em ordem decrescente
- [ ] Método `obterTodasDicas()` implementado para debug
- [ ] Etapas desconhecidas retornam array vazio sem erro
- [ ] Testes unitários cobrem estrutura, ordenação e casos extremos
- [ ] Testes usam `vi.useFakeTimers()` para controlar async
- [ ] Conteúdo markdown testado (negrito com `**`)
