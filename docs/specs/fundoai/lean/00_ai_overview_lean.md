# Assistente de Melhores Práticas - Lean Specification

## 1. Requisitos Obrigatórios

| Requisito | Valor/Descrição |
|-----------|-----------------|
| **Idioma** | Português brasileiro (UI, mensagens, comentários) |
| **Estratégia** | Pure Model First → RAG Later |
| **Framework Frontend** | Angular 21 standalone components |
| **Framework Backend** | .NET 10 Web API |
| **LLM Provider** | Claude API (Anthropic) |
| **Feature Flags** | Configuration-based para Pure Model vs RAG |
| **Fallback** | Static tips quando LLM indisponível |
| **Validação** | Cada slice independente e testável |

## 2. Modelo de Dados

```typescript
// Tip Response
interface AssistenteTip {
  id: string;
  titulo: string;
  descricao: string;
  categoria: 'regulatorio' | 'validacao' | 'otimizacao' | 'documentacao';
  prioridade: 'alta' | 'media' | 'baixa';
  fontesDocumento?: string[];  // Opcional: usado no RAG
}

// Context Request
interface AssistenteContext {
  etapaAtual: string;          // e.g., "dados-gerais", "classificacao"
  camposPreenchidos: Record<string, unknown>;
  campoAtivo?: string;
}

// Feature Configuration
interface AssistenteConfig {
  enabled: boolean;
  usePureModel: boolean;
  useRAG: boolean;
  useRedisCache: boolean;
  sendFormContext: boolean;
}
```

## 3. Regras de Negócio

### 3.1 Slices de Implementação

| Fase | Slices | Status | Demo-Ready |
|------|--------|--------|------------|
| Phase 1: Frontend UI | 01-06 | Implementar | Não |
| Phase 2: Backend Foundation | 07-09 | Implementar | Não |
| Phase 3: Pure Model Integration | 10-12 | Implementar | **Sim** |
| Phase 4: Knowledge Base | 13-15 | Diferido | Não |
| Phase 5: RAG Pipeline | 16-19 | Diferido | Não |
| Phase 6: Advanced Features | 20-21 | Diferido | Não |

### 3.2 Dependências entre Slices

| Slice | Nome | Depende de |
|-------|------|------------|
| 01 | Tips Panel Skeleton | Nenhuma |
| 02 | Tips Panel States | 01 |
| 03 | Static Tips Service | 01, 02 |
| 04 | Wizard Integration | 01, 02, 03 |
| 05 | Tip Card Component | 01, 02 |
| 06 | Feedback UI | 05 |
| 07 | Backend Models | Nenhuma |
| 08 | Backend Controller | 07 |
| 09 | API Client Integration | 03, 08 |
| 10 | LLM Service | Nenhuma |
| 11 | Pure Model Service | 08, 10 |
| 12 | Contextual Tips | 09, 11 |

### 3.3 Categoria de Tips

| Categoria | Uso | Exemplo |
|-----------|-----|---------|
| `regulatorio` | Requisitos CVM, ANBIMA | "Fundos FIA devem ter CNPJ na CVM" |
| `validacao` | Erros de preenchimento | "Campo 'Taxa Admin' deve ser ≥ 0" |
| `otimizacao` | Sugestões de melhoria | "Considere usar CNPJ do administrador" |
| `documentacao` | Links para regulamentação | "Ver CVM 175 Art. 12 sobre classificação" |

### 3.4 Prioridade de Tips

| Prioridade | Comportamento Visual | Uso |
|------------|----------------------|-----|
| `alta` | Badge vermelho, topo da lista | Bloqueadores ou erros críticos |
| `media` | Badge amarelo, ordem padrão | Validações e boas práticas |
| `baixa` | Badge azul, fim da lista | Otimizações e documentação |

### 3.5 Fallback Strategy

| Condição | Comportamento |
|----------|---------------|
| Claude API offline | Usar StaticAssistenteService |
| Resposta Claude > 5s | Timeout + fallback estático |
| Erro de parsing JSON | Log + fallback estático |
| Feature flag `enabled=false` | Ocultar painel |

## 4. Estrutura Arquitetural

### Pure Model Flow (Phase 3)

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│  ┌──────────────────┐          ┌─────────────────────┐     │
│  │  Wizard Step     │─────────▶│  Tips Panel         │     │
│  │  (form context)  │          │  (display tips)     │     │
│  └──────────────────┘          └──────────┬──────────┘     │
│                                            │                 │
└────────────────────────────────────────────┼─────────────────┘
                                             │ HTTP
┌────────────────────────────────────────────┼─────────────────┐
│                        BACKEND              ▼                 │
│                    ┌──────────────────────────────┐          │
│                    │  AssistenteController        │          │
│                    │  GET /api/assistente/tips    │          │
│                    └───────────┬──────────────────┘          │
│                                │                              │
│                    ┌───────────▼───────────────┐             │
│                    │  PureModelAssistenteService│             │
│                    │  - Build prompt            │             │
│                    │  - Call Claude API         │             │
│                    │  - Parse structured output │             │
│                    └───────────┬────────────────┘             │
│                                │                              │
│                    ┌───────────▼───────────────┐             │
│                    │  StaticAssistenteService  │             │
│                    │  (fallback on failure)    │             │
│                    └───────────────────────────┘             │
└──────────────────────────────────────────────────────────────┘
                                │
                                ▼
                    ┌───────────────────────┐
                    │   Claude API          │
                    │   (Anthropic)         │
                    └───────────────────────┘
```

### RAG Flow (Phase 5 - Deferred)

```
┌──────────────────────────────────────────────────────────┐
│                     RAG Pipeline                         │
│  ┌──────────────┐   ┌─────────────┐   ┌──────────────┐ │
│  │  Documents   │──▶│  Embeddings │──▶│  pgvector    │ │
│  │  (CVM, ANBIMA)│   │  Service    │   │  Storage     │ │
│  └──────────────┘   └─────────────┘   └──────┬───────┘ │
│                                                │          │
│                                                ▼          │
│                                  ┌──────────────────────┐│
│                                  │  Vector Search       ││
│                                  │  (similarity)        ││
│                                  └──────────┬───────────┘│
└─────────────────────────────────────────────┼────────────┘
                                              │
                                              ▼
                                  ┌──────────────────────┐
                                  │  RagAssistenteService│
                                  │  (augmented prompt)  │
                                  └──────────┬───────────┘
                                              │
                                              ▼
                                  ┌──────────────────────┐
                                  │   Claude API         │
                                  └──────────────────────┘
```

## 5. Estilo Visual

Não aplicável nesta especificação (overview arquitetural).

## 6. Testes Requeridos

### 6.1 Testes de Integração

- **Phase 1 (Frontend)**: Panel renderiza com tips estáticas
- **Phase 2 (Backend)**: API retorna tips estáticas com status 200
- **Phase 3 (Pure Model)**: API retorna tips do Claude com context válido
- **Fallback**: API retorna tips estáticas quando Claude falha
- **Feature Flag**: Panel oculto quando `enabled=false`

### 6.2 Testes Unitários

- **StaticAssistenteService**: Retorna array de tips hardcoded
- **PureModelAssistenteService**: Monta prompt com form context
- **LLM Service**: Parse estruturado de resposta JSON do Claude
- **Tips Panel**: Renderiza estados loading/empty/error

### 6.3 Testes E2E

- Usuário navega wizard e vê tips contextuais
- Tips mudam ao trocar de etapa
- Feedback buttons aparecem em cada tip card
- Panel gracefully degrada se backend offline

## 7. Referências

### Especificações Detalhadas

| Slice | Arquivo |
|-------|---------|
| 01-06 | `docs/specs/fundoai/01-06_ai_frontend_*.md` |
| 07-09 | `docs/specs/fundoai/07-09_ai_backend_*.md` |
| 10-12 | `docs/specs/fundoai/10-12_ai_pure_model_*.md` |

### Padrões do Projeto

- **Angular Components**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/`
- **.NET Services**: `libs/core-ledger-dotnet/CoreLedger.Application/`
- **API Client**: `libs/api-client/`
- **Feature Flags**: `apps/core-ledger-api/appsettings.json`

## 8. Checklist de Validação

### Phase 1: Frontend UI (Slices 01-06)

- [ ] Tips panel renderiza na sidebar do wizard
- [ ] Estados loading/empty/error implementados
- [ ] Static tips service retorna tips hardcoded
- [ ] Panel integrado com navegação do wizard
- [ ] Tip cards renderizam título, descrição, categoria
- [ ] Feedback buttons visíveis (frontend-only)

### Phase 2: Backend Foundation (Slices 07-09)

- [ ] DTOs definidos no .NET (`AssistenteTip`, `AssistenteContext`)
- [ ] Controller expõe `GET /api/assistente/tips`
- [ ] Backend retorna tips estáticas (sem LLM)
- [ ] API client gerado via NSwag
- [ ] Angular consome tips do backend via HTTP

### Phase 3: Pure Model Integration (Slices 10-12) - DEMO MILESTONE

- [ ] LLM Service integra Claude API com structured output
- [ ] PureModelAssistenteService implementado
- [ ] Service monta prompt com form context (etapa + campos)
- [ ] Backend retorna tips contextuais do Claude
- [ ] Fallback para StaticAssistenteService em caso de erro
- [ ] Feature flag controla Pure Model vs Static
- [ ] Sistema demo-ready para stakeholders

### Phase 4-6: Deferred Features

- [ ] Database schema para documentos (Phase 4)
- [ ] Upload API para conhecimento (Phase 4)
- [ ] Embedding service (Phase 5)
- [ ] pgvector configurado (Phase 5)
- [ ] RAG orchestration (Phase 5)
- [ ] Redis caching (Phase 6)
- [ ] Feedback persistence (Phase 6)

### Validação Geral

- [ ] Todos os textos em português brasileiro
- [ ] Feature flags configurados em `appsettings.json`
- [ ] Fallback testado com Claude API offline
- [ ] Documentação atualizada em `docs/specs/fundoai/`
- [ ] Testes unitários passando para cada slice
- [ ] E2E teste cobrindo fluxo completo do wizard
