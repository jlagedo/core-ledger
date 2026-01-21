# Slice 02: Tips Panel States (Lean)

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| Localização | `apps/core-ledger-ui/src/app/features/cadastro/fundos/dev/assistente-dicas-panel/` |
| Framework | Angular 21 standalone component |
| Change Detection | OnPush |
| Control Flow | Native (`@if`, `@switch`) |
| CSS Framework | Bootstrap 5 + SCSS modular |
| Skill Recomendada | `/frontend-design` |

## 2. Modelo de Dados

```typescript
// assistente.types.ts
export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

export interface AssistentePanelError {
  message: string;
  canRetry: boolean;
}
```

### Component Interface

| Input/Output | Nome | Tipo | Descrição |
|--------------|------|------|-----------|
| input | `state` | `AssistentePanelState` | Estado atual do painel |
| input | `error` | `AssistentePanelError \| null` | Detalhes do erro (quando aplicável) |
| output | `retryRequested` | `void` | Emitido quando usuário clica em "Tentar novamente" |

## 3. Regras de Negócio

### Mapeamento Estado → Exibição

| Estado | Componente Visual | Ícone | Texto Principal | Ação Disponível |
|--------|-------------------|-------|-----------------|-----------------|
| `loading` | Skeleton animado | - | "Buscando dicas..." | Nenhuma |
| `success` | Conteúdo projetado (`<ng-content>`) | - | - | Nenhuma |
| `empty` | Mensagem centralizada | `bi-inbox` | "Nenhuma dica adicional para este contexto." | Nenhuma |
| `error` | Mensagem de erro | `bi-exclamation-triangle` | `error.message` ou "Erro ao carregar dicas." | Botão "Tentar novamente" (condicional) |

### Condições para Botão de Retry

| Condição | Botão Visível? |
|----------|----------------|
| `state === 'error' && error.canRetry !== false` | Sim |
| `state === 'error' && error.canRetry === false` | Não |
| Qualquer outro estado | Não |

### Skeleton Loading

| Elemento | Quantidade | Características |
|----------|------------|-----------------|
| Skeleton Card | 2 | Container com borda arredondada e padding |
| Linha de Título | 1 por card | Largura 60%, altura maior |
| Linhas de Conteúdo | 2-3 por card | Largura variável (100%, 100%, 40%) |
| Animação | Shimmer | Gradiente horizontal 200% movendo-se da direita para esquerda (1.5s loop) |

## 4. Estrutura Visual

```
┌─────────────────────────────────────────┐
│ [Header - Slice 01]                     │
├─────────────────────────────────────────┤
│ @switch(state)                          │
│                                         │
│  LOADING:                               │
│  ┌─────────────────────────────────┐   │
│  │ ▓▓▓▓▓▓░░░░ (título)             │   │
│  │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░              │   │
│  │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░              │   │
│  │ ▓▓▓▓▓░░░░ (short)               │   │
│  └─────────────────────────────────┘   │
│  ┌─────────────────────────────────┐   │
│  │ ▓▓▓▓▓▓░░░░                       │   │
│  │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░              │   │
│  │ ▓▓▓▓▓░░░░                       │   │
│  └─────────────────────────────────┘   │
│         Buscando dicas...               │
│                                         │
│  EMPTY:                                 │
│         📥 (inbox icon)                 │
│    Nenhuma dica adicional               │
│    para este contexto.                  │
│                                         │
│  ERROR:                                 │
│         ⚠️ (warning icon)               │
│    [mensagem de erro]                   │
│    [Tentar novamente] (se canRetry)     │
│                                         │
│  SUCCESS:                               │
│    <ng-content></ng-content>            │
└─────────────────────────────────────────┘
```

## 5. Estilo Visual

### Layout States

| Estado | Alinhamento | Padding | Display |
|--------|-------------|---------|---------|
| Loading | Flex column, centro | 1rem | flex |
| Empty | Flex column, centro | 2rem 1rem | flex |
| Error | Flex column, centro | 2rem 1rem | flex |
| Success | - | herdado | block |

### Cores e Tipografia

| Elemento | Cor | Tamanho | Opacidade |
|----------|-----|---------|-----------|
| Loading text | `--bs-secondary` | 0.875rem | - |
| Empty icon | `--bs-secondary` | 2.5rem | 50% |
| Error icon | `--bs-warning` | 2.5rem | 50% |
| Skeleton background | `--bs-gray-200` → `--bs-gray-100` → `--bs-gray-200` | - | - |
| Retry button | `btn-outline-primary btn-sm` | - | - |

### Animação Skeleton

| Propriedade | Valor |
|-------------|-------|
| Duração | 1.5s |
| Easing | linear |
| Loop | infinite |
| Direção | 200% → -200% (background-position) |
| Gradiente | 90deg, gray-200 25%, gray-100 50%, gray-200 75% |

## 6. Testes Requeridos

### Renderização de Estados

- [ ] Loading: exibe skeleton com 2+ cards
- [ ] Loading: exibe texto "Buscando dicas..."
- [ ] Loading: skeleton possui animação CSS aplicada
- [ ] Empty: exibe ícone `bi-inbox`
- [ ] Empty: exibe mensagem de contexto vazio
- [ ] Error: exibe ícone `bi-exclamation-triangle`
- [ ] Error: exibe mensagem padrão quando `error` é null
- [ ] Error: exibe `error.message` customizada quando fornecida
- [ ] Success: renderiza `<ng-content>`

### Botão de Retry

- [ ] Error com `canRetry: true`: exibe botão "Tentar novamente"
- [ ] Error com `canRetry: false`: não exibe botão
- [ ] Clique no botão: emite evento `retryRequested`
- [ ] Botão possui ícone `bi-arrow-clockwise`
- [ ] Botão possui classes Bootstrap corretas

### Interação com Painel

- [ ] Painel colapsado: não exibe conteúdo de estados
- [ ] Painel expandido: exibe estado correspondente
- [ ] Transição entre estados funciona sem erros

## 7. Referências

| Tipo | Caminho |
|------|---------|
| Componente Base | `apps/core-ledger-ui/src/app/features/cadastro/fundos/dev/assistente-dicas-panel/` |
| Diretiva de Testes | `docs/testing/angular-ui-testing-directive.md` |
| Dependência | Slice 01: Tips Panel Skeleton |
| Skill de Implementação | `/frontend-design` |

## 8. Checklist de Validação

### Componente
- [ ] Tipo `AssistentePanelState` criado com 4 estados válidos
- [ ] Interface `AssistentePanelError` com `message` e `canRetry`
- [ ] Input `state` adicionado ao componente
- [ ] Input `error` adicionado ao componente
- [ ] Output `retryRequested` emite evento corretamente

### Template
- [ ] Usa `@switch(state())` para controle de fluxo
- [ ] Estado `loading`: skeleton com 2 cards e texto de loading
- [ ] Estado `empty`: ícone e mensagem de contexto vazio
- [ ] Estado `error`: ícone, mensagem e botão condicional
- [ ] Estado `success`: renderiza `<ng-content>`
- [ ] Botão retry possui evento `(click)="onRetry()"`
- [ ] Botão retry usa `@if (error()?.canRetry !== false)`

### Estilos
- [ ] Skeleton cards com background branco e sombra
- [ ] Linhas skeleton com gradiente animado (200% background-size)
- [ ] Keyframe `skeleton-loading` implementado (200% → -200%)
- [ ] Estados empty/error centralizados com padding 2rem
- [ ] Ícones com tamanho 2.5rem e opacidade 50%
- [ ] Ícone de erro usa `--bs-warning`
- [ ] Texto de loading usa `--bs-secondary` e 0.875rem

### Testes
- [ ] Todos os 4 estados renderizam corretamente
- [ ] Mensagem de erro customizada funciona
- [ ] Botão retry emite evento
- [ ] Botão retry oculta quando `canRetry: false`
- [ ] Conteúdo oculto quando painel colapsado
- [ ] Skeleton possui múltiplos cards e linhas
