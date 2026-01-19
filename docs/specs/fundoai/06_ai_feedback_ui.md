# Slice 06: Feedback UI

## Objective

Add feedback buttons (thumbs up/down) to tip cards, allowing users to indicate whether a tip was helpful. This slice implements only the UI; persistence comes later.

## Scope

- Add feedback buttons to DicaCardComponent
- Track feedback state (none, positive, negative)
- Visual feedback when button clicked
- Emit feedback events for parent handling
- "More tips" button in panel

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### Updated DicaCardComponent

```typescript
// dica-card.component.ts (updated)
import { Component, ChangeDetectionStrategy, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Dica, TipoDica } from '../../services/assistente.types';

export type FeedbackType = 'positive' | 'negative' | null;

export interface DicaFeedbackEvent {
  dicaId: string;
  feedback: FeedbackType;
}

@Component({
  selector: 'app-dica-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dica-card.component.html',
  styleUrl: './dica-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DicaCardComponent {
  dica = input.required<Dica>();

  // Output for feedback events
  feedbackSubmitted = output<DicaFeedbackEvent>();

  // Local feedback state
  currentFeedback = signal<FeedbackType>(null);

  // Existing computed properties...
  icon = computed(() => { /* ... */ });
  typeClass = computed(() => { /* ... */ });
  typeLabel = computed(() => { /* ... */ });

  onFeedback(type: 'positive' | 'negative'): void {
    // Toggle off if clicking same button
    const newFeedback = this.currentFeedback() === type ? null : type;
    this.currentFeedback.set(newFeedback);

    this.feedbackSubmitted.emit({
      dicaId: this.dica().id,
      feedback: newFeedback
    });
  }

  renderMarkdown(text: string): string {
    // ... existing implementation
  }
}
```

### Updated HTML Template

```html
<!-- dica-card.component.html (updated) -->
<article class="dica-card" [class]="typeClass()">
  <header class="dica-card__header">
    <!-- ... existing header ... -->
  </header>

  <div class="dica-card__body">
    <!-- ... existing body ... -->
  </div>

  @if (dica().fonte) {
    <footer class="dica-card__footer">
      <!-- ... existing footer ... -->
    </footer>
  }

  <!-- Feedback section -->
  <div class="dica-card__feedback">
    <span class="dica-card__feedback-label">Esta dica foi útil?</span>
    <div class="dica-card__feedback-buttons">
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
    <div class="dica-card__related-fields">
      <!-- ... existing related fields ... -->
    </div>
  }
</article>
```

### Additional SCSS

```scss
// Add to dica-card.component.scss

.dica-card {
  // ... existing styles ...

  &__feedback {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    border-top: 1px solid var(--bs-border-color-translucent);
  }

  &__feedback-label {
    font-size: 0.75rem;
    color: var(--bs-secondary);
  }

  &__feedback-buttons {
    display: flex;
    gap: 0.5rem;
  }

  &__feedback-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid var(--bs-border-color);
    border-radius: 0.375rem;
    background-color: transparent;
    color: var(--bs-secondary);
    cursor: pointer;
    transition: all 0.15s ease;

    &:hover {
      background-color: var(--bs-gray-100);
      color: var(--bs-body-color);
    }

    &:focus-visible {
      outline: 2px solid var(--bs-primary);
      outline-offset: 2px;
    }

    i {
      font-size: 1rem;
    }

    // Active states
    &--active {
      border-color: transparent;
    }

    &--positive {
      background-color: rgba(var(--bs-success-rgb), 0.15);
      color: var(--bs-success);

      &:hover {
        background-color: rgba(var(--bs-success-rgb), 0.25);
      }
    }

    &--negative {
      background-color: rgba(var(--bs-danger-rgb), 0.15);
      color: var(--bs-danger);

      &:hover {
        background-color: rgba(var(--bs-danger-rgb), 0.25);
      }
    }
  }
}
```

### "More Tips" Button in Panel

Update the panel to include a "more tips" button:

```typescript
// assistente-dicas-panel.component.ts (additions)
export class AssistenteDicasPanelComponent {
  // ... existing code ...

  // Input for showing more tips button
  temMaisDicas = input<boolean>(false);

  // Output for requesting more tips
  maisDicasRequested = output<void>();

  onMaisDicas(): void {
    this.maisDicasRequested.emit();
  }
}
```

```html
<!-- Add to assistente-dicas-panel.component.html -->
@if (expanded() && state() === 'success') {
  <div class="assistente-panel__content">
    <ng-content></ng-content>

    @if (temMaisDicas()) {
      <div class="assistente-panel__more">
        <button
          type="button"
          class="btn btn-link btn-sm"
          (click)="onMaisDicas()">
          <i class="bi bi-arrow-clockwise"></i>
          Carregar mais dicas
        </button>
      </div>
    }
  </div>
}
```

```scss
// Add to assistente-dicas-panel.component.scss
.assistente-panel {
  &__more {
    display: flex;
    justify-content: center;
    padding: 0.75rem;
    border-top: 1px dashed var(--bs-border-color);
    margin-top: 0.5rem;

    .btn {
      color: var(--bs-secondary);

      &:hover {
        color: var(--bs-primary);
      }
    }
  }
}
```

### Update Wizard Container to Handle Feedback

```typescript
// wizard-container.component.ts (additions)
import { DicaFeedbackEvent } from '../components/dica-card/dica-card.component';

export class WizardContainerComponent {
  // ... existing code ...

  onDicaFeedback(event: DicaFeedbackEvent): void {
    // For MVP, just log the feedback
    // Persistence will be added in Slice 20
    console.log('Feedback received:', event);
  }

  onMaisDicasRequested(): void {
    // For MVP, just log the request
    // Backend integration in later slice
    console.log('More tips requested for step:', this.currentStepId());
  }
}
```

```html
<!-- wizard-container.component.html (update) -->
<app-assistente-dicas-panel
  [state]="assistenteState()"
  [error]="assistenteError()"
  [temMaisDicas]="temMaisDicas()"
  (retryRequested)="onRetryLoadDicas()"
  (maisDicasRequested)="onMaisDicasRequested()">

  @for (dica of dicas(); track dica.id) {
    <app-dica-card
      [dica]="dica"
      (feedbackSubmitted)="onDicaFeedback($event)" />
  }

</app-assistente-dicas-panel>
```

## Acceptance Criteria

- [ ] Feedback buttons appear on each tip card
- [ ] Clicking thumbs up highlights it green
- [ ] Clicking thumbs down highlights it red
- [ ] Clicking same button again deselects it (toggle behavior)
- [ ] feedbackSubmitted event emits with dicaId and feedback type
- [ ] "More tips" button appears when temMaisDicas is true
- [ ] maisDicasRequested event emits when clicked
- [ ] Buttons have proper ARIA attributes
- [ ] Visual feedback is smooth (transitions)

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. Test behavior visible to users through DOM interactions and rendered output verification.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DicaCardComponent } from './dica-card.component';
import { AssistenteDicasPanelComponent } from '../assistente-dicas-panel/assistente-dicas-panel.component';
import { Dica } from '../../services/assistente.types';

describe('DicaCardComponent - Feedback', () => {
  let fixture: ComponentFixture<DicaCardComponent>;

  const mockDica: Dica = {
    id: 'test-001',
    tipo: 'sugestao',
    titulo: 'Test Tip',
    conteudo: 'Test content',
    relevancia: 0.9,
    camposRelacionados: []
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DicaCardComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DicaCardComponent);
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
  });

  it('displays feedback section with thumbs up and down buttons', () => {
    const feedbackSection = fixture.nativeElement.querySelector('.dica-card__feedback');
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');

    expect(feedbackSection).toBeTruthy();
    expect(feedbackSection.textContent).toContain('Esta dica foi útil?');
    expect(thumbsUp).toBeTruthy();
    expect(thumbsDown).toBeTruthy();
  });

  it('highlights thumbs up button green when clicked', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click();
    fixture.detectChanges();

    expect(thumbsUp.classList.contains('dica-card__feedback-btn--positive')).toBe(true);
    expect(thumbsUp.classList.contains('dica-card__feedback-btn--active')).toBe(true);
    expect(thumbsUp.getAttribute('aria-pressed')).toBe('true');
  });

  it('highlights thumbs down button red when clicked', () => {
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
      feedback: 'positive'
    });
  });

  it('emits negative feedback event when thumbs down clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.feedbackSubmitted, 'emit');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');

    thumbsDown.click();

    expect(emitSpy).toHaveBeenCalledWith({
      dicaId: mockDica.id,
      feedback: 'negative'
    });
  });

  it('emits null feedback event when toggling off', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.feedbackSubmitted, 'emit');
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');

    thumbsUp.click(); // Select
    thumbsUp.click(); // Deselect

    expect(emitSpy).toHaveBeenLastCalledWith({
      dicaId: mockDica.id,
      feedback: null
    });
  });
});

describe('AssistenteDicasPanelComponent - More Tips', () => {
  let fixture: ComponentFixture<AssistenteDicasPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistenteDicasPanelComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(AssistenteDicasPanelComponent);
  });

  it('displays more tips button when temMaisDicas is true', () => {
    fixture.componentRef.setInput('temMaisDicas', true);
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();

    const moreSection = fixture.nativeElement.querySelector('.assistente-panel__more');
    const btn = moreSection.querySelector('button');

    expect(moreSection).toBeTruthy();
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain('Carregar mais dicas');
  });

  it('hides more tips button when temMaisDicas is false', () => {
    fixture.componentRef.setInput('temMaisDicas', false);
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();

    const moreSection = fixture.nativeElement.querySelector('.assistente-panel__more');
    expect(moreSection).toBeNull();
  });

  it('emits maisDicasRequested event when more tips button clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.maisDicasRequested, 'emit');
    fixture.componentRef.setInput('temMaisDicas', true);
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('.assistente-panel__more button');
    btn.click();

    expect(emitSpy).toHaveBeenCalled();
  });

  it('hides more tips button when panel is in loading state', () => {
    fixture.componentRef.setInput('temMaisDicas', true);
    fixture.componentRef.setInput('state', 'loading');
    fixture.detectChanges();

    const moreSection = fixture.nativeElement.querySelector('.assistente-panel__more');
    expect(moreSection).toBeNull();
  });
});
```

### Manual Testing

1. View a tip card
2. Click thumbs up - verify green highlight
3. Click thumbs up again - verify deselect
4. Click thumbs down - verify red highlight
5. Check console for feedback events
6. Verify "More tips" button appears when temMaisDicas=true
7. Click "More tips" - check console for event

## Dependencies

- Slice 05: Tip Card Component

## Estimated Effort

Small - UI additions to existing components
