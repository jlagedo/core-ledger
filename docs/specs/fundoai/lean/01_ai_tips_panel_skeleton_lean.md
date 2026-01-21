# Slice 01: Tips Panel Skeleton (Lean Spec)

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| **Localização** | `apps/core-ledger-ui/src/app/features/cadastros/fundos/wizard/components/assistente-dicas-panel/` |
| **Tipo de Componente** | Standalone component |
| **Change Detection** | OnPush |
| **Padrões de Código** | Angular 21: `signal()`, `input()`, `@if`, `inject()` |
| **Framework de Teste** | Vitest |
| **Estilo** | SCSS, Bootstrap 5 CSS variables |
| **Skill Recomendada** | `/frontend-design` |

## 2. Modelo de Dados

### Interface do Componente

```typescript
interface AssistenteDicasPanelComponent {
  // State
  expanded: WritableSignal<boolean>;

  // Inputs
  titulo: InputSignal<string>;

  // Methods
  togglePanel(): void;
}
```

### Valores Padrão

| Propriedade | Valor Padrão |
|-------------|--------------|
| `expanded` | `true` |
| `titulo` | `'Assistente de Melhores Práticas'` |

## 3. Regras de Negócio

### Estados do Painel

| Estado | Largura Desktop | Comportamento Mobile | Botão Flutuante |
|--------|----------------|---------------------|-----------------|
| Expandido | 320px | Full-screen overlay (max 320px) | Não |
| Colapsado | 48px | Hidden | Sim |

### Comportamento do Toggle

| Ação | Estado Atual | Novo Estado | Efeito Visual |
|------|-------------|-------------|---------------|
| Click toggle header | Expandido | Colapsado | Oculta conteúdo + título |
| Click toggle header | Colapsado | Expandido | Mostra conteúdo + título |
| Click FAB (mobile) | Colapsado | Expandido | Mostra painel overlay |

### Ícones Bootstrap

| Elemento | Estado | Ícone |
|----------|--------|-------|
| Título | Sempre | `bi-lightbulb` |
| Toggle | Expandido | `bi-chevron-left` |
| Toggle | Colapsado | `bi-chevron-right` |
| FAB | Sempre | `bi-lightbulb` |

## 4. Estrutura Visual

```
Desktop (expandido):
┌─────────────────┐
│ 💡 Título    ◀ │ ← Header (white bg)
├─────────────────┤
│                 │
│  <ng-content>   │ ← Content area (light bg, scrollable)
│                 │
└─────────────────┘
      320px

Desktop (colapsado):
┌──┐
│💡▶│ ← Header somente
└──┘
48px

Mobile (expandido):
┌────────────────────┐
│ 💡 Título       ◀ │ ← Overlay fixo full-screen
├────────────────────┤
│                    │
│   <ng-content>     │
│                    │
└────────────────────┘
     max 320px

Mobile (colapsado):
                    ┌───┐
                    │ 💡│ ← FAB (bottom-right)
                    └───┘
```

## 5. Estilo Visual

### Cores e Espaçamento

| Elemento | Background | Border | Padding |
|----------|-----------|--------|---------|
| Panel | `var(--bs-light)` | Left: `var(--bs-border-color)` | - |
| Header | `var(--bs-white)` | Bottom: `var(--bs-border-color)` | 1rem |
| Content | Herda panel | - | 1rem |
| FAB | `var(--bs-primary)` | Nenhum | - |

### Animações

| Propriedade | Duração | Easing |
|-------------|---------|--------|
| `width` (collapse/expand) | 0.3s | ease |

### Responsive Breakpoint

| Tamanho | Comportamento |
|---------|---------------|
| Desktop (> 768px) | Sidebar colapsável |
| Mobile (≤ 768px) | Overlay + FAB quando colapsado |

### FAB Mobile

| Propriedade | Valor |
|-------------|-------|
| Tamanho | 56px × 56px |
| Border Radius | 50% (círculo) |
| Posição | Fixed bottom-right (1rem margin) |
| Shadow | `0 4px 12px rgba(0, 0, 0, 0.15)` |
| Z-index | 1000 |

## 6. Testes Requeridos

### Casos de Teste — Estado Inicial

- Panel exibido expandido por padrão
- Classe `collapsed` não aplicada
- Conteúdo `<ng-content>` renderizado
- Título padrão exibido

### Casos de Teste — Toggle Behavior

- Click no botão header toggle colapsa painel
- Classe `collapsed` adicionada após collapse
- Conteúdo oculto quando colapsado
- Click novamente no toggle expande painel
- Classe `collapsed` removida após expand

### Casos de Teste — Inputs

- Input `titulo` customizado é exibido corretamente
- Ícone lightbulb sempre visível no título

### Casos de Teste — Acessibilidade

- Atributo `aria-expanded="true"` quando expandido
- Atributo `aria-expanded="false"` quando colapsado
- `aria-label="Toggle tips panel"` no botão header
- `aria-label="Open tips panel"` no FAB

### Casos de Teste — Mobile

- FAB visível somente quando colapsado
- FAB possui classe `d-md-none` (hidden em desktop)
- FAB possui ícone `bi-lightbulb`

### Casos de Teste — Content Projection

- `<ng-content>` renderiza conteúdo projetado corretamente

## 7. Referências

| Tipo | Caminho |
|------|---------|
| **Diretiva de Testes** | `docs/testing/angular-ui-testing-directive.md` |
| **Padrões de Componente** | `apps/core-ledger-ui/CLAUDE.md` |
| **Design System** | `docs/design-system/` |

## 8. Checklist de Validação

Antes de concluir a implementação, verificar:

- [ ] Componente standalone criado na localização correta
- [ ] ChangeDetection: OnPush configurado
- [ ] State management usa `signal()` (não decorador `@Input`)
- [ ] Input `titulo` usa `input()` (não decorador)
- [ ] Controle de fluxo usa `@if` (não `*ngIf`)
- [ ] Panel expande/colapsa corretamente no desktop
- [ ] FAB aparece apenas em mobile quando colapsado
- [ ] Ícones Bootstrap corretos para cada estado
- [ ] Atributos `aria-*` presentes e dinâmicos
- [ ] SCSS usa variáveis Bootstrap 5 (`var(--bs-*)`)
- [ ] Transição CSS suave no collapse/expand (0.3s ease)
- [ ] Responsive: overlay em mobile, sidebar em desktop
- [ ] `<ng-content>` funciona para projeção de conteúdo
- [ ] Todos os casos de teste passam (Vitest)
- [ ] Título customizável via input `titulo`
- [ ] Sem dependências externas além de Angular core
