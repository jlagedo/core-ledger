import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { AssistenteLightbulbTrigger } from '../cadastro/fundos/wizard/components/assistente-lightbulb-trigger/assistente-lightbulb-trigger';
import { AssistenteDicasOffcanvas } from '../cadastro/fundos/wizard/components/assistente-dicas-offcanvas/assistente-dicas-offcanvas';
import type { AssistentePanelState, Dica } from '../cadastro/fundos/wizard/models/assistente.model';

@Component({
  selector: 'app-assistente-panel-test',
  standalone: true,
  imports: [AssistenteLightbulbTrigger],
  template: `
    <div class="test-container">
      <div class="main-content">
        <div class="card-header">
          <div class="header-content">
            <h1>Assistente Panel Test</h1>
            <p>Click the lightbulb to open the offcanvas panel</p>
          </div>
          <app-assistente-lightbulb-trigger
            [state]="state()"
            [tipCount]="dicas().length"
            (triggerClick)="openOffcanvas()"
          />
        </div>
        <div class="card-body">
          <p>This demonstrates the new lightbulb trigger + offcanvas pattern.</p>
          <p>The lightbulb glows when tips are available and shows a badge with the count.</p>
          <p>Clicking it opens a Bootstrap 5 offcanvas panel sliding from the right.</p>
        </div>
      </div>
    </div>
  `,
  styles: `
    .test-container {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .main-content {
      background: var(--card-bg);
      border: 1px solid var(--table-border-color);
      border-radius: 4px;
      overflow: hidden;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 1.25rem 1.5rem;
      background: linear-gradient(180deg, var(--amber-6) 0%, transparent 100%);
      border-bottom: 2px solid var(--accent-amber);
      gap: 1rem;

      h1 {
        margin: 0 0 0.25rem;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--bs-emphasis-color);
      }

      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--bs-secondary-color);
      }
    }

    .header-content {
      flex: 1;
      min-width: 0;
    }

    .card-body {
      padding: 2rem 1.5rem;

      p {
        color: var(--terminal-text-muted);
        margin-bottom: 0.75rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistentePanelTestComponent {
  private readonly offcanvasService = inject(NgbOffcanvas);

  readonly state = signal<AssistentePanelState>('success');
  readonly dicas = signal<Dica[]>([
    {
      id: '1',
      tipo: 'sugestao',
      titulo: 'Validação de CNPJ',
      conteudo: 'Preencha o CNPJ corretamente para validação automática junto à Receita Federal.',
      relevancia: 0.9,
      camposRelacionados: ['cnpj'],
    },
    {
      id: '2',
      tipo: 'referencia',
      titulo: 'Classificação ANBIMA',
      conteudo: 'Consulte o manual de classificação ANBIMA para selecionar a categoria correta do fundo.',
      fonte: {
        documento: 'Manual ANBIMA 2024',
        secao: 'Classificação de Fundos',
        dataAtualizacao: '2024-01-15',
      },
      relevancia: 0.8,
      camposRelacionados: ['classificacaoAnbima'],
    },
    {
      id: '3',
      tipo: 'alerta',
      titulo: 'Limites de Concentração',
      conteudo: 'Configure os limites de concentração conforme especificado no regulamento do fundo.',
      relevancia: 0.7,
      camposRelacionados: ['limiteConcentracao'],
    },
  ]);

  openOffcanvas(): void {
    const ref = this.offcanvasService.open(AssistenteDicasOffcanvas, {
      position: 'end',
      panelClass: 'assistente-offcanvas',
      ariaLabelledBy: 'offcanvas-assistente-title',
    });

    const instance = ref.componentInstance;
    instance.titulo = 'Melhores Práticas';
    instance.state = this.state();
    instance.dicas = this.dicas();
    instance.error = null;

    instance.retryRequested.subscribe(() => {
      console.log('Retry requested');
    });
  }
}
