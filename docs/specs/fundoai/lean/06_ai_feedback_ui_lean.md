# Slice 06: Feedback UI (Lean Specification)

## 1. Requisitos Obrigatórios

| Categoria | Requisito | Valor/Padrão |
|-----------|-----------|--------------|
| **Componente Base** | Adicionar feedback a | `DicaCard` component |
| **Localização** | Idioma dos labels | Português (BR) |
| **Padrão Angular** | Change detection | `OnPush` |
| **Padrão Angular** | Signals | `input()`, `output()`, `signal()` |
| **Padrão Angular** | Control flow | `@if`, `@for`, `@switch` |
| **Estética** | Design system | Bloomberg terminal style |
| **Fontes** | Label de feedback | Monospace (Bootstrap) |
| **Acessibilidade** | ARIA | `aria-pressed`, `aria-label` |
| **Acessibilidade** | Motion | Suportar `prefers-reduced-motion` |
| **Escopo MVP** | Persistência | Apenas log no console (Slice 20) |

## 2. Modelo de Dados

```typescript
// Tipos necessários
export type FeedbackType = 'positive' | 'negative' | null;

export interface DicaFeedbackEvent {
  dicaId: string;
  feedback: FeedbackType;
}
```

## 3. Regras de Negócio

### 3.1 Comportamento de Toggle

| Ação | Estado Anterior | Novo Estado | Evento Emitido |
|------|----------------|-------------|----------------|
| Click thumbs up | `null` | `'positive'` | `{ dicaId, feedback: 'positive' }` |
| Click thumbs up | `'positive'` | `null` | `{ dicaId, feedback: null }` |
| Click thumbs up | `'negative'` | `'positive'` | `{ dicaId, feedback: 'positive' }` |
| Click thumbs down | `null` | `'negative'` | `{ dicaId, feedback: 'negative' }` |
| Click thumbs down | `'negative'` | `null` | `{ dicaId, feedback: null }` |
| Click thumbs down | `'positive'` | `'negative'` | `{ dicaId, feedback: 'negative' }` |

### 3.2 Classes CSS por Estado

| `currentFeedback()` | Botão Thumbs Up | Botão Thumbs Down |
|---------------------|-----------------|-------------------|
| `null` | Base (sem active) | Base (sem active) |
| `'positive'` | `--active --positive` | Base |
| `'negative'` | Base | `--active --negative` |

### 3.3 Cores e Estilos Terminais

| Estado | Cor Principal | Border Color | Box Shadow | Background |
|--------|---------------|--------------|------------|------------|
| **Base (hover)** | Amber muted | `var(--amber-25)` | — | `rgba(255, 160, 40, 0.06)` |
| **Positive (active)** | Teal `#14b8a6` | `rgba(20, 184, 166, 0.3)` | `0 0 8px rgba(20, 184, 166, 0.2)` | `rgba(20, 184, 166, 0.15)` |
| **Negative (active)** | Red `#ef4444` | `rgba(239, 68, 68, 0.3)` | `0 0 8px rgba(239, 68, 68, 0.2)` | `rgba(239, 68, 68, 0.15)` |

### 3.4 Propagação de Eventos

```
User Click
  ↓
DicaCard.onFeedback()
  ↓
feedbackSubmitted.emit(DicaFeedbackEvent)
  ↓
AssistenteDicasOffcanvas.onDicaFeedback()
  ↓
feedbackSubmitted.emit(DicaFeedbackEvent)
  ↓
WizardContainer.onDicaFeedback()
  ↓
console.log('[Assistente] Feedback received:', event)
```

## 4. Estrutura Visual

### 4.1 Layout de Feedback (dentro de `DicaCard`)

```
┌─────────────────────────────────────────────────┐
│ [Header: icon + label + relevance]             │
│                                                 │
│ Title                                           │
│ Content (markdown)                              │
│                                                 │
│ [Footer: source]                                │
├─────────────────────────────────────────────────┤ ← border-top
│ ÚTIL?                    [👍]  [👎]             │ ← Feedback section
├─────────────────────────────────────────────────┤
│ [field-tags]                                    │
└─────────────────────────────────────────────────┘
```

### 4.2 Componentes de Feedback

| Elemento | Classe CSS | Conteúdo |
|----------|------------|----------|
| Container | `.dica-card__feedback` | Flex container horizontal |
| Label | `.dica-card__feedback-label` | `"ÚTIL?"` (monospace, 0.5625rem) |
| Actions | `.dica-card__feedback-actions` | Container dos botões (gap: 0.375rem) |
| Botão | `.dica-card__feedback-btn` | Icon Bootstrap (`bi-hand-thumbs-up/down`) |

### 4.3 Offcanvas Footer

```
┌─────────────────────────────────────────────────┐
│ [cpu icon] READY            X DICAS             │ ← Footer status
└─────────────────────────────────────────────────┘
```

| Estado | Label Esquerda | Label Direita |
|--------|----------------|---------------|
| `'loading'` | `PROCESSANDO` | `X DICAS` |
| `'error'` | `ERRO` | `X DICAS` |
| `'success'` | `READY` | `X DICAS` |
| `'empty'` | `READY` | `0 DICAS` |

## 5. Estilo Visual

### 5.1 Feedback Section
- Background: `var(--table-header-bg)` (rgba black 15%)
- Border top: `1px solid var(--amber-10)`
- Padding: `0.5rem 0.75rem`
- Display: flex, space-between

### 5.2 Feedback Buttons
- Dimensões: `1.75rem × 1.75rem`
- Border radius: `2px`
- Icon size: `0.75rem`
- Transition: `all 0.15s ease`
- Focus: Box shadow com `var(--amber-30)`

### 5.3 Typography
- Label "ÚTIL?": Font size `0.5625rem`, weight `700`, letter-spacing `0.1em`
- Label color: `var(--terminal-text-muted)` (rgba white 50%)

### 5.4 Accessibility
- Reduced motion: Remover `transition` e `box-shadow`

## 6. Testes Requeridos

### 6.1 DicaCard - UI Rendering
- [ ] Exibe seção de feedback com label "ÚTIL?"
- [ ] Exibe botão thumbs up com `aria-label="Útil"`
- [ ] Exibe botão thumbs down com `aria-label="Não útil"`

### 6.2 DicaCard - Visual States
- [ ] Thumbs up: aplica classes `--active --positive` quando clicado
- [ ] Thumbs down: aplica classes `--active --negative` quando clicado
- [ ] Thumbs up: `aria-pressed="true"` quando ativo
- [ ] Thumbs down: `aria-pressed="true"` quando ativo

### 6.3 DicaCard - Toggle Behavior
- [ ] Click no mesmo botão remove highlight (toggle off)
- [ ] Click em botão diferente troca highlight
- [ ] `aria-pressed="false"` após toggle off

### 6.4 DicaCard - Event Emission
- [ ] Emite `{ dicaId, feedback: 'positive' }` ao clicar thumbs up
- [ ] Emite `{ dicaId, feedback: 'negative' }` ao clicar thumbs down
- [ ] Emite `{ dicaId, feedback: null }` ao fazer toggle off

### 6.5 AssistenteDicasOffcanvas - Event Propagation
- [ ] Propaga evento de feedback de `DicaCard` para parent
- [ ] Output `feedbackSubmitted` emite `DicaFeedbackEvent`

### 6.6 WizardContainer - Event Handling
- [ ] Subscreve ao evento `feedbackSubmitted` do offcanvas
- [ ] Loga evento no console com prefixo `[Assistente]`

### 6.7 Manual Testing
- [ ] Visual: Teal glow no thumbs up ativo
- [ ] Visual: Red glow no thumbs down ativo
- [ ] Visual: Deselect remove glow
- [ ] Keyboard: Tab navega entre botões
- [ ] Keyboard: Enter aciona botão focado
- [ ] Screen reader: Anuncia "Útil" e "Não útil"
- [ ] Motion: Sem animações com `prefers-reduced-motion`

## 7. Referências

| Tipo | Arquivo | Propósito |
|------|---------|-----------|
| **Padrão de teste** | `docs/testing/angular-ui-testing-directive.md` | Diretiva de testes DOM-based |
| **Componente base** | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/dica-card/*` | Estrutura atual do DicaCard |
| **Offcanvas** | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/assistente-dicas-offcanvas/*` | Componente pai |
| **Container** | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.ts` | Event handling principal |
| **Design system** | `docs/design-system/` | CSS/SCSS architecture guide |

## 8. Checklist de Validação

### Funcionalidade
- [ ] Botões de feedback aparecem em todos os cards dentro do offcanvas
- [ ] Toggle funciona corretamente (click no mesmo botão deseleciona)
- [ ] Toggle entre botões diferentes funciona (thumbs up → thumbs down)
- [ ] Evento `feedbackSubmitted` emite com `dicaId` e `feedback` corretos
- [ ] Evento null é emitido ao fazer toggle off

### Event Propagation
- [ ] `DicaCard` emite para `AssistenteDicasOffcanvas`
- [ ] `AssistenteDicasOffcanvas` emite para `WizardContainer`
- [ ] `WizardContainer` loga no console com formato correto

### Visual e Estilo
- [ ] Label "ÚTIL?" em monospace, uppercase
- [ ] Thumbs up ativo: teal glow (`box-shadow` + `background`)
- [ ] Thumbs down ativo: red glow (`box-shadow` + `background`)
- [ ] Botões desativados voltam ao estado base (sem glow)
- [ ] Espaçamento e alinhamento seguem design terminal

### Acessibilidade
- [ ] `aria-label` em ambos os botões ("Útil", "Não útil")
- [ ] `aria-pressed` atualiza dinamicamente com estado
- [ ] Focus visible com box shadow amber
- [ ] Navegação por teclado funciona (Tab + Enter)
- [ ] Screen reader anuncia estado corretamente
- [ ] `prefers-reduced-motion` remove transições e glows

### Testes
- [ ] Todos os testes unitários passam (rendering, states, events)
- [ ] Testes de propagação cobrem a cadeia completa
- [ ] Testes manuais confirmam visual e acessibilidade

### Conformidade com Padrões
- [ ] Change detection: `OnPush`
- [ ] Signals: `input()`, `output()`, `signal()`
- [ ] Control flow: `@if`, `@for` (se aplicável)
- [ ] Sem decorators `@Input()` ou `@Output()`
- [ ] Sem constructor injection (usa `inject()` se necessário)

### Escopo MVP
- [ ] Feedback apenas loga no console (não persiste)
- [ ] Comentário no código indica implementação em Slice 20
- [ ] Não há chamadas a API ou serviços de persistência
