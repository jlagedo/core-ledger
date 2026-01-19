# Slice 05: Tip Card Component

## Objective

Create a reusable component for displaying individual tips with markdown support, type-based styling, and source attribution.

## Scope

- Create DicaCardComponent
- Visual styling based on tip type (referencia, sugestao, alerta, informacao)
- Markdown rendering for content
- Source/reference display
- Related fields indicator

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality.

## Technical Details

### Component Location

```
apps/core-ledger-ui/src/app/features/cadastros/fundos/wizard/components/
└── dica-card/
    ├── dica-card.component.ts
    ├── dica-card.component.html
    └── dica-card.component.scss
```

### Component Implementation

```typescript
// dica-card.component.ts
import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Dica, TipoDica } from '../../services/assistente.types';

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

  // Computed icon based on type
  icon = computed(() => {
    const iconMap: Record<TipoDica, string> = {
      referencia: 'bi-book',
      sugestao: 'bi-lightbulb',
      alerta: 'bi-exclamation-triangle',
      informacao: 'bi-info-circle'
    };
    return iconMap[this.dica().tipo] || 'bi-info-circle';
  });

  // Computed CSS class for type-based styling
  typeClass = computed(() => `dica-card--${this.dica().tipo}`);

  // Computed label for type
  typeLabel = computed(() => {
    const labelMap: Record<TipoDica, string> = {
      referencia: 'Referência',
      sugestao: 'Sugestão',
      alerta: 'Alerta',
      informacao: 'Informação'
    };
    return labelMap[this.dica().tipo] || 'Dica';
  });

  // Simple markdown to HTML conversion
  // For MVP, handle basic markdown: **bold**, *italic*, `code`
  renderMarkdown(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
}
```

### HTML Template

```html
<!-- dica-card.component.html -->
<article class="dica-card" [class]="typeClass()">
  <header class="dica-card__header">
    <span class="dica-card__type-badge">
      <i class="bi" [class]="icon()"></i>
      {{ typeLabel() }}
    </span>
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
      <div class="dica-card__source">
        <i class="bi bi-journal-text"></i>
        <span>
          {{ dica().fonte!.documento }}
          @if (dica().fonte!.secao) {
            <span class="dica-card__source-section">- {{ dica().fonte!.secao }}</span>
          }
        </span>
      </div>
      @if (dica().fonte!.dataAtualizacao) {
        <small class="dica-card__date">
          Atualizado: {{ dica().fonte!.dataAtualizacao }}
        </small>
      }
    </footer>
  }

  @if (dica().camposRelacionados.length > 0) {
    <div class="dica-card__related-fields">
      <small>Campos relacionados:</small>
      @for (campo of dica().camposRelacionados; track campo) {
        <span class="dica-card__field-tag">{{ campo }}</span>
      }
    </div>
  }
</article>
```

### SCSS Styles

```scss
// dica-card.component.scss

.dica-card {
  background-color: var(--bs-white);
  border-radius: 0.5rem;
  border-left: 4px solid var(--bs-primary);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 0.75rem;
  overflow: hidden;

  // Type-based border colors
  &--referencia {
    border-left-color: var(--bs-info);

    .dica-card__type-badge {
      background-color: rgba(var(--bs-info-rgb), 0.1);
      color: var(--bs-info);
    }
  }

  &--sugestao {
    border-left-color: var(--bs-success);

    .dica-card__type-badge {
      background-color: rgba(var(--bs-success-rgb), 0.1);
      color: var(--bs-success);
    }
  }

  &--alerta {
    border-left-color: var(--bs-warning);

    .dica-card__type-badge {
      background-color: rgba(var(--bs-warning-rgb), 0.1);
      color: var(--bs-warning);
    }
  }

  &--informacao {
    border-left-color: var(--bs-primary);

    .dica-card__type-badge {
      background-color: rgba(var(--bs-primary-rgb), 0.1);
      color: var(--bs-primary);
    }
  }

  &__header {
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--bs-border-color-translucent);
  }

  &__type-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    font-size: 0.75rem;
    font-weight: 500;

    i {
      font-size: 0.875rem;
    }
  }

  &__body {
    padding: 0.75rem;
  }

  &__title {
    font-size: 0.9375rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
    color: var(--bs-heading-color);
  }

  &__content {
    font-size: 0.875rem;
    line-height: 1.5;
    color: var(--bs-body-color);

    strong {
      font-weight: 600;
      color: var(--bs-heading-color);
    }

    code {
      background-color: var(--bs-gray-100);
      padding: 0.125rem 0.25rem;
      border-radius: 0.25rem;
      font-size: 0.8125rem;
    }
  }

  &__footer {
    padding: 0.5rem 0.75rem;
    background-color: var(--bs-gray-50);
    border-top: 1px solid var(--bs-border-color-translucent);
  }

  &__source {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.75rem;
    color: var(--bs-secondary);

    i {
      opacity: 0.7;
    }
  }

  &__source-section {
    opacity: 0.8;
  }

  &__date {
    display: block;
    margin-top: 0.25rem;
    font-size: 0.6875rem;
    color: var(--bs-secondary);
    opacity: 0.8;
  }

  &__related-fields {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    padding: 0.5rem 0.75rem;
    border-top: 1px solid var(--bs-border-color-translucent);
    background-color: var(--bs-gray-50);

    small {
      font-size: 0.6875rem;
      color: var(--bs-secondary);
    }
  }

  &__field-tag {
    display: inline-block;
    padding: 0.125rem 0.375rem;
    background-color: var(--bs-gray-200);
    border-radius: 0.25rem;
    font-size: 0.6875rem;
    font-family: var(--bs-font-monospace);
    color: var(--bs-secondary);
  }
}
```

## Acceptance Criteria

- [ ] Component created with standalone configuration
- [ ] Displays tip title and content
- [ ] Renders basic markdown (bold, italic, code)
- [ ] Shows type badge with appropriate icon
- [ ] Different border colors for each type
- [ ] Displays source/reference when available
- [ ] Displays update date when available
- [ ] Shows related fields as tags
- [ ] Uses Angular signals (input.required)
- [ ] Uses modern control flow (@if, @for)
- [ ] Follows project design system patterns

## Test Plan

### Unit Tests

```typescript
describe('DicaCardComponent', () => {
  let component: DicaCardComponent;
  let fixture: ComponentFixture<DicaCardComponent>;

  const mockDica: Dica = {
    id: 'test-001',
    tipo: 'sugestao',
    titulo: 'Test Tip',
    conteudo: 'This is **bold** and *italic* text.',
    fonte: {
      documento: 'Test Document',
      secao: 'Section 1',
      dataAtualizacao: '2026-01-01'
    },
    relevancia: 0.9,
    camposRelacionados: ['campo1', 'campo2']
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DicaCardComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(DicaCardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display title', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    const title = fixture.nativeElement.querySelector('.dica-card__title');
    expect(title.textContent).toContain('Test Tip');
  });

  it('should render markdown bold', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    const content = fixture.nativeElement.querySelector('.dica-card__content');
    expect(content.innerHTML).toContain('<strong>bold</strong>');
  });

  it('should display source when available', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    const source = fixture.nativeElement.querySelector('.dica-card__source');
    expect(source.textContent).toContain('Test Document');
  });

  it('should hide source when not available', () => {
    const dicaWithoutSource = { ...mockDica, fonte: undefined };
    fixture.componentRef.setInput('dica', dicaWithoutSource);
    fixture.detectChanges();
    const source = fixture.nativeElement.querySelector('.dica-card__source');
    expect(source).toBeNull();
  });

  it('should show related fields', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    const tags = fixture.nativeElement.querySelectorAll('.dica-card__field-tag');
    expect(tags.length).toBe(2);
  });

  it('should apply correct type class', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.dica-card');
    expect(card.classList.contains('dica-card--sugestao')).toBe(true);
  });

  it('should show correct icon for type', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();
    expect(component.icon()).toBe('bi-lightbulb');
  });
});
```

### Manual Testing

1. Render card with tipo='referencia' - verify blue styling
2. Render card with tipo='sugestao' - verify green styling
3. Render card with tipo='alerta' - verify yellow styling
4. Render card with tipo='informacao' - verify primary styling
5. Verify markdown renders correctly (bold, italic)
6. Verify source section appears when fonte is provided
7. Verify related fields appear as tags

## Dependencies

- Slice 01: Tips Panel Skeleton
- Slice 02: Tips Panel States

## Estimated Effort

Small - Single presentational component with styling
