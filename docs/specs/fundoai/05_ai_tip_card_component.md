# Slice 05: Dica Card Component (Offcanvas Edition)

## Objective

Create a reusable component for displaying individual tips within the offcanvas panel, featuring Bloomberg terminal aesthetics with compact type indicators, markdown support, and source attribution.

## Scope

- Create `DicaCard` standalone component
- Compact type badges (REF, SUG, ALT, INF) with terminal-style typography
- Bloomberg terminal aesthetics (amber accents, subtle glow effects)
- Markdown rendering for content
- Source/reference display with monospace styling
- Integration with `AssistenteDicasOffcanvas`

## Implementation

> **Skill**: Use `/frontend-design` for implementing this slice. This skill creates distinctive, production-grade Angular components with high design quality aligned to the Bloomberg terminal aesthetic.

## Technical Details

### Component Location

```
apps/core-ledger-ui/src/app/features/cadastro/fundos/wizard/components/
└── dica-card/
    ├── dica-card.ts
    └── dica-card.scss
```

### Component Implementation

```typescript
// dica-card.ts
import {
  Component,
  ChangeDetectionStrategy,
  input,
  computed,
} from '@angular/core';
import { Dica, TipoDica } from '../../models/assistente.model';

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

  private readonly typeConfigs: Record<TipoDica, TypeConfig> = {
    referencia: { icon: 'bi-book', label: 'REF', colorVar: '--dica-referencia' },
    sugestao: { icon: 'bi-lightbulb', label: 'SUG', colorVar: '--dica-sugestao' },
    alerta: { icon: 'bi-exclamation-triangle', label: 'ALT', colorVar: '--dica-alerta' },
    informacao: { icon: 'bi-info-circle', label: 'INF', colorVar: '--dica-informacao' },
  };

  readonly typeConfig = computed(() =>
    this.typeConfigs[this.dica().tipo] || this.typeConfigs.informacao
  );

  /**
   * Simple markdown to HTML conversion
   * Handles: **bold**, *italic*, `code`, and line breaks
   */
  renderMarkdown(text: string): string {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }
}
```

### SCSS Styles (Bloomberg Terminal Aesthetic)

```scss
// dica-card.scss

// Terminal color palette for tip types
:host {
  --dica-referencia: var(--accent-indigo, #6366f1);
  --dica-sugestao: var(--accent-teal, #14b8a6);
  --dica-alerta: var(--accent-amber, #f59e0b);
  --dica-informacao: var(--accent-blue, #3b82f6);

  display: block;
}

.dica-card {
  position: relative;
  background: var(--card-bg, rgba(0, 0, 0, 0.4));
  border: 1px solid var(--amber-15, rgba(255, 160, 40, 0.15));
  border-left: 3px solid var(--dica-sugestao);
  border-radius: 2px;
  overflow: hidden;
  transition: all 0.2s ease;

  // Subtle terminal glow on hover
  &:hover {
    border-color: var(--amber-25, rgba(255, 160, 40, 0.25));
    box-shadow:
      0 0 0 1px var(--amber-10, rgba(255, 160, 40, 0.1)),
      inset 0 0 20px rgba(255, 160, 40, 0.02);
  }

  // Type-specific border colors
  &--referencia {
    border-left-color: var(--dica-referencia);

    .dica-card__type {
      color: var(--dica-referencia);
      background: rgba(99, 102, 241, 0.1);
    }
  }

  &--sugestao {
    border-left-color: var(--dica-sugestao);

    .dica-card__type {
      color: var(--dica-sugestao);
      background: rgba(20, 184, 166, 0.1);
    }
  }

  &--alerta {
    border-left-color: var(--dica-alerta);

    .dica-card__type {
      color: var(--dica-alerta);
      background: rgba(245, 158, 11, 0.1);
    }
  }

  &--informacao {
    border-left-color: var(--dica-informacao);

    .dica-card__type {
      color: var(--dica-informacao);
      background: rgba(59, 130, 246, 0.1);
    }
  }

  // Header with type badge
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--amber-10, rgba(255, 160, 40, 0.1));
  }

  &__type {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.125rem 0.5rem;
    border-radius: 2px;
    font-size: 0.5625rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;

    i {
      font-size: 0.625rem;
    }
  }

  &__relevance {
    display: flex;
    align-items: center;
    color: var(--accent-amber);
    font-size: 0.5rem;
    opacity: 0.8;

    i {
      font-size: 0.5rem;
    }
  }

  // Body content
  &__body {
    padding: 0.75rem;
  }

  &__title {
    margin: 0 0 0.5rem;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--terminal-text-primary, rgba(255, 255, 255, 0.95));
    line-height: 1.3;
  }

  &__content {
    font-size: 0.75rem;
    line-height: 1.5;
    color: var(--terminal-text-secondary, rgba(255, 255, 255, 0.7));

    strong {
      font-weight: 600;
      color: var(--terminal-text-primary);
    }

    em {
      font-style: italic;
      color: var(--accent-amber);
    }

    code {
      padding: 0.125rem 0.375rem;
      background: var(--amber-10, rgba(255, 160, 40, 0.1));
      border: 1px solid var(--amber-15);
      border-radius: 2px;
      font-family: var(--bs-font-monospace);
      font-size: 0.6875rem;
      color: var(--accent-amber);
    }
  }

  // Footer with source
  &__footer {
    padding: 0.5rem 0.75rem;
    background: var(--table-header-bg, rgba(0, 0, 0, 0.2));
    border-top: 1px solid var(--amber-10);
  }

  &__source {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    font-size: 0.625rem;
    color: var(--terminal-text-muted, rgba(255, 255, 255, 0.5));

    i {
      font-size: 0.625rem;
      opacity: 0.7;
    }
  }

  &__source-section {
    opacity: 0.7;
  }

  // Related fields
  &__fields {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    padding: 0.5rem 0.75rem;
    border-top: 1px solid var(--amber-10);
  }

  &__field-tag {
    padding: 0.125rem 0.375rem;
    background: var(--amber-6, rgba(255, 160, 40, 0.06));
    border: 1px solid var(--amber-10);
    border-radius: 2px;
    font-size: 0.5625rem;
    letter-spacing: 0.05em;
    color: var(--terminal-text-muted);
  }
}

// Reduced motion support
@media (prefers-reduced-motion: reduce) {
  .dica-card {
    transition: none;
  }
}
```

## Acceptance Criteria

- [ ] Component created as standalone with OnPush change detection
- [ ] Displays tip title and content with markdown rendering
- [ ] Shows compact type badge (REF, SUG, ALT, INF) with monospace font
- [ ] Type-specific left border and badge colors:
  - `referencia` → indigo (#6366f1)
  - `sugestao` → teal (#14b8a6)
  - `alerta` → amber (#f59e0b)
  - `informacao` → blue (#3b82f6)
- [ ] High-relevance indicator (star) for tips with relevancia >= 0.8
- [ ] Source/reference displayed in footer when available
- [ ] Related fields shown as terminal-style tags
- [ ] Uses Angular signals (`input.required`)
- [ ] Uses modern control flow (`@if`, `@for`)
- [ ] Bloomberg terminal aesthetic with amber accents
- [ ] Hover state with subtle glow effect
- [ ] Respects `prefers-reduced-motion`

## Test Plan

> **Testing Directive**: Follow `docs/testing/angular-ui-testing-directive.md` for all component tests. Test behavior visible to users through DOM interactions and rendered output verification.

### Unit Tests

```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DicaCard } from './dica-card';
import { Dica } from '../../models/assistente.model';

describe('DicaCard', () => {
  let fixture: ComponentFixture<DicaCard>;

  const mockDica: Dica = {
    id: 'test-001',
    tipo: 'sugestao',
    titulo: 'Prazo de Resgate',
    conteudo: 'O prazo de **conversão** deve ser em dias *úteis*.',
    fonte: {
      documento: 'CVM 175',
      secao: 'Art. 8',
      dataAtualizacao: '2026-01-01',
    },
    relevancia: 0.9,
    camposRelacionados: ['prazoResgate', 'diaUtil'],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DicaCard],
    }).compileComponents();

    fixture = TestBed.createComponent(DicaCard);
  });

  it('displays tip title in card body', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const title = fixture.nativeElement.querySelector('.dica-card__title');
    expect(title.textContent).toContain('Prazo de Resgate');
  });

  it('renders markdown bold as HTML strong element', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const content = fixture.nativeElement.querySelector('.dica-card__content');
    expect(content.innerHTML).toContain('<strong>conversão</strong>');
  });

  it('renders markdown italic as HTML em element', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const content = fixture.nativeElement.querySelector('.dica-card__content');
    expect(content.innerHTML).toContain('<em>úteis</em>');
  });

  it('displays compact type badge SUG for sugestao type', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.dica-card__type');
    expect(badge.textContent.trim()).toContain('SUG');
  });

  it('displays lightbulb icon for sugestao type', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const icon = fixture.nativeElement.querySelector('.dica-card__type i');
    expect(icon.classList.contains('bi-lightbulb')).toBe(true);
  });

  it('applies sugestao type class to card', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.dica-card');
    expect(card.classList.contains('dica-card--sugestao')).toBe(true);
  });

  it('displays compact type badge REF for referencia type', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, tipo: 'referencia' });
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.dica-card__type');
    expect(badge.textContent.trim()).toContain('REF');
  });

  it('displays compact type badge ALT for alerta type', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, tipo: 'alerta' });
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.dica-card__type');
    expect(badge.textContent.trim()).toContain('ALT');
  });

  it('displays compact type badge INF for informacao type', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, tipo: 'informacao' });
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.dica-card__type');
    expect(badge.textContent.trim()).toContain('INF');
  });

  it('shows high-relevance star when relevancia >= 0.8', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const star = fixture.nativeElement.querySelector('.dica-card__relevance');
    expect(star).toBeTruthy();
  });

  it('hides high-relevance star when relevancia < 0.8', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, relevancia: 0.5 });
    fixture.detectChanges();

    const star = fixture.nativeElement.querySelector('.dica-card__relevance');
    expect(star).toBeNull();
  });

  it('displays source document in footer', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const source = fixture.nativeElement.querySelector('.dica-card__source');
    expect(source.textContent).toContain('CVM 175');
    expect(source.textContent).toContain('Art. 8');
  });

  it('hides footer when fonte not available', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, fonte: undefined });
    fixture.detectChanges();

    const footer = fixture.nativeElement.querySelector('.dica-card__footer');
    expect(footer).toBeNull();
  });

  it('displays related fields as tags', () => {
    fixture.componentRef.setInput('dica', mockDica);
    fixture.detectChanges();

    const tags = fixture.nativeElement.querySelectorAll('.dica-card__field-tag');
    expect(tags.length).toBe(2);
    expect(tags[0].textContent).toContain('prazoResgate');
    expect(tags[1].textContent).toContain('diaUtil');
  });

  it('hides fields section when camposRelacionados empty', () => {
    fixture.componentRef.setInput('dica', { ...mockDica, camposRelacionados: [] });
    fixture.detectChanges();

    const fields = fixture.nativeElement.querySelector('.dica-card__fields');
    expect(fields).toBeNull();
  });
});
```

### Manual Testing

1. Open offcanvas with tips loaded
2. Verify each tip type displays correct badge (REF, SUG, ALT, INF)
3. Verify type-specific border colors
4. Verify markdown renders correctly (bold, italic, code)
5. Verify source section appears when fonte is provided
6. Verify high-relevance star appears for relevancia >= 0.8
7. Verify hover state with subtle glow effect
8. Verify terminal aesthetic (amber accents, monospace fonts)

## Dependencies

- Slice 01-04: Base wizard integration (already implemented)
- `000_component_rework.md`: Design specification

## Estimated Effort

Small - Single presentational component with terminal styling
