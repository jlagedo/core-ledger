# AI Assistant Component Rework: Lightbulb Trigger + Offcanvas (LEAN)

> **Status**: ✅ Implementation complete
> **Date**: 2026-01-19

## 1. Requisitos Obrigatórios

| Requisito | Valor |
|-----------|-------|
| Framework | Angular 21 (standalone components, signals, native control flow) |
| Change Detection | `OnPush` |
| UI Library | Bootstrap 5 + ng-bootstrap 20.0.0 |
| Icons | Bootstrap Icons (`bi-lightbulb`, `bi-book`, `bi-exclamation-triangle`, `bi-info-circle`, etc.) |
| Accessibility | WCAG 2.1 AA (keyboard nav, screen reader, focus trap, `prefers-reduced-motion`) |
| Input Pattern | Signal inputs (`input()`, `output()`) EXCEPT for offcanvas component (uses `@Input()` for NgbOffcanvas compatibility) |
| Font Family | Monospace for labels/status (Bootstrap monospace variable) |

## 2. Modelo de Dados

```typescript
// Existing models (no changes)
export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

export type TipoDica = 'referencia' | 'sugestao' | 'alerta' | 'informacao';

export interface Dica {
  id: string;
  tipo: TipoDica;
  titulo: string;
  conteudo: string; // Markdown support
  fonte?: FonteDica;
  relevancia: number; // 0-1
}

export interface FonteDica {
  documento: string;
  artigo?: string;
}

export interface AssistentePanelError {
  message: string;
  canRetry?: boolean;
}
```

## 3. Regras de Negócio

### 3.1 Mapeamento Estado → Lightbulb Visual

| `state` | `tipCount` | Lightbulb | Glow | Badge | aria-label |
|---------|-----------|-----------|------|-------|------------|
| `loading` | any | Dim (50% opacity) | No | No | "Assistente sem dicas" |
| `success` | 0 | Dim (50% opacity) | No | No | "Assistente sem dicas" |
| `success` | >0 | Lit (100% opacity, amber glow) | Yes (4s breathe) | Yes (count) | "Ver X dicas do assistente" |
| `empty` | any | Dim (50% opacity) | No | No | "Assistente sem dicas" |
| `error` | any | Dim (50% opacity) | No | No | "Assistente sem dicas" |

**Lit condition**: `state === 'success' && tipCount > 0`

### 3.2 Mapeamento Tipo de Dica → Visual

| `tipo` | Icon | Label | CSS Class | Color Theme |
|--------|------|-------|-----------|-------------|
| `referencia` | `bi-book` | REF | `dica-card--referencia` | Indigo |
| `sugestao` | `bi-lightbulb` | SUG | `dica-card--sugestao` | Teal |
| `alerta` | `bi-exclamation-triangle` | ALT | `dica-card--alerta` | Amber |
| `informacao` | `bi-info-circle` | INF | `dica-card--informacao` | Blue |

### 3.3 Offcanvas State Behavior

| `state` | Offcanvas Body Content |
|---------|------------------------|
| `loading` | 3 skeleton cards + "Buscando dicas..." text |
| `success` | List of `<app-dica-card>` (one per dica) |
| `empty` | Empty state icon (`bi-inbox`) + "Nenhuma dica adicional para este contexto." |
| `error` | Error icon (`bi-exclamation-triangle`) + error message + retry button (if `canRetry !== false`) |

## 4. Estrutura Visual

### 4.1 Wizard Header (Nova Estrutura)

```
┌─────────────────────────────────────────────────────────────┐
│ WIZARD HEADER                                               │
├─────────────────────────────────────────────────────────────┤
│  [02]  Identificação do Fundo              [💡 3]          │
│        Complete os dados básicos                            │
└─────────────────────────────────────────────────────────────┘
         │                                      │
      Step Indicator                    Lightbulb Trigger
      (existing)                        (replaces step icon)
```

### 4.2 Lightbulb Trigger Component

```
┌──────────────┐
│   [💡 badge] │  ← Badge (top-right, count)
│      💡      │  ← Icon (bi-lightbulb)
│    (glow)    │  ← Ambient glow (radial gradient, animated)
└──────────────┘
    40x40px
```

**States**:
- Dim: Gray icon, no glow, no badge
- Lit: Amber icon with text-shadow, pulsing glow, badge with count

### 4.3 Offcanvas Layout

```
┌────────────────────────────────┐
│ HEADER                         │
│ [💡] AI ASSISTANT         [X]  │
│      Dicas para Identificação  │
├────────────────────────────────┤
│ BODY (scrollable)              │
│                                │
│  ┌──────────────────────────┐ │
│  │ [REF] Título da dica     │ │
│  │ Conteúdo...              │ │
│  │ Fonte: CVM 175 Art. 10   │ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │ [SUG] Outra dica         │ │
│  │ ...                      │ │
│  └──────────────────────────┘ │
│                                │
├────────────────────────────────┤
│ FOOTER                         │
│ [CPU icon] READY               │
└────────────────────────────────┘
   380px width (--bs-offcanvas-width)
```

## 5. Estilo Visual

### 5.1 Lightbulb Trigger

| Elemento | Propriedade | Valor (Dim) | Valor (Lit) |
|----------|-------------|-------------|-------------|
| Icon | `color` | `--terminal-text-muted` | `--accent-amber` |
| Icon | `opacity` | `0.5` | `1` |
| Icon | `text-shadow` | none | `0 0 12px var(--amber-50)` |
| Glow | `opacity` | `0` | `1` (animated 0.4-0.6) |
| Glow | `animation` | none | `lightbulb-breathe 4s ease-in-out infinite` |
| Badge | `background` | N/A | `--accent-amber` |
| Badge | `color` | N/A | `--neutral-black` |
| Badge | `font-size` | N/A | `0.5625rem` |

**Animation**: `lightbulb-breathe` — glow opacity 0.6→0.4 + scale 1→1.1 over 4s

**Responsive to `prefers-reduced-motion`**: Disable all animations

### 5.2 Offcanvas Panel

| Elemento | Estilo |
|----------|--------|
| Background | `--card-bg` |
| Border | `--amber-25` |
| Header | Gradient `linear-gradient(180deg, var(--amber-6) 0%, transparent 100%)` |
| Header Border Bottom | `1px solid var(--amber-25)` |
| Scanline Effect | Repeating gradient overlay (`::before` pseudo-element) |
| Box Shadow | Inset amber glow + left drop shadow |
| Scrollbar Thumb | `--amber-20` |

### 5.3 Dica Card

| Property | Value |
|----------|-------|
| Background | `--card-bg` |
| Border | `1px solid var(--amber-15)` |
| Border Radius | `2px` |
| Padding | `0.75rem` |
| Type Label | Monospace, uppercase, 0.5625rem, 700 weight |
| Title | 0.875rem, 600 weight |
| Content | 0.875rem, muted text |
| Footer | Smaller font, muted, document reference |

## 6. Testes Requeridos

### 6.1 Visual Testing
- Lightbulb appears in wizard header (right side)
- Dim state when `state !== 'success'` or `tipCount === 0`
- Lit state with glow + badge when tips exist
- Badge displays correct count
- Offcanvas slides from right on click
- Offcanvas covers full viewport height
- All 4 tip types render with correct colors/icons

### 6.2 State Testing
- Loading: skeleton cards visible, "Buscando dicas..." text
- Empty: "Nenhuma dica" message with inbox icon
- Error: error message + retry button (if allowed)
- Success: all dica cards render
- Retry button triggers `onRetryLoadDicas()` method

### 6.3 Responsive Testing
- Desktop: lightbulb in header, offcanvas 380px width
- Tablet: same behavior
- Mobile: offcanvas full width, touch-friendly

### 6.4 Accessibility Testing
- Tab navigation reaches lightbulb
- Focus ring visible (2px amber outline)
- Screen reader announces correct aria-label
- Escape key closes offcanvas
- Focus trapped in offcanvas when open
- `prefers-reduced-motion`: all animations disabled

### 6.5 Integration Testing
- Tips load on step change
- Offcanvas displays tips for current step
- Close button dismisses offcanvas
- Retry works from error state

## 7. Referências

| Purpose | Path |
|---------|------|
| Wizard container (modify) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.ts` |
| Wizard template (modify) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.html` |
| Wizard styles (modify) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.scss` |
| Models (use) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/models/assistente.model.ts` |
| Service (use) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/services/assistente.service.ts` |
| Modal pattern reference | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/steps/vinculos-step/vinculos-step.ts` |
| Global mixins | `apps/core-ledger-ui/src/styles/_mixins.scss` |

**New components to create**:
- `wizard/components/assistente-lightbulb-trigger/` (lightbulb trigger)
- `wizard/components/dica-card/` (tip card)
- `wizard/components/assistente-dicas-offcanvas/` (offcanvas panel)

**Files to delete**:
- `wizard/components/assistente-dicas-panel/` (entire folder)

## 8. Checklist de Validação

### Components Created
- [ ] `AssistenteLightbulbTrigger` component exists
- [ ] `DicaCard` component exists
- [ ] `AssistenteDicasOffcanvas` component exists

### Wizard Integration
- [ ] Lightbulb replaces step icon in wizard header
- [ ] Assistente panel removed from sidebar
- [ ] `openAssistenteOffcanvas()` method added to wizard-container
- [ ] NgbOffcanvas service injected in wizard-container
- [ ] Offcanvas opens on lightbulb click

### Visual & Style
- [ ] Lightbulb dim when no tips
- [ ] Lightbulb lit with glow when tips exist
- [ ] Badge shows correct count
- [ ] Glow animation runs (4s breathe)
- [ ] Offcanvas slides from right
- [ ] All tip types use correct colors
- [ ] Skeleton loading works
- [ ] Terminal scanline effect visible

### Accessibility
- [ ] Tab navigation to lightbulb works
- [ ] Focus ring visible
- [ ] aria-label correct
- [ ] Escape closes offcanvas
- [ ] Focus trapped in offcanvas
- [ ] `prefers-reduced-motion` disables animations

### Functionality
- [ ] Tips load on step change
- [ ] Retry button works
- [ ] Close button works
- [ ] Error state displays correctly
- [ ] Empty state displays correctly

### Code Quality
- [ ] OnPush change detection on all components
- [ ] Signal inputs used (except offcanvas)
- [ ] Native control flow (`@if`, `@for`, `@switch`)
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] Unused imports removed
