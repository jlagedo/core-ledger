# AI Assistant Component Rework: Lightbulb Trigger + Offcanvas

> **Status**: ✅ Implementation complete
> **Date**: 2026-01-19
> **Last Updated**: 2026-01-19

## Original Request

The current `assistente-dicas-panel` in the fund wizard sidebar looks terrible. Rework it to:

- Replace with a **lightbulb icon** in the step header
- When the AI has tips, the lightbulb **glows and subtly animates**
- Show a **badge with tip count**
- Clicking opens tips in a **Bootstrap 5 offcanvas** sliding from the right

---

## Design Decisions (from Q&A)

| Question | Decision |
|----------|----------|
| How should tips be displayed? | **Offcanvas** - Bootstrap 5 style, sliding from the right, covers sidebar for more space |
| Animation vibe? | **Subtle & professional** - minimal glow pulse, slight scale increase, refined |
| Badge style? | **Floating notification dot** - small circular badge top-right of bulb with tip count |
| Lightbulb placement? | **Replace the right icon** - replaces the current step icon (bi-building, etc.) |
| Sidebar fate? | **Keep Quick Stats only** - remove only the assistente panel from sidebar |
| Empty state? | **Always visible (dim)** - show lightbulb but dim/unlit when no tips |
| Offcanvas coverage? | **Full height, covers sidebar** - spans full viewport height |

---

## Current Implementation Analysis

### Assistente Dicas Panel Component

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/assistente-dicas-panel/assistente-dicas-panel.ts`

**Current features**:
- Collapsible sidebar panel with Bloomberg terminal aesthetics (amber accents, CRT glow)
- 4 states: `loading`, `success`, `empty`, `error`
- Input signals: `titulo`, `state`, `error`
- Output: `retryRequested`
- Mobile FAB (floating action button) when collapsed

**Existing animations**:
- `icon-pulse` (3s): Opacity pulse on lightbulb icon
- `glow-pulse` (3s): Radial glow scales 1→1.2
- `skeleton-loading` (1.5s): Shimmer on loading skeleton
- `fab-enter` (0.4s): Scale spring animation
- `pulse-ring` (2.5s): Border pulse expands

### Wizard Card Header Structure

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.html` (lines 35-51)

```html
<div class="wizard-card__header">
  <div class="wizard-card__header-content">
    <div class="wizard-card__step-indicator font-monospace">
      {{ currentStep().toString().padStart(2, '0') }}
    </div>
    <div class="wizard-card__header-text">
      <h2 class="wizard-card__title">{{ currentStepConfig()?.label }}</h2>
      <p class="wizard-card__subtitle">{{ currentStepConfig()?.descricao }}</p>
    </div>
  </div>
  <!-- Step Icon - TO BE REPLACED WITH LIGHTBULB -->
  <div class="wizard-card__icon" aria-hidden="true">
    <i [class]="'bi ' + currentStepConfig()?.icon"></i>
  </div>
</div>
```

### Assistente Panel in Sidebar

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.html` (lines 281-315)

```html
<!-- TO BE REMOVED -->
<app-assistente-dicas-panel
  [titulo]="'Dicas para ' + currentStepConfig()?.label"
  [state]="assistenteState()"
  [error]="assistenteError()"
  (retryRequested)="onRetryLoadDicas()">

  @for (dica of dicas(); track dica.id) {
    <article class="dica-card-placeholder" [class]="'dica-card-placeholder--' + dica.tipo">
      <header class="dica-card-placeholder__header">
        <span class="dica-card-placeholder__type font-monospace">
          @switch (dica.tipo) {
            @case ('referencia') { <i class="bi bi-book"></i> REF }
            @case ('sugestao') { <i class="bi bi-lightbulb"></i> SUG }
            @case ('alerta') { <i class="bi bi-exclamation-triangle"></i> ALT }
            @case ('informacao') { <i class="bi bi-info-circle"></i> INF }
          }
        </span>
      </header>
      <div class="dica-card-placeholder__body">
        <h4 class="dica-card-placeholder__title">{{ dica.titulo }}</h4>
        <p class="dica-card-placeholder__content">{{ dica.conteudo }}</p>
      </div>
      @if (dica.fonte) {
        <footer class="dica-card-placeholder__footer">
          <small>
            <i class="bi bi-journal-text"></i>
            {{ dica.fonte.documento }}
          </small>
        </footer>
      }
    </article>
  }
</app-assistente-dicas-panel>
```

### State Management (WizardContainer)

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.ts`

```typescript
// Existing signals (lines 79-81)
readonly assistenteState = signal<AssistentePanelState>('loading');
readonly dicas = signal<Dica[]>([]);
readonly assistenteError = signal<AssistentePanelError | null>(null);

// Effect loads tips on step change (lines 186-192)
effect(() => {
  const stepConfig = this.currentStepConfig();
  if (stepConfig) {
    this.loadDicasForStep(stepConfig.key);
  }
});

// Retry handler
onRetryLoadDicas(): void { ... }
```

### Models

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/models/assistente.model.ts`

```typescript
export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

export interface Dica {
  id: string;
  tipo: TipoDica; // 'referencia' | 'sugestao' | 'alerta' | 'informacao'
  titulo: string;
  conteudo: string; // Markdown support
  fonte?: FonteDica;
  relevancia: number; // 0-1
  camposRelacionados: string[];
}

export interface AssistentePanelError {
  message: string;
  canRetry?: boolean;
}
```

### ng-bootstrap Modal Pattern (Reference)

**File**: `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/steps/vinculos-step/vinculos-step.ts`

```typescript
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';

private readonly modalService = inject(NgbModal);

openModal(): void {
  const modalRef = this.modalService.open(InstituicaoModal, {
    centered: true,
    backdrop: 'static',
    size: 'md',
  });

  modalRef.componentInstance.initialSearchTerm.set(searchTerm);

  modalRef.result.then(
    (result) => { /* success */ },
    (reason) => { /* dismissed */ }
  );
}
```

---

## Implementation Plan

### New Components to Create

#### 1. `AssistenteLightbulbTrigger`

**Path**: `wizard/components/assistente-lightbulb-trigger/assistente-lightbulb-trigger.ts`

```typescript
@Component({
  selector: 'app-assistente-lightbulb-trigger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="lightbulb-trigger"
      [class.lightbulb-trigger--lit]="hasTips()"
      [attr.aria-label]="hasTips() ? 'Ver ' + tipCount() + ' dicas do assistente' : 'Assistente sem dicas'"
      (click)="triggerClick.emit()">

      <!-- Ambient glow -->
      <span class="lightbulb-trigger__glow" aria-hidden="true"></span>

      <!-- Lightbulb icon -->
      <i class="bi bi-lightbulb lightbulb-trigger__icon" aria-hidden="true"></i>

      <!-- Badge -->
      @if (hasTips()) {
        <span class="lightbulb-trigger__badge">{{ tipCount() }}</span>
      }
    </button>
  `,
  styles: `...`
})
export class AssistenteLightbulbTrigger {
  state = input.required<AssistentePanelState>();
  tipCount = input<number>(0);
  triggerClick = output<void>();

  readonly hasTips = computed(() =>
    this.state() === 'success' && this.tipCount() > 0
  );
}
```

**Key styles**:

```scss
.lightbulb-trigger {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;

  &__icon {
    font-size: 1.25rem;
    color: var(--terminal-text-muted);
    opacity: 0.5;
    transition: all 0.3s ease;
  }

  &__glow {
    position: absolute;
    width: 32px;
    height: 32px;
    background: radial-gradient(circle, var(--amber-30) 0%, transparent 70%);
    border-radius: 50%;
    filter: blur(6px);
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  // Lit state
  &--lit {
    .lightbulb-trigger__icon {
      color: var(--accent-amber);
      opacity: 1;
      text-shadow: 0 0 12px var(--amber-50);
    }

    .lightbulb-trigger__glow {
      opacity: 1;
      animation: lightbulb-breathe 4s ease-in-out infinite;
    }
  }

  &__badge {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 1rem;
    height: 1rem;
    padding: 0 0.25rem;
    font-size: 0.5625rem;
    font-weight: 700;
    font-family: var(--bs-font-monospace);
    background: var(--accent-amber);
    border-radius: 50%;
    color: var(--neutral-black);
    transform: translate(25%, -25%);
  }

  &:hover .lightbulb-trigger__icon {
    transform: scale(1.08);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px var(--amber-30);
  }
}

@keyframes lightbulb-breathe {
  0%, 100% { opacity: 0.6; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.1); }
}

@media (prefers-reduced-motion: reduce) {
  .lightbulb-trigger__glow { animation: none; }
}
```

#### 2. `DicaCard`

**Path**: `wizard/components/dica-card/dica-card.ts`

Extract the inline tip card template. Move `.dica-card-placeholder` styles from wizard-container.scss.

```typescript
@Component({
  selector: 'app-dica-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="dica-card" [class]="'dica-card--' + dica().tipo">
      <header class="dica-card__header">
        <span class="dica-card__type font-monospace">
          @switch (dica().tipo) {
            @case ('referencia') { <i class="bi bi-book"></i> REF }
            @case ('sugestao') { <i class="bi bi-lightbulb"></i> SUG }
            @case ('alerta') { <i class="bi bi-exclamation-triangle"></i> ALT }
            @case ('informacao') { <i class="bi bi-info-circle"></i> INF }
          }
        </span>
      </header>
      <div class="dica-card__body">
        <h4 class="dica-card__title">{{ dica().titulo }}</h4>
        <p class="dica-card__content">{{ dica().conteudo }}</p>
      </div>
      @if (dica().fonte) {
        <footer class="dica-card__footer">
          <small>
            <i class="bi bi-journal-text"></i>
            {{ dica().fonte!.documento }}
          </small>
        </footer>
      }
    </article>
  `,
  styleUrl: './dica-card.scss'
})
export class DicaCard {
  dica = input.required<Dica>();
}
```

#### 3. `AssistenteDicasOffcanvas`

**Path**: `wizard/components/assistente-dicas-offcanvas/assistente-dicas-offcanvas.ts`

```typescript
@Component({
  selector: 'app-assistente-dicas-offcanvas',
  imports: [DicaCard],
  templateUrl: './assistente-dicas-offcanvas.html',
  styleUrl: './assistente-dicas-offcanvas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistenteDicasOffcanvas {
  private readonly activeOffcanvas = inject(NgbActiveOffcanvas);

  @Input() titulo: string = 'AI Assistant';
  @Input({ required: true }) state!: AssistentePanelState;
  @Input() error: AssistentePanelError | null = null;
  @Input({ required: true }) dicas!: Dica[];

  @Output() retryRequested = new EventEmitter<void>();

  close(): void {
    this.activeOffcanvas.dismiss();
  }
}
```

**Note:** Uses traditional `@Input()` decorators instead of signal inputs because NgbOffcanvas requires setting properties via direct assignment after component instantiation.

**Template** (`assistente-dicas-offcanvas.html`):

```html
<div class="offcanvas-header assistente-offcanvas__header">
  <div class="assistente-offcanvas__title-group">
    <i class="bi bi-lightbulb assistente-offcanvas__icon" aria-hidden="true"></i>
    <div class="assistente-offcanvas__title-text">
      <span class="assistente-offcanvas__label font-monospace">AI ASSISTANT</span>
      <h5 class="offcanvas-title" id="offcanvas-assistente-title">{{ titulo }}</h5>
    </div>
  </div>
  <button type="button" class="btn-close btn-close-white" aria-label="Fechar" (click)="close()"></button>
</div>

<div class="offcanvas-body assistente-offcanvas__body">
  @switch (state) {
    @case ('loading') {
      <div class="assistente-offcanvas__loading">
        @for (i of [1, 2, 3]; track i) {
          <div class="skeleton-card">
            <div class="skeleton-card__header"></div>
            <div class="skeleton-card__line"></div>
            <div class="skeleton-card__line skeleton-card__line--short"></div>
          </div>
        }
        <p class="assistente-offcanvas__loading-text font-monospace">Buscando dicas...</p>
      </div>
    }

    @case ('empty') {
      <div class="assistente-offcanvas__empty">
        <i class="bi bi-inbox" aria-hidden="true"></i>
        <p>Nenhuma dica adicional para este contexto.</p>
      </div>
    }

    @case ('error') {
      <div class="assistente-offcanvas__error">
        <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
        <p>{{ error?.message || 'Erro ao carregar dicas.' }}</p>
        @if (error?.canRetry !== false) {
          <button type="button" class="btn btn-outline-warning btn-sm" (click)="retryRequested.emit()">
            <i class="bi bi-arrow-clockwise"></i> Tentar novamente
          </button>
        }
      </div>
    }

    @case ('success') {
      <div class="assistente-offcanvas__tips">
        @for (dica of dicas; track dica.id) {
          <app-dica-card [dica]="dica" />
        }
      </div>
    }
  }
</div>

<div class="offcanvas-footer assistente-offcanvas__footer">
  <span class="assistente-offcanvas__status font-monospace">
    <i class="bi bi-cpu" aria-hidden="true"></i> READY
  </span>
</div>
```

**Styles** (`assistente-dicas-offcanvas.scss`):

```scss
:host {
  display: contents;
}

.assistente-offcanvas {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    background: linear-gradient(180deg, var(--amber-6) 0%, transparent 100%);
    border-bottom: 1px solid var(--amber-25);
  }

  &__title-group {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  &__icon {
    font-size: 1.25rem;
    color: var(--accent-amber);
  }

  &__label {
    font-size: 0.5625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--terminal-text-muted);
  }

  &__body {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;

    &::-webkit-scrollbar {
      width: 4px;
    }
    &::-webkit-scrollbar-thumb {
      background: var(--amber-20);
      border-radius: 2px;
    }
  }

  &__tips {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  &__loading,
  &__empty,
  &__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    padding: 2rem;
    text-align: center;
    color: var(--terminal-text-muted);

    i {
      font-size: 2rem;
      opacity: 0.5;
    }
  }

  &__footer {
    padding: 0.5rem 1.25rem;
    background: var(--table-header-bg);
    border-top: 1px solid var(--table-border-color);
  }

  &__status {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.5625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--accent-teal);
  }
}

// Skeleton loading animation
.skeleton-card {
  padding: 0.75rem;
  background: var(--card-bg);
  border: 1px solid var(--amber-15);
  border-radius: 2px;

  &__header,
  &__line {
    height: 0.75rem;
    background: linear-gradient(
      90deg,
      var(--amber-10) 25%,
      var(--amber-15) 50%,
      var(--amber-10) 75%
    );
    background-size: 200% 100%;
    animation: skeleton-loading 1.5s ease-in-out infinite;
    border-radius: 2px;
  }

  &__header {
    width: 30%;
    margin-bottom: 0.5rem;
  }

  &__line {
    width: 100%;
    margin-top: 0.25rem;

    &--short {
      width: 60%;
    }
  }
}

@keyframes skeleton-loading {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
```

### Modifications to Existing Files

#### wizard-container.ts

```typescript
// Add imports
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AssistenteLightbulbTrigger } from './components/assistente-lightbulb-trigger/assistente-lightbulb-trigger';
import { AssistenteDicasOffcanvas } from './components/assistente-dicas-offcanvas/assistente-dicas-offcanvas';

// Remove import
// import { AssistenteDicasPanelComponent } from './components/assistente-dicas-panel/assistente-dicas-panel';

// Update imports array in @Component
imports: [
  // ... existing imports
  AssistenteLightbulbTrigger,
  // Remove: AssistenteDicasPanelComponent,
],

// Add injection
private readonly offcanvasService = inject(NgbOffcanvas);

// Add method
openAssistenteOffcanvas(): void {
  const ref = this.offcanvasService.open(AssistenteDicasOffcanvas, {
    position: 'end',
    panelClass: 'assistente-offcanvas',
    ariaLabelledBy: 'offcanvas-assistente-title',
  });

  const instance = ref.componentInstance;
  instance.titulo = 'Dicas para ' + this.currentStepConfig()?.label;
  instance.state = this.assistenteState();
  instance.dicas = this.dicas();
  instance.error = this.assistenteError();

  instance.retryRequested
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe(() => {
      this.onRetryLoadDicas();
    });
}
```

#### wizard-container.html

**Replace step icon** (lines 47-50):

```html
<!-- BEFORE -->
<div class="wizard-card__icon" aria-hidden="true">
  <i [class]="'bi ' + currentStepConfig()?.icon"></i>
</div>

<!-- AFTER -->
<app-assistente-lightbulb-trigger
  [state]="assistenteState()"
  [tipCount]="dicas().length"
  (triggerClick)="openAssistenteOffcanvas()"
/>
```

**Remove assistente panel from sidebar** (lines 281-314):

Delete the entire `<app-assistente-dicas-panel>` block.

#### wizard-container.scss

**Remove** `.dica-card-placeholder` styles (approximately lines 600-716).

**Add** global offcanvas panel class:

```scss
// Global offcanvas styling (add at end of file or in global styles)
::ng-deep .assistente-offcanvas {
  --bs-offcanvas-bg: var(--card-bg);
  --bs-offcanvas-border-color: var(--amber-25);
  --bs-offcanvas-width: 380px;

  // Terminal scan line effect
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(0, 0, 0, 0.03) 2px,
      rgba(0, 0, 0, 0.03) 4px
    );
    pointer-events: none;
    z-index: 1;
    opacity: 0.5;
  }

  box-shadow:
    inset 0 0 30px rgba(255, 160, 40, 0.03),
    -4px 0 20px rgba(0, 0, 0, 0.3);
}
```

### Files to Delete

- `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/assistente-dicas-panel/` (entire folder)

---

## Verification Checklist

### Visual Testing

- [ ] Navigate to `/cadastro/fundos/wizard/1/identificacao`
- [ ] Lightbulb appears in step header (right side, replacing step icon)
- [ ] When no tips: lightbulb is dim/unlit
- [ ] When tips load: lightbulb glows with subtle 4s breathing animation
- [ ] Badge shows correct tip count
- [ ] Click lightbulb → offcanvas slides from right
- [ ] Offcanvas covers full viewport height
- [ ] All tip types render correctly (referencia=indigo, sugestao=teal, alerta=amber, informacao=blue)

### State Testing

- [ ] Loading state: dim lightbulb, skeleton cards in offcanvas
- [ ] Empty state: dim lightbulb, "Nenhuma dica" message
- [ ] Error state: dim lightbulb, error message with retry button
- [ ] Retry button works and reloads tips
- [ ] `prefers-reduced-motion`: animations disabled

### Responsive Testing

- [ ] Desktop: lightbulb in header, quick stats visible in sidebar
- [ ] Tablet: same behavior
- [ ] Mobile: offcanvas full height, works on touch

### Accessibility

- [ ] Tab navigates to lightbulb
- [ ] Focus ring visible on lightbulb
- [ ] Screen reader announces "Ver X dicas do assistente" or "Assistente sem dicas"
- [ ] Escape key closes offcanvas
- [ ] Focus trapped in offcanvas when open

---

## Key File References

| Purpose | Path |
|---------|------|
| Main wizard container | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.ts` |
| Wizard template | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.html` |
| Wizard styles | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/wizard-container.scss` |
| Current panel (reference) | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/assistente-dicas-panel/` |
| Models | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/models/assistente.model.ts` |
| Service | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/services/assistente.service.ts` |
| Modal pattern reference | `apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/steps/vinculos-step/vinculos-step.ts` |
| Global mixins | `apps/core-ledger-ui/src/styles/_mixins.scss` |

---

## Dependencies

- `@ng-bootstrap/ng-bootstrap: ^20.0.0` - NgbOffcanvas, NgbActiveOffcanvas
- Bootstrap Icons: `bi-lightbulb`, `bi-book`, `bi-exclamation-triangle`, `bi-info-circle`, `bi-inbox`, `bi-cpu`, `bi-arrow-clockwise`, `bi-journal-text`
