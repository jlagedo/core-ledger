# Slice 12: Contextual Tips (Lean)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Detalhes |
|-----------|-----------|----------|
| **Tecnologia** | Angular 21 | Standalone components, signals, inject() |
| **Padrões** | NgRx Store | State management para wizard |
| **Padrões** | RxJS | Observables, debounceTime, distinctUntilChanged |
| **Performance** | Debounce | 500ms para evitar chamadas excessivas |
| **Resilience** | Fallback | Se API falha, volta para dicas estáticas |
| **State** | OnPush | Change detection strategy |

## 2. Modelo de Dados

### Interfaces

```typescript
export interface WizardContexto {
  etapa: number;              // 1-based para API
  etapaId: WizardStepId;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  valoresFormulario: Record<string, unknown>;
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

export interface DicasRequest {
  etapa: number;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  contextoFormulario: Record<string, unknown>;
}

export interface DicasResponse {
  dicas: DicaDto[];
  temMaisDicas: boolean;
  fonte?: string;  // 'claude' | 'static'
}
```

## 3. Regras de Negócio

### Mapeamento Step Index → Etapa ID

| Step Index (0-based) | Etapa (1-based) | `etapaId` |
|----------------------|-----------------|-----------|
| 0 | 1 | `identificacao` |
| 1 | 2 | `classificacao` |
| 2 | 3 | `caracteristicas` |
| 3 | 4 | `parametros-cota` |
| 4 | 5 | `taxas` |
| 5 | 6 | `prazos` |
| 6 | 7 | `classes` |
| 7 | 8 | `revisao` |

### Campos Relevantes por Etapa

| `etapaId` | Campos Incluídos em `valoresFormulario` |
|-----------|----------------------------------------|
| `identificacao` | `nome`, `nomeFantasia`, `cnpj` |
| `classificacao` | `tipoFundo`, `classificacaoCvm`, `classificacaoAnbima` |
| `caracteristicas` | `publicoAlvo`, `prazoIndeterminado`, `fundoExclusivo` |
| `parametros-cota` | `tipoCota`, `casasDecimais`, `valorCotaInicial` |
| `taxas` | `taxaAdministracao`, `taxaPerformance`, `benchmark`, `highWaterMark` |
| `prazos` | `prazoCotizacao`, `prazoResgate`, `carencia` |
| `classes` | `classes` |
| `revisao` | (vazio) |

### Lógica de Contexto

| Condição | Ação |
|----------|------|
| Mudança em `formValues$` | Debounce 500ms antes de emitir |
| Valores null | Filtrar (não incluir em `valoresFormulario`) |
| Campos não relacionados à etapa atual | Filtrar |
| Mudança na etapa atual | Reconstruir contexto com novos campos |
| JSON do contexto é igual ao anterior | Não emitir (distinctUntilChanged) |

### Comportamento de API

| Cenário | Ação |
|---------|------|
| `obterDicasContextuais()` sucesso | Retornar dicas com `fonte: "claude"` |
| API retorna erro | Retry 2x com delay 1s |
| Após retry falha | Chamar `obterDicasPorEtapa()` (fallback) |
| `obterDicasPorEtapa()` sucesso | Retornar dicas com `fonte: "static"` |

### Estados do Assistente

| Estado | Quando | UI |
|--------|--------|-----|
| `idle` | Inicial, sem dados | (vazio) |
| `loading` | Durante chamada API | Loading spinner |
| `success` | Dicas retornadas (length > 0) | Mostrar dicas |
| `empty` | Dicas retornadas mas vazio | Mensagem "Nenhuma dica disponível" |
| `error` | Falha após retry e fallback | Mensagem de erro |

## 4. Estrutura Visual

### Indicador de Fonte (Opcional)

```
┌────────────────────────────────────────┐
│ ┌────────────────────────────────────┐ │
│ │ Dica Title             [★ AI]     │ │  ← Badge se fonte === 'claude'
│ │                                    │ │
│ │ Conteúdo da dica...                │ │
│ │                                    │ │
│ │ Fonte: Doc XYZ                     │ │  ← Fonte do documento (se existe)
│ └────────────────────────────────────┘ │
└────────────────────────────────────────┘
```

## 5. Estilo Visual

| Elemento | Descrição |
|----------|-----------|
| Badge AI | `bg-primary-subtle text-primary`, ícone `bi-stars` |
| Fonte documento | `text-muted`, tamanho `small` |

## 6. Testes Requeridos

### Casos de Teste - WizardContextService

| Categoria | Caso de Teste |
|-----------|---------------|
| **Debounce** | Múltiplas mudanças rápidas (100ms) resultam em 1 emissão após 500ms |
| **Debounce** | Última mudança é a emitida |
| **Filtragem** | Apenas campos relevantes para etapa atual são incluídos |
| **Filtragem** | Campos de outras etapas são excluídos |
| **Filtragem** | Valores null não são incluídos |
| **Mapeamento** | Step index 0-based é convertido para etapa 1-based |
| **Mapeamento** | Step index é mapeado para `etapaId` correto |
| **Store** | Mudança no step atualiza `currentStep` signal |
| **Store** | Mudança no step atualiza `currentStepId` computed |

### Casos de Teste - AssistenteService

| Categoria | Caso de Teste |
|-----------|---------------|
| **Request** | `obterDicasContextuais()` envia todos campos do contexto |
| **Request** | Request inclui `etapa`, `tipoFundo`, `classificacaoCvm`, `publicoAlvo`, `contextoFormulario` |
| **Retry** | API falha → retry 2x com delay 1s |
| **Fallback** | Após retry falha → chama `obterDicasPorEtapa()` |
| **Fallback** | Fallback retorna dicas estáticas |
| **Response** | Response com dicas não vazias → estado `success` |
| **Response** | Response com dicas vazias → estado `empty` |

### Casos de Teste - Wizard Container

| Categoria | Caso de Teste |
|-----------|---------------|
| **Inicialização** | Subscribe em `contexto$` no `ngOnInit` |
| **Reatividade** | Mudança em `contexto$` → chama `loadContextualDicas()` |
| **Estado** | Durante API call → `assistenteState` = `loading` |
| **Estado** | Sucesso com dicas → `assistenteState` = `success` |
| **Estado** | Sucesso sem dicas → `assistenteState` = `empty` |
| **Estado** | Erro → `assistenteState` = `error` |
| **Cleanup** | `ngOnDestroy()` → completa `destroy$` subject |

### Casos de Teste - Manuais

| Ação | Resultado Esperado |
|------|--------------------|
| Preencher Step 1 e navegar para Step 5 | 1 chamada API após 500ms |
| Request body | Inclui `tipoFundo` se preenchido no Step 2 |
| Response | `fonte: "claude"` ou `"static"` |
| Mudar valor de campo | Nova API call após 500ms |
| Desconectar rede | Fallback para dicas estáticas, sem erro visível |

## 7. Referências

| Arquivo | Propósito |
|---------|-----------|
| `docs/specs/fundoai/09_api_client_integration.md` | API Client patterns |
| `docs/specs/fundoai/11_pure_model_service.md` | AssistenteService base |
| `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/store/wizard.selectors.ts` | Store selectors |

## 8. Checklist de Validação

- [ ] `WizardContextService` implementado como `@Injectable({ providedIn: 'root' })`
- [ ] `contexto$` Observable debounced a 500ms
- [ ] `contexto$` usa `distinctUntilChanged` para evitar duplicatas
- [ ] `valoresFormulario` contém apenas campos relevantes para etapa atual
- [ ] `valoresFormulario` filtra valores null/undefined
- [ ] `etapa` é 1-based (API contract)
- [ ] `etapaId` é corretamente mapeado (0-based → string)
- [ ] `AssistenteService.obterDicasContextuais()` aceita `WizardContexto`
- [ ] `AssistenteService` faz retry 2x com delay 1s
- [ ] Fallback para `obterDicasPorEtapa()` em caso de erro
- [ ] `WizardContainerComponent` subscribe em `contexto$` no `ngOnInit`
- [ ] `assistenteState` signal reflete loading/success/empty/error
- [ ] `destroy$` subject é completado no `ngOnDestroy`
- [ ] Badge AI é mostrado se `fonte === 'claude'` (opcional)
- [ ] Fonte do documento é mostrada se `dica.fonte` existe (opcional)
- [ ] Testes unitários cobrem debounce, filtragem, mapeamento
- [ ] Testes unitários cobrem retry e fallback
- [ ] Teste manual confirma 1 chamada API após 500ms
- [ ] Teste manual confirma fallback funciona com rede desconectada
