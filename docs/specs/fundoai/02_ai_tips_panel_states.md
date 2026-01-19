# Slice 02: Tips Panel States

## Objective

Add state management (loading, empty, error) to the tips panel with appropriate visual feedback.

## Scope

- Add loading skeleton animation
- Add empty state message
- Add error state with retry button
- State transitions with animations

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### State Type Definition

```typescript
// assistente.types.ts
export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

export interface AssistentePanelError {
  message: string;
  canRetry: boolean;
}
```

### Updated Component

```typescript
@Component({
  selector: 'app-assistente-dicas-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './assistente-dicas-panel.component.html',
  styleUrl: './assistente-dicas-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssistenteDicasPanelComponent {
  // Existing signals
  expanded = signal(true);
  titulo = input<string>('Assistente de Melhores Práticas');

  // New state signals
  state = input<AssistentePanelState>('success');
  error = input<AssistentePanelError | null>(null);

  // Output for retry action
  retryRequested = output<void>();

  togglePanel(): void {
    this.expanded.update(v => !v);
  }

  onRetry(): void {
    this.retryRequested.emit();
  }
}
```

### Updated HTML Template

```html
<aside class="assistente-panel" [class.collapsed]="!expanded()">
  <header class="assistente-panel__header">
    <!-- ... header content from slice 01 ... -->
  </header>

  @if (expanded()) {
    <div class="assistente-panel__content">
      @switch (state()) {
        @case ('loading') {
          <div class="assistente-panel__loading">
            <div class="assistente-panel__skeleton">
              <div class="skeleton-card">
                <div class="skeleton-line skeleton-line--title"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line skeleton-line--short"></div>
              </div>
              <div class="skeleton-card">
                <div class="skeleton-line skeleton-line--title"></div>
                <div class="skeleton-line"></div>
                <div class="skeleton-line skeleton-line--short"></div>
              </div>
            </div>
            <p class="assistente-panel__loading-text">Buscando dicas...</p>
          </div>
        }

        @case ('empty') {
          <div class="assistente-panel__empty">
            <i class="bi bi-inbox"></i>
            <p>Nenhuma dica adicional para este contexto.</p>
          </div>
        }

        @case ('error') {
          <div class="assistente-panel__error">
            <i class="bi bi-exclamation-triangle"></i>
            <p>{{ error()?.message || 'Erro ao carregar dicas.' }}</p>
            @if (error()?.canRetry !== false) {
              <button
                type="button"
                class="btn btn-outline-primary btn-sm"
                (click)="onRetry()">
                <i class="bi bi-arrow-clockwise"></i>
                Tentar novamente
              </button>
            }
          </div>
        }

        @case ('success') {
          <ng-content></ng-content>
        }
      }
    </div>
  }
</aside>
```

### Additional SCSS

```scss
// Add to existing assistente-dicas-panel.component.scss

.assistente-panel {
  // ... existing styles ...

  &__loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 1rem;
  }

  &__loading-text {
    margin-top: 1rem;
    color: var(--bs-secondary);
    font-size: 0.875rem;
  }

  &__skeleton {
    width: 100%;
  }

  &__empty,
  &__error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem 1rem;
    text-align: center;
    color: var(--bs-secondary);

    i {
      font-size: 2.5rem;
      margin-bottom: 1rem;
      opacity: 0.5;
    }

    p {
      margin-bottom: 1rem;
    }
  }

  &__error {
    i {
      color: var(--bs-warning);
    }
  }
}

// Skeleton animation
.skeleton-card {
  background-color: var(--bs-white);
  border-radius: 0.5rem;
  padding: 1rem;
  margin-bottom: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.skeleton-line {
  height: 0.875rem;
  background: linear-gradient(
    90deg,
    var(--bs-gray-200) 25%,
    var(--bs-gray-100) 50%,
    var(--bs-gray-200) 75%
  );
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s infinite;
  border-radius: 0.25rem;
  margin-bottom: 0.5rem;

  &--title {
    width: 60%;
    height: 1rem;
    margin-bottom: 0.75rem;
  }

  &--short {
    width: 40%;
  }

  &:last-child {
    margin-bottom: 0;
  }
}

@keyframes skeleton-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
```

## Acceptance Criteria

- [ ] Loading state shows skeleton animation
- [ ] Loading state shows "Buscando dicas..." text
- [ ] Empty state shows inbox icon and message
- [ ] Error state shows warning icon and message
- [ ] Error state shows retry button when canRetry is true
- [ ] Retry button emits retryRequested event
- [ ] Uses @switch for state handling
- [ ] Smooth animations for skeleton loading

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. Test behavior visible to users through DOM interactions and rendered output verification.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { AssistenteDicasPanelComponent } from './assistente-dicas-panel.component';

describe('AssistenteDicasPanelComponent - States', () => {
  let fixture: ComponentFixture<AssistenteDicasPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AssistenteDicasPanelComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AssistenteDicasPanelComponent);
  });

  it('displays loading skeleton with animation when state is loading', () => {
    fixture.componentRef.setInput('state', 'loading');
    fixture.detectChanges();

    const skeleton = fixture.nativeElement.querySelector('.assistente-panel__skeleton');
    const loadingText = fixture.nativeElement.querySelector('.assistente-panel__loading-text');
    const skeletonCards = fixture.nativeElement.querySelectorAll('.skeleton-card');

    expect(skeleton).toBeTruthy();
    expect(loadingText.textContent).toContain('Buscando dicas...');
    expect(skeletonCards.length).toBeGreaterThan(0);
  });

  it('displays empty state message with icon when no tips available', () => {
    fixture.componentRef.setInput('state', 'empty');
    fixture.detectChanges();

    const emptyContainer = fixture.nativeElement.querySelector('.assistente-panel__empty');
    const icon = emptyContainer.querySelector('i.bi-inbox');
    const message = emptyContainer.querySelector('p');

    expect(emptyContainer).toBeTruthy();
    expect(icon).toBeTruthy();
    expect(message.textContent).toContain('Nenhuma dica adicional para este contexto');
  });

  it('displays error message with retry button when fetch fails', () => {
    fixture.componentRef.setInput('state', 'error');
    fixture.componentRef.setInput('error', { message: 'Erro ao carregar dicas.', canRetry: true });
    fixture.detectChanges();

    const errorContainer = fixture.nativeElement.querySelector('.assistente-panel__error');
    const icon = errorContainer.querySelector('i.bi-exclamation-triangle');
    const message = errorContainer.querySelector('p');
    const retryBtn = errorContainer.querySelector('button');

    expect(errorContainer).toBeTruthy();
    expect(icon).toBeTruthy();
    expect(message.textContent).toContain('Erro ao carregar dicas.');
    expect(retryBtn).toBeTruthy();
    expect(retryBtn.textContent).toContain('Tentar novamente');
  });

  it('displays custom error message from error input', () => {
    fixture.componentRef.setInput('state', 'error');
    fixture.componentRef.setInput('error', { message: 'Falha na conexão', canRetry: true });
    fixture.detectChanges();

    const message = fixture.nativeElement.querySelector('.assistente-panel__error p');
    expect(message.textContent).toContain('Falha na conexão');
  });

  it('emits retryRequested event when retry button clicked', () => {
    const emitSpy = vi.spyOn(fixture.componentInstance.retryRequested, 'emit');
    fixture.componentRef.setInput('state', 'error');
    fixture.componentRef.setInput('error', { message: 'Error', canRetry: true });
    fixture.detectChanges();

    const retryBtn = fixture.nativeElement.querySelector('.assistente-panel__error button');
    retryBtn.click();

    expect(emitSpy).toHaveBeenCalled();
  });

  it('hides retry button when error canRetry is false', () => {
    fixture.componentRef.setInput('state', 'error');
    fixture.componentRef.setInput('error', { message: 'Permanent error', canRetry: false });
    fixture.detectChanges();

    const retryBtn = fixture.nativeElement.querySelector('.assistente-panel__error button');
    expect(retryBtn).toBeNull();
  });

  it('displays projected content when state is success', () => {
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();

    const content = fixture.nativeElement.querySelector('.assistente-panel__content');
    expect(content).toBeTruthy();
  });

  it('hides content area when panel is collapsed regardless of state', () => {
    fixture.componentRef.setInput('state', 'success');
    fixture.detectChanges();

    const toggleBtn = fixture.nativeElement.querySelector('.assistente-panel__toggle');
    toggleBtn.click();
    fixture.detectChanges();

    const content = fixture.nativeElement.querySelector('.assistente-panel__content');
    expect(content).toBeNull();
  });
});
```

### Manual Testing

1. Force loading state - verify skeleton appears with animation
2. Force empty state - verify empty message appears
3. Force error state - verify error message and retry button
4. Click retry - verify event is emitted (console.log in parent)
5. Force success state - verify content area shows projected content

## Dependencies

- Slice 01: Tips Panel Skeleton

## Estimated Effort

Small - State variations and CSS animations
