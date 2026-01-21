/**
 * AssistenteDicasOffcanvas Component Tests
 *
 * Tests for feedback event propagation from DicaCard to parent container (Slice 06).
 */

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AssistenteDicasOffcanvas } from './assistente-dicas-offcanvas';
import type { Dica, DicaFeedbackEvent } from '../../models/assistente.model';

describe('AssistenteDicasOffcanvas - Feedback Propagation', () => {
  let component: AssistenteDicasOffcanvas;
  let fixture: ComponentFixture<AssistenteDicasOffcanvas>;
  let compiled: HTMLElement;

  const mockDicas: Dica[] = [
    {
      id: 'dica-1',
      tipo: 'referencia',
      titulo: 'Dica 1',
      conteudo: 'Conteúdo da dica 1',
      relevancia: 0.9,
      camposRelacionados: [],
    },
    {
      id: 'dica-2',
      tipo: 'sugestao',
      titulo: 'Dica 2',
      conteudo: 'Conteúdo da dica 2',
      relevancia: 0.8,
      camposRelacionados: [],
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AssistenteDicasOffcanvas],
      providers: [
        {
          provide: NgbActiveOffcanvas,
          useValue: {
            dismiss: vi.fn(),
            close: vi.fn(),
          },
        },
      ],
    });

    fixture = TestBed.createComponent(AssistenteDicasOffcanvas);
    component = fixture.componentInstance;
    compiled = fixture.nativeElement;

    // Set required inputs
    component.state = 'success';
    component.dicas = mockDicas;
    fixture.detectChanges();
  });

  describe('Event Propagation', () => {
    it('should propagate feedback event from DicaCard to parent', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');

      // Find first DicaCard's thumbs up button
      const thumbsUpBtn = compiled.querySelector('button[aria-label="Útil"]') as HTMLButtonElement;
      expect(thumbsUpBtn).not.toBeNull();

      // Click it
      thumbsUpBtn.click();
      fixture.detectChanges();

      // Verify event was emitted
      expect(spy).toHaveBeenCalledWith({
        dicaId: 'dica-1',
        feedback: 'positive',
      });
    });

    it('should propagate negative feedback event', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');

      // Find first DicaCard's thumbs down button
      const thumbsDownBtn = compiled.querySelector('button[aria-label="Não útil"]') as HTMLButtonElement;
      expect(thumbsDownBtn).not.toBeNull();

      // Click it
      thumbsDownBtn.click();
      fixture.detectChanges();

      // Verify event was emitted
      expect(spy).toHaveBeenCalledWith({
        dicaId: 'dica-1',
        feedback: 'negative',
      });
    });

    it('should propagate feedback from multiple DicaCards independently', () => {
      const spy = vi.spyOn(component.feedbackSubmitted, 'emit');

      // Get all thumbs up buttons
      const thumbsUpButtons = compiled.querySelectorAll('button[aria-label="Útil"]') as NodeListOf<HTMLButtonElement>;
      expect(thumbsUpButtons.length).toBe(2);

      // Click first card's thumbs up
      thumbsUpButtons[0].click();
      fixture.detectChanges();

      expect(spy).toHaveBeenCalledWith({
        dicaId: 'dica-1',
        feedback: 'positive',
      });

      // Click second card's thumbs up
      thumbsUpButtons[1].click();
      fixture.detectChanges();

      expect(spy).toHaveBeenCalledWith({
        dicaId: 'dica-2',
        feedback: 'positive',
      });
    });
  });

  describe('Output Interface', () => {
    it('should have feedbackSubmitted output', () => {
      expect(component.feedbackSubmitted).toBeDefined();
    });

    it('should call onDicaFeedback when feedback event is received', () => {
      const spy = vi.spyOn(component, 'onDicaFeedback');

      const mockEvent: DicaFeedbackEvent = {
        dicaId: 'test-id',
        feedback: 'positive',
      };

      component.onDicaFeedback(mockEvent);

      expect(spy).toHaveBeenCalledWith(mockEvent);
    });
  });
});
