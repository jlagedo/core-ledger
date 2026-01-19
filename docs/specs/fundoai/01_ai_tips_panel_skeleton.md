# Slice 01: Tips Panel Skeleton

## Objective

Create the basic sidebar component structure for displaying tips during the fund registration wizard.

## Scope

- Create a new Angular component `AssistenteDicasPanelComponent`
- Basic layout structure with header and content area
- Collapsible behavior (expand/collapse)
- Responsive design (mobile-friendly)

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### Component Location

```
apps/core-ledger-ui/src/app/features/cadastros/fundos/wizard/components/
└── assistente-dicas-panel/
    ├── assistente-dicas-panel.component.ts
    ├── assistente-dicas-panel.component.html
    └── assistente-dicas-panel.component.scss
```

### Component Structure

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
  // Signal for panel expanded state
  expanded = signal(true);

  // Input for panel title
  titulo = input<string>('Assistente de Melhores Práticas');

  // Toggle panel visibility
  togglePanel(): void {
    this.expanded.update(v => !v);
  }
}
```

### HTML Template

```html
<aside class="assistente-panel" [class.collapsed]="!expanded()">
  <header class="assistente-panel__header">
    <div class="assistente-panel__title">
      <i class="bi bi-lightbulb"></i>
      <span>{{ titulo() }}</span>
    </div>
    <button
      type="button"
      class="btn btn-link assistente-panel__toggle"
      (click)="togglePanel()"
      [attr.aria-expanded]="expanded()"
      aria-label="Toggle tips panel">
      <i class="bi" [class.bi-chevron-right]="!expanded()" [class.bi-chevron-left]="expanded()"></i>
    </button>
  </header>

  @if (expanded()) {
    <div class="assistente-panel__content">
      <ng-content></ng-content>
    </div>
  }
</aside>

<!-- Floating button when collapsed (mobile) -->
@if (!expanded()) {
  <button
    type="button"
    class="assistente-panel__fab d-md-none"
    (click)="togglePanel()"
    aria-label="Open tips panel">
    <i class="bi bi-lightbulb"></i>
  </button>
}
```

### SCSS Styles

```scss
.assistente-panel {
  display: flex;
  flex-direction: column;
  width: 320px;
  height: 100%;
  background-color: var(--bs-light);
  border-left: 1px solid var(--bs-border-color);
  transition: width 0.3s ease;

  &.collapsed {
    width: 48px;

    .assistente-panel__title span {
      display: none;
    }
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem;
    border-bottom: 1px solid var(--bs-border-color);
    background-color: var(--bs-white);
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 600;
    color: var(--bs-primary);

    i {
      font-size: 1.25rem;
    }
  }

  &__toggle {
    padding: 0.25rem;
    color: var(--bs-secondary);

    &:hover {
      color: var(--bs-primary);
    }
  }

  &__content {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
  }

  &__fab {
    position: fixed;
    bottom: 1rem;
    right: 1rem;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background-color: var(--bs-primary);
    color: white;
    border: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 1000;

    &:hover {
      background-color: var(--bs-primary-dark);
    }

    i {
      font-size: 1.5rem;
    }
  }
}

// Responsive adjustments
@media (max-width: 768px) {
  .assistente-panel {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 1050;
    width: 100%;
    max-width: 320px;

    &.collapsed {
      display: none;
    }
  }
}
```

## Acceptance Criteria

- [ ] Component created with standalone configuration
- [ ] Panel expands and collapses correctly
- [ ] Header displays title with lightbulb icon
- [ ] Uses Angular signals for state management
- [ ] Uses modern control flow (@if)
- [ ] Responsive on mobile devices
- [ ] Floating button appears when collapsed on mobile
- [ ] SCSS follows project design system patterns

## Test Plan

### Unit Tests

```typescript
describe('AssistenteDicasPanelComponent', () => {
  it('should create', () => {
    // Component instantiation test
  });

  it('should start expanded by default', () => {
    // Verify expanded signal is true initially
  });

  it('should toggle expanded state', () => {
    // Click toggle, verify state changes
  });

  it('should hide content when collapsed', () => {
    // Verify content area is not rendered when collapsed
  });

  it('should accept custom title', () => {
    // Verify titulo input works
  });
});
```

### Manual Testing

1. Navigate to any wizard step
2. Verify panel appears on the right side
3. Click toggle button - panel should collapse
4. Click toggle again - panel should expand
5. On mobile viewport:
   - Collapse panel
   - Verify floating button appears
   - Click floating button to reopen

## Dependencies

- None (first slice)

## Estimated Effort

Small - Single component with basic functionality
