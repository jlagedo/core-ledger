import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Dica } from '../../models/assistente.model';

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
      </header>
      <div class="dica-card__body">
        <h4 class="dica-card__title">{{ dica().titulo }}</h4>
        <p class="dica-card__content">{{ dica().conteudo }}</p>
      </div>
      @if (dica().fonte) {
        <footer class="dica-card__footer">
          <small>
            <i class="bi bi-journal-text"></i>
            {{ dica().fonte!.documento }}
          </small>
        </footer>
      }
    </article>
  `,
  styleUrl: './dica-card.scss'
})
export class DicaCard {
  dica = input.required<Dica>();
}
