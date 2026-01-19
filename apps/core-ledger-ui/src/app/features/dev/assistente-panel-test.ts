import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AssistenteDicasPanelComponent } from '../cadastro/fundos/wizard/components/assistente-dicas-panel/assistente-dicas-panel';

@Component({
  selector: 'app-assistente-panel-test',
  standalone: true,
  imports: [AssistenteDicasPanelComponent],
  template: `
    <div class="test-container">
      <div class="main-content">
        <h1>Main Content Area</h1>
        <p>This simulates the wizard content area where the fund registration form would be.</p>
        <p>Use the toggle button on the panel header to expand/collapse.</p>
        <p>Resize the window below 1200px to see the mobile FAB.</p>
      </div>
      <app-assistente-dicas-panel titulo="Melhores Práticas">
        <div class="sample-tips">
          <div class="tip-item">
            <strong>Dica 1:</strong> Preencha o CNPJ corretamente para validação automática.
          </div>
          <div class="tip-item">
            <strong>Dica 2:</strong> Selecione a classificação ANBIMA apropriada.
          </div>
          <div class="tip-item">
            <strong>Dica 3:</strong> Configure os limites de concentração conforme regulamento.
          </div>
        </div>
      </app-assistente-dicas-panel>
    </div>
  `,
  styles: `
    .test-container {
      display: flex;
      height: calc(100vh - 67px);
      gap: 1rem;
      padding: 1rem;
    }

    .main-content {
      flex: 1;
      padding: 1.5rem;
      background: var(--card-bg);
      border: 1px solid var(--table-border-color);
      border-radius: 4px;

      h1 {
        margin-bottom: 1rem;
        color: var(--bs-emphasis-color);
      }

      p {
        color: var(--terminal-text-muted);
        margin-bottom: 0.5rem;
      }
    }

    .sample-tips {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .tip-item {
      padding: 0.75rem;
      background: var(--amber-6);
      border: 1px solid var(--amber-15);
      border-radius: 2px;
      font-size: 0.8125rem;
      color: var(--bs-body-color);

      strong {
        color: var(--accent-amber);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistentePanelTestComponent {}
