# Slice 06: Feedback UI (Offcanvas Edition)

## Objective

Add feedback buttons (thumbs up/down) to `DicaCard` component within the offcanvas panel, allowing users to indicate whether a tip was helpful. This slice implements only the UI; persistence comes in Slice 20.

## Scope

- Add feedback buttons to `DicaCard` component
- Track feedback state (none, positive, negative) locally
- Visual feedback with terminal-style animations
- Emit feedback events for parent handling
- Update `AssistenteDicasOffcanvas` to handle feedback events

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality aligned to the Bloomberg terminal aesthetic.

## Technical Details

### Updated DicaCard Component

```typescript
// dica-card.ts (updated with feedback)
import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { Dica, TipoDica } from '../../models/assistente.model';

export type FeedbackType = 'positive' | 'negative' | null;

export interface DicaFeedbackEvent {
  dicaId: string;
  feedback: FeedbackType;
}

interface TypeConfig {
  icon: string;
  label: string;
  colorVar: string;
}

@Component({
  selector: 'app-dica-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="dica-card" [class]="'dica-card--' + dica().tipo">
      <header class="dica-card__header">
        <span class="dica-card__type font-monospace">
          <i class="bi" [class]="typeConfig().icon" aria-hidden="true"></i>
          {{ typeConfig().label }}
        </span>
        @if (dica().relevancia >= 0.8) {
          <span class="dica-card__relevance font-monospace" title="Alta relevância">
            <i class="bi bi-star-fill"></i>
          </span>
        }
      </header>

      <div class="dica-card__body">
        <h4 class="dica-card__title">{{ dica().titulo }}</h4>
        <div
          class="dica-card__content"
          [innerHTML]="renderMarkdown(dica().conteudo)">
        </div>
      </div>

      @if (dica().fonte) {
        <footer class="dica-card__footer">
          <small class="dica-card__source">
            <i class="bi bi-journal-text" aria-hidden="true"></i>
            {{ dica().fonte!.documento }}
            @if (dica().fonte!.secao) {
              <span class="dica-card__source-section">• {{ dica().fonte!.secao }}</span>
            }
          </small>
        </footer>
      }

      <!-- Feedback Section -->
      <div class="dica-card__feedback">
        <span class="dica-card__feedback-label font-monospace">ÚTIL?</span>
        <div class="dica-card__feedback-actions">
          <button
            type="button"
            class="dica-card__feedback-btn"
            [class.dica-card__feedback-btn--active]="currentFeedback() === 'positive'"
            [class.dica-card__feedback-btn--positive]="currentFeedback() === 'positive'"
            (click)="onFeedback('positive')"
            [attr.aria-pressed]="currentFeedback() === 'positive'"
            aria-label="Útil">
            <i class="bi bi-hand-thumbs-up"></i>
          </button>
          <button
            type="button"
            class="dica-card__feedback-btn"
            [class.dica-card__feedback-btn--active]="currentFeedback() === 'negative'"
            [class.dica-card__feedback-btn--negative]="currentFeedback() === 'negative'"
            (click)="onFeedback('negative')"
            [attr.aria-pressed]="currentFeedback() === 'negative'"
            aria-label="Não útil">
            <i class="bi bi-hand-thumbs-down"></i>
          </button>
        </div>
      </div>

      @if (dica().camposRelacionados.length > 0) {
        <div class="dica-card__fields">
          @for (campo of dica().camposRelacionados; track campo) {
            <span class="dica-card__field-tag font-monospace">{{ campo }}</span>
          }
        </div>
      }
    </article>
  `,
  styleUrl: './dica-card.scss',
})
export class DicaCard {
  dica = input.required<Dica>();

  // Output for feedback events
  feedbackSubmitted = output<DicaFeedbackEvent>();

  // Local feedback state
  currentFeedback = signal<FeedbackType>(null);

  private readonly typeConfigs: Record<TipoDica, TypeConfig> = {
    referencia: { icon: 'bi-book', label: 'REF', colorVar: '--dica-referencia' },
    sugestao: { icon: 'bi-lightbulb', label: 'SUG', colorVar: '--dica-sugestao' },
    alerta: { icon: 'bi-exclamation-triangle', label: 'ALT', colorVar: '--dica-alerta' },
    informacao: { icon: 'bi-info-circle', label: 'INF', colorVar: '--dica-informacao' },
  };

  readonly typeConfig = computed(() =>
    this.typeConfigs[this.dica().tipo] || this.typeConfigs.informacao
  );

  onFeedback(type: 'positive' | 'negative'): void {
    // Toggle off if clicking same button
    const newFeedback = this.currentFeedback() === type ? null : type;
    this.currentFeedback.set(newFeedback);

    this.feedbackSubmitted.emit({
      dicaId: this.dica().id,
      feedback: newFeedback,
    });
  }

  renderMarkdown(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
}
```

### Additional SCSS for Feedback (Terminal Style)

```scss
// Add to dica-card.scss

.dica-card {
  // ... existing styles ...

  // Feedback section with terminal styling
  &__feedback {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    border-top: 1px solid var(--amber-10, rgba(255, 160, 40, 0.1));
    background: var(--table-header-bg, rgba(0, 0, 0, 0.15));
  }

  &__feedback-label {
    font-size: 0.5625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--terminal-text-muted, rgba(255, 255, 255, 0.5));
  }

  &__feedback-actions {
    display: flex;
    gap: 0.375rem;
  }

  &__feedback-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 1px solid var(--amber-15, rgba(255, 160, 40, 0.15));
    border-radius: 2px;
    background: transparent;
    color: var(--terminal-text-muted, rgba(255, 255, 255, 0.5));
    cursor: pointer;
    transition: all 0.15s ease;

    i {
      font-size: 0.75rem;
    }

    &:hover:not(&--active) {
      border-color: var(--amber-25);
      color: var(--terminal-text-secondary);
      background: var(--amber-6, rgba(255, 160, 40, 0.06));
    }

    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px var(--amber-30, rgba(255, 160, 40, 0.3));
    }

    // Active states with terminal glow
    &--active {
      border-color: transparent;
    }

    &--positive {
      background: rgba(20, 184, 166, 0.15);
      border-color: rgba(20, 184, 166, 0.3);
      color: var(--accent-teal, #14b8a6);
      box-shadow: 0 0 8px rgba(20, 184, 166, 0.2);

      &:hover {
        background: rgba(20, 184, 166, 0.25);
      }
    }

    &--negative {
      background: rgba(239, 68, 68, 0.15);
      border-color: rgba(239, 68, 68, 0.3);
      color: var(--accent-red, #ef4444);
      box-shadow: 0 0 8px rgba(239, 68, 68, 0.2);

      &:hover {
        background: rgba(239, 68, 68, 0.25);
      }
    }
  }
}

// Reduced motion support
@media (prefers-reduced-motion: reduce) {
  .dica-card__feedback-btn {
    transition: none;
    box-shadow: none !important;
  }
}
```

### Updated AssistenteDicasOffcanvas

```typescript
// assistente-dicas-offcanvas.ts (updated)
import { Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { DicaCard, DicaFeedbackEvent } from '../dica-card/dica-card';
import { Dica, AssistentePanelState, AssistentePanelError } from '../../models/assistente.model';

@Component({
  selector: 'app-assistente-dicas-offcanvas',
  standalone: true,
  imports: [DicaCard],
  templateUrl: './assistente-dicas-offcanvas.html',
  styleUrl: './assistente-dicas-offcanvas.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistenteDicasOffcanvas {
  private readonly activeOffcanvas = inject(NgbActiveOffcanvas);

  titulo = input<string>('AI Assistant');
  state = input.required<AssistentePanelState>();
  error = input<AssistentePanelError | null>(null);
  dicas = input.required<Dica[]>();

  retryRequested = output<void>();
  feedbackSubmitted = output<DicaFeedbackEvent>();

  close(): void {
    this.activeOffcanvas.dismiss();
  }

  onDicaFeedback(event: DicaFeedbackEvent): void {
    this.feedbackSubmitted.emit(event);
  }
}
```

### Updated Offcanvas Template

```html
<!-- assistente-dicas-offcanvas.html (updated) -->
<div class="offcanvas-header assistente-offcanvas__header">
  <div class="assistente-offcanvas__title-group">
    <i class="bi bi-lightbulb assistente-offcanvas__icon" aria-hidden="true"></i>
    <div class="assistente-offcanvas__title-text">
      <span class="assistente-offcanvas__label font-monospace">AI ASSISTANT</span>
      <h5 class="offcanvas-title" id="offcanvas-assistente-title">{{ titulo() }}</h5>
    </div>
  </div>
  <button type="button" class="btn-close btn-close-white" aria-label="Fechar" (click)="close()"></button>
</div>

<div class="offcanvas-body assistente-offcanvas__body">
  @switch (state()) {
    @case ('loading') {
      <div class="assistente-offcanvas__loading">
        @for (i of [1, 2, 3]; track i) {
          <div class="skeleton-card">
            <div class="skeleton-card__header"></div>
            <div class="skeleton-card__line"></div>
            <div class="skeleton-card__line skeleton-card__line--short"></div>
          </div>
        }
        <p class="assistente-offcanvas__loading-text font-monospace">BUSCANDO DICAS...</p>
      </div>
    }

    @case ('empty') {
      <div class="assistente-offcanvas__empty">
        <i class="bi bi-inbox" aria-hidden="true"></i>
        <p class="font-monospace">NENHUMA DICA DISPONÍVEL</p>
        <small>Não há dicas adicionais para este contexto.</small>
      </div>
    }

    @case ('error') {
      <div class="assistente-offcanvas__error">
        <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
        <p class="font-monospace">ERRO</p>
        <small>{{ error()?.message || 'Erro ao carregar dicas.' }}</small>
        @if (error()?.canRetry !== false) {
          <button
            type="button"
            class="assistente-offcanvas__retry-btn"
            (click)="retryRequested.emit()">
            <i class="bi bi-arrow-clockwise"></i>
            TENTAR NOVAMENTE
          </button>
        }
      </div>
    }

    @case ('success') {
      <div class="assistente-offcanvas__tips">
        @for (dica of dicas(); track dica.id) {
          <app-dica-card
            [dica]="dica"
            (feedbackSubmitted)="onDicaFeedback($event)"
          />
        }
      </div>
    }
  }
</div>

<div class="offcanvas-footer assistente-offcanvas__footer">
  <span class="assistente-offcanvas__status font-monospace">
    <i class="bi bi-cpu" aria-hidden="true"></i>
    @switch (state()) {
      @case ('loading') { PROCESSANDO }
      @case ('error') { ERRO }
      @default { READY }
    }
  </span>
  <span class="assistente-offcanvas__count font-monospace">
    {{ dicas().length }} DICAS
  </span>
</div>
```

### Additional Offcanvas Styles

```scss
// Add to assistente-dicas-offcanvas.scss

.assistente-offcanvas {
  // ... existing styles ...

  &__retry-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 1rem;
    padding: 0.5rem 1rem;
    background: transparent;
    border: 1px solid var(--accent-amber);
    border-radius: 2px;
    font-family: var(--bs-font-monospace);
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--accent-amber);
    cursor: pointer;
    transition: all 0.15s ease;

    &:hover {
      background: rgba(255, 160, 40, 0.1);
      box-shadow: 0 0 10px rgba(255, 160, 40, 0.2);
    }

    &:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px var(--amber-30);
    }

    i {
      font-size: 0.75rem;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 1.25rem;
    background: var(--table-header-bg);
    border-top: 1px solid var(--table-border-color);
  }

  &__count {
    font-size: 0.5625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    color: var(--terminal-text-muted);
  }
}
```

### Update WizardContainer to Handle Feedback

```typescript
// wizard-container.ts (additions)
import { DicaFeedbackEvent } from './components/dica-card/dica-card';

export class WizardContainerComponent {
  // ... existing code ...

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

    // Handle retry
    instance.retryRequested.subscribe(() => {
      this.onRetryLoadDicas();
    });

    // Handle feedback
    instance.feedbackSubmitted.subscribe((event: DicaFeedbackEvent) => {
      this.onDicaFeedback(event);
    });
  }

  onDicaFeedback(event: DicaFeedbackEvent): void {
    // For MVP, log the feedback
    // Persistence will be added in Slice 20
    console.log('[Assistente] Feedback received:', event);
  }
}
```

## Acceptance Criteria

- [ ] Feedback buttons appear on each tip card in offcanvas
- [ ] Clicking thumbs up highlights it with teal glow
- [ ] Clicking thumbs down highlights it with red glow
- [ ] Clicking same button again deselects it (toggle behavior)
- [ ] `feedbackSubmitted` event emits with `dicaId` and feedback type
- [ ] Feedback events bubble from `DicaCard` → `AssistenteDicasOffcanvas` → `WizardContainer`
- [ ] Terminal-style "ÚTIL?" label with monospace font
- [ ] Buttons have proper ARIA attributes (`aria-pressed`, `aria-label`)
- [ ] Visual feedback uses subtle glow effects
- [ ] Respects `prefers-reduced-motion`

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. Test behavior visible to users through DOM interactions and rendered output verification.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DicaCard, DicaFeedbackEvent } from './dica-card';
import { Dica } from '../../models/assistente.model';

describe('DicaCard - Feedback', () => {
  let fixture: ComponentFixture<DicaCard>;

  const mockDica: Dica = {
    id: 'test-001',
    tipo: 'sugestao',
    titulo: 'Test Tip',
    conteudo: 'Test content',
    relevancia: 0.9,
    camposRelacionados: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DicaCard],
    }).compileComponents();

    fixture = TestBed.createComponent(DicaCard);
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
  });

  it('displays feedback section with ÚTIL? label', () => {
    const label = fixture.nativeElement.querySelector('.dica-card__feedback-label');
    expect(label.textContent.trim()).toBe('ÚTIL?');
  });

  it('displays thumbs up and thumbs down buttons', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');

    expect(thumbsUp).toBeTruthy();
    expect(thumbsDown).toBeTruthy();
  });

  it('highlights thumbs up button with positive class when clicked', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click();
    fixture.detectChanges();

    expect(thumbsUp.classList.contains('dica-card__feedback-btn--positive')).toBe(true);
    expect(thumbsUp.classList.contains('dica-card__feedback-btn--active')).toBe(true);
    expect(thumbsUp.getAttribute('aria-pressed')).toBe('true');
  });

  it('highlights thumbs down button with negative class when clicked', () => {
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');
    thumbsDown.click();
    fixture.detectChanges();

    expect(thumbsDown.classList.contains('dica-card__feedback-btn--negative')).toBe(true);
    expect(thumbsDown.classList.contains('dica-card__feedback-btn--active')).toBe(true);
    expect(thumbsDown.getAttribute('aria-pressed')).toBe('true');
  });

  it('removes highlight when clicking same button again (toggle off)', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click(); // Select
    fixture.detectChanges();
    thumbsUp.click(); // Deselect
    fixture.detectChanges();

    expect(thumbsUp.classList.contains('dica-card__feedback-btn--positive')).toBe(false);
    expect(thumbsUp.getAttribute('aria-pressed')).toBe('false');
  });

  it('switches highlight when clicking different button', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');

    thumbsUp.click();
    fixture.detectChanges();
    thumbsDown.click();
    fixture.detectChanges();

    expect(thumbsUp.classList.contains('dica-card__feedback-btn--positive')).toBe(false);
    expect(thumbsDown.classList.contains('dica-card__feedback-btn--negative')).toBe(true);
  });

  it('emits positive feedback event when thumbs up clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.feedbackSubmitted, 'emit');
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');

    thumbsUp.click();

    expect(emitSpy).toHaveBeenCalledWith({
      dicaId: mockDica.id,
      feedback: 'positive',
    });
  });

  it('emits negative feedback event when thumbs down clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.feedbackSubmitted, 'emit');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');

    thumbsDown.click();

    expect(emitSpy).toHaveBeenCalledWith({
      dicaId: mockDica.id,
      feedback: 'negative',
    });
  });

  it('emits null feedback event when toggling off', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.feedbackSubmitted, 'emit');
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');

    thumbsUp.click(); // Select
    thumbsUp.click(); // Deselect

    expect(emitSpy).toHaveBeenLastCalledWith({
      dicaId: mockDica.id,
      feedback: null,
    });
  });
});

describe('AssistenteDicasOffcanvas - Feedback Propagation', () => {
  // Test that feedback events bubble from DicaCard through offcanvas
  // These tests require NgbActiveOffcanvas mock
});
```

### Manual Testing

1. Open offcanvas by clicking lightbulb
2. Locate feedback section on each tip card (ÚTIL? label)
3. Click thumbs up - verify teal highlight with glow
4. Click thumbs up again - verify deselect
5. Click thumbs down - verify red highlight with glow
6. Check console for feedback events
7. Verify terminal aesthetic (monospace, colors)
8. Test keyboard navigation (Tab, Enter)
9. Test with screen reader for ARIA labels

## Dependencies

- Slice 05: Dica Card Component

## Estimated Effort

Small - UI additions to existing component
