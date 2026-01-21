/**
 * DicaCard Component Tests
 *
 * Tests for the Dica Card component that displays tips with:
 * - Type-specific badges, icons, and colors
 * - Relevance indicator (star) for high-relevance tips
 * - Source information in footer
 * - Markdown rendering in content
 * - Feedback UI (Slice 06) with thumbs up/down buttons
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DicaCard } from './dica-card';
import type { Dica, TipoDica } from '../../models/assistente.model';

describe('DicaCard', () => {
  let component: DicaCard;
  let fixture: ComponentFixture<DicaCard>;
  let compiled: HTMLElement;

  /**
   * Helper to create a test dica with sensible defaults
   */
  function createDica(overrides: Partial<Dica> = {}): Dica {
    return {
      id: 'test-id',
      tipo: 'referencia',
      titulo: 'Test Title',
      conteudo: 'Test content',
      relevancia: 0.5,
      camposRelacionados: [],
      ...overrides,
    };
  }

  /**
   * Helper to update the component input and detect changes
   */
  function setDica(dica: Dica): void {
    fixture.componentRef.setInput('dica', dica);
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DicaCard],
    });

    fixture = TestBed.createComponent(DicaCard);
    component = fixture.componentInstance;
    compiled = fixture.nativeElement;
  });

  // ============================================================
  // TYPE-SPECIFIC BADGES AND ICONS
  // ============================================================

  describe('Type-specific badges and icons', () => {
    const typeTestCases: Array<{
      tipo: TipoDica;
      expectedBadge: string;
      expectedIcon: string;
    }> = [
      { tipo: 'referencia', expectedBadge: 'REF', expectedIcon: 'bi-book' },
      { tipo: 'sugestao', expectedBadge: 'SUG', expectedIcon: 'bi-lightbulb' },
      { tipo: 'alerta', expectedBadge: 'ALT', expectedIcon: 'bi-exclamation-triangle' },
      { tipo: 'informacao', expectedBadge: 'INF', expectedIcon: 'bi-info-circle' },
    ];

    typeTestCases.forEach(({ tipo, expectedBadge, expectedIcon }) => {
      describe(`tipo: ${tipo}`, () => {
        beforeEach(() => {
          setDica(createDica({ tipo }));
        });

        it(`should display "${expectedBadge}" badge`, () => {
          const badge = compiled.querySelector('.dica-card__type');
          expect(badge?.textContent?.trim()).toContain(expectedBadge);
        });

        it(`should display "${expectedIcon}" icon`, () => {
          const icon = compiled.querySelector(`.dica-card__type .${expectedIcon}`);
          expect(icon).toBeDefined();
          expect(icon).not.toBeNull();
        });

        it('should apply correct CSS class to card', () => {
          const card = compiled.querySelector('.dica-card');
          expect(card?.classList.contains(`dica-card--${tipo}`)).toBe(true);
        });
      });
    });
  });

  // ============================================================
  // RELEVANCE INDICATOR (STAR)
  // ============================================================

  describe('Relevance indicator', () => {
    it('should display star icon when relevancia >= 0.8', () => {
      setDica(createDica({ relevancia: 0.8 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).toBeDefined();
      expect(star).not.toBeNull();
    });

    it('should display star icon when relevancia > 0.8', () => {
      setDica(createDica({ relevancia: 0.95 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).toBeDefined();
      expect(star).not.toBeNull();
    });

    it('should NOT display star icon when relevancia = 0.79', () => {
      setDica(createDica({ relevancia: 0.79 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).toBeNull();
    });

    it('should NOT display star icon when relevancia < 0.8', () => {
      setDica(createDica({ relevancia: 0.5 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).toBeNull();
    });
  });

  // ============================================================
  // SOURCE FOOTER
  // ============================================================

  describe('Source footer', () => {
    it('should display footer when fonte is defined', () => {
      setDica(
        createDica({
          fonte: {
            documento: 'CVM 175',
            dataAtualizacao: '2024-01-01',
          },
        })
      );

      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer).toBeDefined();
      expect(footer).not.toBeNull();
    });

    it('should NOT display footer when fonte is undefined', () => {
      setDica(createDica({ fonte: undefined }));

      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer).toBeNull();
    });

    it('should display documento in footer', () => {
      setDica(
        createDica({
          fonte: {
            documento: 'CVM 175',
            dataAtualizacao: '2024-01-01',
          },
        })
      );

      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer?.textContent).toContain('CVM 175');
    });

    it('should display secao with separator when secao is defined', () => {
      setDica(
        createDica({
          fonte: {
            documento: 'CVM 175',
            secao: 'Art. 45',
            dataAtualizacao: '2024-01-01',
          },
        })
      );

      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer?.textContent).toContain('•');
      expect(footer?.textContent).toContain('Art. 45');
    });

    it('should NOT display secao when secao is undefined', () => {
      setDica(
        createDica({
          fonte: {
            documento: 'CVM 175',
            dataAtualizacao: '2024-01-01',
          },
        })
      );

      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer?.textContent).not.toContain('•');

      const separator = compiled.querySelector('.dica-card__separator');
      expect(separator).toBeNull();
    });
  });

  // ============================================================
  // MARKDOWN RENDERING
  // ============================================================

  describe('Markdown rendering', () => {
    it('should render **bold** as <strong>', () => {
      setDica(createDica({ conteudo: 'Text with **bold** content' }));

      const content = compiled.querySelector('.dica-card__content');
      const strong = content?.querySelector('strong');

      expect(strong).toBeDefined();
      expect(strong).not.toBeNull();
      expect(strong?.textContent).toBe('bold');
    });

    it('should render *italic* as <em>', () => {
      setDica(createDica({ conteudo: 'Text with *italic* content' }));

      const content = compiled.querySelector('.dica-card__content');
      const em = content?.querySelector('em');

      expect(em).toBeDefined();
      expect(em).not.toBeNull();
      expect(em?.textContent).toBe('italic');
    });

    it('should render `code` as <code>', () => {
      setDica(createDica({ conteudo: 'Text with `code` content' }));

      const content = compiled.querySelector('.dica-card__content');
      const code = content?.querySelector('code');

      expect(code).toBeDefined();
      expect(code).not.toBeNull();
      expect(code?.textContent).toBe('code');
    });

    it('should render \\n as <br>', () => {
      setDica(createDica({ conteudo: 'Line 1\nLine 2' }));

      const content = compiled.querySelector('.dica-card__content');
      expect(content?.innerHTML).toContain('<br>');
    });

    it('should handle multiple markdown elements', () => {
      setDica(
        createDica({
          conteudo: 'Text with **bold**, *italic*, and `code`',
        })
      );

      const content = compiled.querySelector('.dica-card__content');

      expect(content?.querySelector('strong')).not.toBeNull();
      expect(content?.querySelector('em')).not.toBeNull();
      expect(content?.querySelector('code')).not.toBeNull();
    });
  });

  // ============================================================
  // COMPONENT STRUCTURE
  // ============================================================

  describe('Component structure', () => {
    beforeEach(() => {
      setDica(
        createDica({
          tipo: 'referencia',
          titulo: 'Test Title',
          conteudo: 'Test content',
          relevancia: 0.9,
          fonte: {
            documento: 'CVM 175',
            secao: 'Art. 45',
            dataAtualizacao: '2024-01-01',
          },
        })
      );
    });

    it('should render header section', () => {
      const header = compiled.querySelector('.dica-card__header');
      expect(header).not.toBeNull();
    });

    it('should render body section', () => {
      const body = compiled.querySelector('.dica-card__body');
      expect(body).not.toBeNull();
    });

    it('should render footer section when fonte exists', () => {
      const footer = compiled.querySelector('.dica-card__footer');
      expect(footer).not.toBeNull();
    });

    it('should display title in body', () => {
      const title = compiled.querySelector('.dica-card__title');
      expect(title?.textContent).toBe('Test Title');
    });

    it('should display content in body', () => {
      const content = compiled.querySelector('.dica-card__content');
      expect(content?.textContent).toBe('Test content');
    });
  });

  // ============================================================
  // EDGE CASES
  // ============================================================

  describe('Edge cases', () => {
    it('should handle relevancia = 1 (maximum)', () => {
      setDica(createDica({ relevancia: 1 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).not.toBeNull();
    });

    it('should handle relevancia = 0 (minimum)', () => {
      setDica(createDica({ relevancia: 0 }));

      const star = compiled.querySelector('.bi-star-fill');
      expect(star).toBeNull();
    });

    it('should handle empty conteudo', () => {
      setDica(createDica({ conteudo: '' }));

      const content = compiled.querySelector('.dica-card__content');
      expect(content?.textContent).toBe('');
    });

    it('should handle conteudo without markdown', () => {
      setDica(createDica({ conteudo: 'Plain text content' }));

      const content = compiled.querySelector('.dica-card__content');
      expect(content?.textContent).toBe('Plain text content');
    });
  });

  // ============================================================
  // FEEDBACK UI RENDERING (Slice 06)
  // ============================================================

  describe('Feedback UI - Rendering', () => {
    beforeEach(() => {
      setDica(createDica());
    });

    it('should display feedback section with label "ÚTIL?"', () => {
      const feedbackSection = compiled.querySelector('.dica-card__feedback');
      expect(feedbackSection).not.toBeNull();

      const label = compiled.querySelector('.dica-card__feedback-label');
      expect(label?.textContent?.trim()).toBe('ÚTIL?');
    });

    it('should display thumbs up button with aria-label="Útil"', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]');
      expect(thumbsUpBtn).not.toBeNull();

      const icon = thumbsUpBtn?.querySelector('.bi-hand-thumbs-up');
      expect(icon).not.toBeNull();
    });

    it('should display thumbs down button with aria-label="Não útil"', () => {
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]');
      expect(thumbsDownBtn).not.toBeNull();

      const icon = thumbsDownBtn?.querySelector('.bi-hand-thumbs-down');
      expect(icon).not.toBeNull();
    });
  });

  // ============================================================
  // FEEDBACK UI VISUAL STATES (Slice 06)
  // ============================================================

  describe('Feedback UI - Visual States', () => {
    beforeEach(() => {
      setDica(createDica());
    });

    it('should apply --active and --positive classes when thumbs up is clicked', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;
      thumbsUpBtn.click();
      fixture.detectChanges();

      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);
      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--positive')).toBe(true);
    });

    it('should apply --active and --negative classes when thumbs down is clicked', () => {
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;
      thumbsDownBtn.click();
      fixture.detectChanges();

      expect(thumbsDownBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);
      expect(thumbsDownBtn.classList.contains('dica-card__feedback-btn--negative')).toBe(true);
    });

    it('should set aria-pressed="true" when thumbs up is active', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;
      thumbsUpBtn.click();
      fixture.detectChanges();

      expect(thumbsUpBtn.getAttribute('aria-pressed')).toBe('true');
    });

    it('should set aria-pressed="true" when thumbs down is active', () => {
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;
      thumbsDownBtn.click();
      fixture.detectChanges();

      expect(thumbsDownBtn.getAttribute('aria-pressed')).toBe('true');
    });
  });

  // ============================================================
  // FEEDBACK UI TOGGLE BEHAVIOR (Slice 06)
  // ============================================================

  describe('Feedback UI - Toggle Behavior', () => {
    beforeEach(() => {
      setDica(createDica());
    });

    it('should remove highlight when clicking the same button (thumbs up toggle off)', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;

      // Click once (activate)
      thumbsUpBtn.click();
      fixture.detectChanges();
      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);

      // Click again (deactivate)
      thumbsUpBtn.click();
      fixture.detectChanges();
      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--active')).toBe(false);
    });

    it('should remove highlight when clicking the same button (thumbs down toggle off)', () => {
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;

      // Click once (activate)
      thumbsDownBtn.click();
      fixture.detectChanges();
      expect(thumbsDownBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);

      // Click again (deactivate)
      thumbsDownBtn.click();
      fixture.detectChanges();
      expect(thumbsDownBtn.classList.contains('dica-card__feedback-btn--active')).toBe(false);
    });

    it('should switch highlight when clicking different button (thumbs up → thumbs down)', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;

      // Click thumbs up
      thumbsUpBtn.click();
      fixture.detectChanges();
      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);

      // Click thumbs down
      thumbsDownBtn.click();
      fixture.detectChanges();
      expect(thumbsUpBtn.classList.contains('dica-card__feedback-btn--active')).toBe(false);
      expect(thumbsDownBtn.classList.contains('dica-card__feedback-btn--active')).toBe(true);
    });

    it('should set aria-pressed="false" after toggle off', () => {
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;

      thumbsUpBtn.click();
      fixture.detectChanges();
      thumbsUpBtn.click();
      fixture.detectChanges();

      expect(thumbsUpBtn.getAttribute('aria-pressed')).toBe('false');
    });
  });

  // ============================================================
  // FEEDBACK UI EVENT EMISSION (Slice 06)
  // ============================================================

  describe('Feedback UI - Event Emission', () => {
    beforeEach(() => {
      setDica(createDica({ id: 'test-dica-123' }));
    });

    it('should emit { dicaId, feedback: "positive" } when clicking thumbs up', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;

      thumbsUpBtn.click();

      expect(spy).toHaveBeenCalledWith({
        dicaId: 'test-dica-123',
        feedback: 'positive',
      });
    });

    it('should emit { dicaId, feedback: "negative" } when clicking thumbs down', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;

      thumbsDownBtn.click();

      expect(spy).toHaveBeenCalledWith({
        dicaId: 'test-dica-123',
        feedback: 'negative',
      });
    });

    it('should emit { dicaId, feedback: null } when toggling off thumbs up', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;

      thumbsUpBtn.click(); // Activate
      thumbsUpBtn.click(); // Deactivate

      expect(spy).toHaveBeenLastCalledWith({
        dicaId: 'test-dica-123',
        feedback: null,
      });
    });

    it('should emit { dicaId, feedback: null } when toggling off thumbs down', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;

      thumbsDownBtn.click(); // Activate
      thumbsDownBtn.click(); // Deactivate

      expect(spy).toHaveBeenLastCalledWith({
        dicaId: 'test-dica-123',
        feedback: null,
      });
    });
  });

  // ============================================================
  // FIELD TAGS (Slice 06)
  // ============================================================

  describe('Field Tags', () => {
    it('should display field tags when camposRelacionados is not empty', () => {
      setDica(createDica({ camposRelacionados: ['nome', 'cnpj', 'categoria'] }));

      const tagsSection = compiled.querySelector('.dica-card__tags');
      expect(tagsSection).not.toBeNull();

      const tags = compiled.querySelectorAll('.dica-card__tag');
      expect(tags.length).toBe(3);
      expect(tags[0].textContent).toBe('nome');
      expect(tags[1].textContent).toBe('cnpj');
      expect(tags[2].textContent).toBe('categoria');
    });

    it('should NOT display field tags when camposRelacionados is empty', () => {
      setDica(createDica({ camposRelacionados: [] }));

      const tagsSection = compiled.querySelector('.dica-card__tags');
      expect(tagsSection).toBeNull();
    });
  });
});
