# Slice 04: Wizard Integration (Lean)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor/Descrição |
|-----------|-----------|-----------------|
| **Framework** | Angular version | 21 |
| **Padrão** | Change Detection | OnPush |
| **Padrão** | Component | Standalone |
| **Padrão** | Injeção de Dependência | `inject()` function |
| **Padrão** | Reatividade | Signals (`signal()`, `computed()`, `effect()`) |
| **Padrão** | Control Flow | Native (`@if`, `@for`) |
| **Padrão** | Inputs/Outputs | `input()` e `output()` functions |
| **Arquivo** | Container Component | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.component.ts` |
| **Arquivo** | Panel Component | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/assistente-dicas-panel/` |
| **Arquivo** | Card Component | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/dica-card/` |
| **Arquivo** | Service | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/services/assistente.service.ts` |
| **Skill** | Frontend Design | Use `/frontend-design` para implementação |
| **Testing** | Directive | Seguir `docs/testing/angular-ui-testing-directive.md` |

## 2. Modelo de Dados

```typescript
// Panel State Type
type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

// Step ID Type
type WizardStepId = 'identificacao' | 'classificacao' | 'caracteristicas' |
                     'parametros-cota' | 'taxas' | 'prazos' | 'classes' | 'revisao';

// Dica Interface
interface Dica {
  id: string;
  tipo: 'info' | 'alerta' | 'sugestao';
  titulo: string;
  conteudo: string;
  relevancia: number;
  camposRelacionados: string[];
}

// Error State Interface
interface AssistenteError {
  message: string;
  canRetry: boolean;
}

// Service Response Interface
interface DicasResponse {
  dicas: Dica[];
  temMaisDicas: boolean;
}
```

## 3. Regras de Negócio

### Mapeamento: Step Index → Step ID

| Step Index | Step ID | Step Label |
|------------|---------|------------|
| 0 | `identificacao` | Identificação |
| 1 | `classificacao` | Classificação |
| 2 | `caracteristicas` | Características |
| 3 | `parametros-cota` | Parâmetros da Cota |
| 4 | `taxas` | Taxas |
| 5 | `prazos` | Prazos |
| 6 | `classes` | Classes |
| 7 | `revisao` | Revisão |

### Mapeamento: Service Response → Panel State

| Condição | Estado Final |
|----------|--------------|
| Carregando tips | `loading` |
| Resposta com `dicas.length > 0` | `success` |
| Resposta com `dicas.length === 0` | `empty` |
| Erro na requisição | `error` |

### Fluxo: Step Change → Tips Update

| Evento | Ação | Resultado |
|--------|------|-----------|
| Step index muda | `computed()` calcula novo `stepId` | `stepId` atualizado |
| `stepId` muda | `effect()` dispara | Chama `loadDicasForStep()` |
| `loadDicasForStep()` executa | Define state como `loading` | Loading skeleton visível |
| Service responde sucesso | Atualiza `dicas` signal | Tips cards renderizados |
| Service responde erro | Define state como `error` | Error message com retry button |
| Retry button clicado | Reexecuta `loadDicasForStep()` | Recarrega tips para step atual |

## 4. Estrutura Visual

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Wizard Header (Etapa X de N)                                              │
├────────────────────────────────────┬───────────────────────────────────────┤
│                                    │                                       │
│   Wizard Content Area              │   Tips Panel (Assistente)             │
│   (Existing step forms)            │                                       │
│                                    │   State: loading → skeleton           │
│                                    │   State: success → @for dica cards    │
│                                    │   State: empty → empty message        │
│                                    │   State: error → error + retry btn    │
│                                    │                                       │
├────────────────────────────────────┴───────────────────────────────────────┤
│  Wizard Footer (Navigation buttons)                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

### Layout Responsivo

| Breakpoint | Comportamento |
|------------|---------------|
| `> 992px` | Sidebar visível ao lado do conteúdo |
| `≤ 992px` | Sidebar em posição relativa (comportamento definido por panel component) |

## 5. Estilo Visual

### Container Layout

| Elemento | Estilo |
|----------|--------|
| `.wizard-layout` | `display: flex; flex-direction: column; height: 100%` |
| `.wizard-body` | `display: flex; flex: 1; overflow: hidden` |
| `.wizard-content` | `flex: 1; overflow-y: auto; padding: 1.5rem` |

### Responsividade

| Media Query | Alteração |
|-------------|-----------|
| `max-width: 992px` | `.wizard-body { position: relative; }` |

## 6. Testes Requeridos

### Unit Tests - Loading State
- Displays loading skeleton in tips panel when step changes

### Unit Tests - Success State
- Displays tip cards when tips loaded successfully
- Updates tips panel content when wizard navigates to different step

### Unit Tests - Empty State
- Displays empty state message when no tips available for step

### Unit Tests - Error State
- Displays error message with retry button when fetch fails
- Reloads tips when retry button clicked after error

### Unit Tests - Service Integration
- Calls service with correct step ID when navigating
- Uses correct step ID mapping (index 4 → 'taxas')

### Manual Tests - Navigation Flow
- Open wizard at step 1 (Identificação)
- Verify loading skeleton appears briefly
- Verify tips appear in sidebar
- Navigate to step 5 (Taxas)
- Verify loading state, then new tips appear

### Manual Tests - Error Handling
- Simulate error (e.g., network offline)
- Verify error state with retry button
- Click retry, verify tips load

## 7. Referências

| Tipo | Caminho |
|------|---------|
| Testing Directive | `docs/testing/angular-ui-testing-directive.md` |
| Skill | `/frontend-design` |
| Panel Component | Slice 01 (skeleton) + Slice 02 (states) |
| Service | Slice 03 (static service) |
| Card Component | Slice 05 (dica card) |

## 8. Checklist de Validação

- [ ] Tips panel integrado no layout do wizard como sidebar
- [ ] Tips carregam automaticamente ao mudar de step
- [ ] Loading state visível enquanto busca tips
- [ ] Success state exibe tip cards quando carregados
- [ ] Empty state exibe mensagem quando sem tips para step
- [ ] Error state exibe mensagem com retry button em falha
- [ ] Retry button recarrega tips para step atual
- [ ] Layout responsivo (sidebar behavior em mobile)
- [ ] Usa Angular signals (`signal()`, `computed()`, `effect()`)
- [ ] Usa função `inject()` para injeção de dependência
- [ ] Usa native control flow (`@if`, `@for`)
- [ ] Change detection é OnPush
- [ ] Component é standalone
- [ ] Service chamado com step ID correto ao navegar
- [ ] Mapeamento step index → step ID funciona corretamente
- [ ] Testes unitários cobrem todos os states (loading, success, empty, error)
- [ ] Testes unitários cobrem navegação entre steps
- [ ] Testes unitários cobrem retry após erro
- [ ] Testes manuais confirmam UX completo
