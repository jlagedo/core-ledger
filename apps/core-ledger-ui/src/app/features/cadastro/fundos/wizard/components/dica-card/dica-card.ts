import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { Dica, DicaFeedbackEvent, FeedbackType } from '../../models/assistente.model';

@Component({
  selector: 'app-dica-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="dica-card" [class]="'dica-card--' + dica().tipo">
      <header class="dica-card__header">
        <span class="dica-card__type font-monospace">
          @switch (dica().tipo) {
            @case ('referencia') { <i class="bi bi-book"></i> REF }
            @case ('sugestao') { <i class="bi bi-lightbulb"></i> SUG }
            @case ('alerta') { <i class="bi bi-exclamation-triangle"></i> ALT }
            @case ('informacao') { <i class="bi bi-info-circle"></i> INF }
          }
        </span>
        <div class="dica-card__badges">
          @if (fonte() === 'claude') {
            <span class="dica-card__ai-badge badge bg-primary-subtle text-primary" aria-label="Dica gerada por IA">
              <i class="bi bi-stars"></i> AI
            </span>
          }
          @if (dica().relevancia >= 0.8) {
            <i class="bi bi-star-fill dica-card__star" aria-label="Alta relevância"></i>
          }
        </div>
      </header>
      <div class="dica-card__body">
        <h4 class="dica-card__title">{{ dica().titulo }}</h4>
        <div class="dica-card__content" [innerHTML]="conteudoHtml()"></div>
      </div>
      @if (dica().fonte) {
        <footer class="dica-card__footer">
          <small>
            <i class="bi bi-journal-text"></i>
            {{ dica().fonte!.documento }}
            @if (dica().fonte!.secao) {
              <span class="dica-card__separator">•</span>
              {{ dica().fonte!.secao }}
            }
          </small>
        </footer>
      }
      <div class="dica-card__feedback">
        <span class="dica-card__feedback-label font-monospace">ÚTIL?</span>
        <div class="dica-card__feedback-actions">
          <button
            type="button"
            class="dica-card__feedback-btn"
            [class.dica-card__feedback-btn--active]="currentFeedback() === 'positive'"
            [class.dica-card__feedback-btn--positive]="currentFeedback() === 'positive'"
            [attr.aria-pressed]="currentFeedback() === 'positive'"
            aria-label="Útil"
            (click)="onFeedback('positive')"
          >
            <i class="bi bi-hand-thumbs-up"></i>
          </button>
          <button
            type="button"
            class="dica-card__feedback-btn"
            [class.dica-card__feedback-btn--active]="currentFeedback() === 'negative'"
            [class.dica-card__feedback-btn--negative]="currentFeedback() === 'negative'"
            [attr.aria-pressed]="currentFeedback() === 'negative'"
            aria-label="Não útil"
            (click)="onFeedback('negative')"
          >
            <i class="bi bi-hand-thumbs-down"></i>
          </button>
        </div>
      </div>
      @if (dica().camposRelacionados.length > 0) {
        <div class="dica-card__tags">
          @for (campo of dica().camposRelacionados; track campo) {
            <span class="dica-card__tag font-monospace">{{ campo }}</span>
          }
        </div>
      }
    </article>
  `,
  styleUrl: './dica-card.scss'
})
export class DicaCard {
  dica = input.required<Dica>();

  /** Source of the tip: 'claude' for AI-generated, 'static' for fallback tips */
  fonte = input<'claude' | 'static' | undefined>(undefined);

  // Output: Emite evento quando usuário dá feedback
  feedbackSubmitted = output<DicaFeedbackEvent>();

  // Estado interno do feedback
  protected readonly currentFeedback = signal<FeedbackType>(null);

  /**
   * Converts markdown-formatted content to HTML.
   * Supports: **bold**, *italic*, `code`, and line breaks.
   */
  protected readonly conteudoHtml = computed(() => {
    let html = this.dica().conteudo;

    // Convert **bold** to <strong>
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Convert *italic* to <em> (but not if preceded/followed by another *)
    html = html.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

    // Convert `code` to <code>
    html = html.replace(/`(.+?)`/g, '<code>$1</code>');

    // Convert \n to <br>
    html = html.replace(/\n/g, '<br>');

    return html;
  });

  /**
   * Handles feedback button clicks.
   * Implements toggle behavior: clicking the same button deselects it.
   */
  protected onFeedback(type: 'positive' | 'negative'): void {
    const newFeedback: FeedbackType = this.currentFeedback() === type ? null : type;
    this.currentFeedback.set(newFeedback);

    this.feedbackSubmitted.emit({
      dicaId: this.dica().id,
      feedback: newFeedback,
    });
  }
}
