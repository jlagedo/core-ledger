import { ChangeDetectionStrategy, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import type { AssistentePanelState, AssistentePanelError, Dica, DicaFeedbackEvent } from '../../models/assistente.model';
import { DicaCard } from '../dica-card/dica-card';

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

  @Input() titulo = 'AI Assistant';
  @Input({ required: true }) state!: AssistentePanelState;
  @Input() error: AssistentePanelError | null = null;
  @Input({ required: true }) dicas!: Dica[];
  @Input() fonte: 'claude' | 'static' | undefined = undefined;

  @Output() retryRequested = new EventEmitter<void>();
  @Output() feedbackSubmitted = new EventEmitter<DicaFeedbackEvent>();

  close(): void {
    this.activeOffcanvas.dismiss();
  }

  /**
   * Propaga o evento de feedback do DicaCard para o parent (WizardContainer).
   */
  onDicaFeedback(event: DicaFeedbackEvent): void {
    this.feedbackSubmitted.emit(event);
  }
}
