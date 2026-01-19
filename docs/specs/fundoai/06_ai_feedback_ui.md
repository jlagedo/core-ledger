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

### Unit Tests

```typescript
describe('DicaCardComponent - Feedback', () => {
  it('should emit positive feedback on thumbs up click', () => {
    spyOn(component.feedbackSubmitted, 'emit');
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click();
    expect(component.feedbackSubmitted.emit).toHaveBeenCalledWith({
      dicaId: mockDica.id,
      feedback: 'positive'
    });
  });

  it('should toggle off feedback when clicking same button', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click(); // Select
    thumbsUp.click(); // Deselect
    expect(component.currentFeedback()).toBeNull();
  });

  it('should apply active class when feedback given', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    thumbsUp.click();
    fixture.detectChanges();
    expect(thumbsUp.classList.contains('dica-card__feedback-btn--positive')).toBe(true);
  });

  it('should switch feedback when clicking other button', () => {
    const thumbsUp = fixture.nativeElement.querySelector('[aria-label="Útil"]');
    const thumbsDown = fixture.nativeElement.querySelector('[aria-label="Não útil"]');
    thumbsUp.click();
    thumbsDown.click();
    expect(component.currentFeedback()).toBe('negative');
  });
});

describe('AssistenteDicasPanelComponent - More Tips', () => {
  it('should show more tips button when temMaisDicas is true', () => {
    fixture.componentRef.setInput('temMaisDicas', true);
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('.assistente-panel__more button');
    expect(btn).toBeTruthy();
  });

  it('should emit maisDicasRequested when button clicked', () => {
    spyOn(component.maisDicasRequested, 'emit');
    fixture.componentRef.setInput('temMaisDicas', true);
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();
    const btn = fixture.nativeElement.querySelector('.assistente-panel__more button');
    btn.click();
    expect(component.maisDicasRequested.emit).toHaveBeenCalled();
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
