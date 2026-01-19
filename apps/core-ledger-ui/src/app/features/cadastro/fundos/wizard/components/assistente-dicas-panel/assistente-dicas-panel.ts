/**
 * Assistente de Dicas Panel Component
 *
 * A collapsible sidebar panel for displaying AI-powered tips and best practices
 * during the fund registration wizard. Styled with Bloomberg terminal aesthetics
 * featuring amber accents and CRT phosphor glow effects.
 */

import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { AssistentePanelError, AssistentePanelState } from '../../models/assistente.model';

@Component({
  selector: 'app-assistente-dicas-panel',
  template: `
    <aside
      class="assistente-panel"
      [class.assistente-panel--collapsed]="!expanded()"
      [attr.aria-expanded]="expanded()"
      role="complementary"
      aria-label="Painel de dicas do assistente"
    >
      <!-- Panel Header -->
      <header class="assistente-panel__header">
        <div class="assistente-panel__title-group">
          <div class="assistente-panel__icon-wrapper">
            <i class="bi bi-lightbulb assistente-panel__icon" aria-hidden="true"></i>
            <span class="assistente-panel__icon-glow"></span>
          </div>
          @if (expanded()) {
            <div class="assistente-panel__title-text">
              <span class="assistente-panel__label">AI ASSISTANT</span>
              <h2 class="assistente-panel__title">{{ titulo() }}</h2>
            </div>
          }
        </div>
        <button
          type="button"
          class="assistente-panel__toggle"
          (click)="togglePanel()"
          [attr.aria-label]="expanded() ? 'Recolher painel' : 'Expandir painel'"
          [attr.aria-expanded]="expanded()"
        >
          <i
            class="bi"
            [class.bi-chevron-right]="expanded()"
            [class.bi-chevron-left]="!expanded()"
            aria-hidden="true"
          ></i>
        </button>
      </header>

      <!-- Panel Content -->
      @if (expanded()) {
        <div class="assistente-panel__content">
          @switch (state()) {
            @case ('loading') {
              <div class="assistente-panel__loading">
                <div class="assistente-panel__skeleton">
                  <div class="skeleton-card">
                    <div class="skeleton-line skeleton-line--title"></div>
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line skeleton-line--short"></div>
                  </div>
                  <div class="skeleton-card">
                    <div class="skeleton-line skeleton-line--title"></div>
                    <div class="skeleton-line"></div>
                    <div class="skeleton-line skeleton-line--short"></div>
                  </div>
                </div>
                <p class="assistente-panel__loading-text">Buscando dicas...</p>
              </div>
            }

            @case ('empty') {
              <div class="assistente-panel__empty">
                <i class="bi bi-inbox" aria-hidden="true"></i>
                <p>Nenhuma dica adicional para este contexto.</p>
              </div>
            }

            @case ('error') {
              <div class="assistente-panel__error">
                <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
                <p>{{ error()?.message || 'Erro ao carregar dicas.' }}</p>
                @if (error()?.canRetry !== false) {
                  <button
                    type="button"
                    class="btn btn-outline-warning btn-sm assistente-panel__retry-btn"
                    (click)="onRetry()">
                    <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                    Tentar novamente
                  </button>
                }
              </div>
            }

            @case ('success') {
              <ng-content></ng-content>
            }
          }
        </div>
      }

      <!-- Status Bar -->
      @if (expanded()) {
        <footer class="assistente-panel__footer">
          <span class="assistente-panel__status">
            <i class="bi bi-cpu" aria-hidden="true"></i>
            READY
          </span>
        </footer>
      }
    </aside>

    <!-- Mobile FAB when collapsed -->
    @if (!expanded()) {
      <button
        type="button"
        class="assistente-fab d-xl-none"
        (click)="togglePanel()"
        aria-label="Abrir painel de dicas"
      >
        <i class="bi bi-lightbulb" aria-hidden="true"></i>
        <span class="assistente-fab__pulse"></span>
      </button>
    }
  `,
  styles: `
    // ============================================================
    // DESIGN TOKENS
    // ============================================================
    $panel-width: 320px;
    $panel-width-collapsed: 52px;
    $card-radius: 2px;
    $transition-smooth: 0.3s cubic-bezier(0.4, 0, 0.2, 1);

    // ============================================================
    // PANEL CONTAINER
    // ============================================================

    .assistente-panel {
      display: flex;
      flex-direction: column;
      width: $panel-width;
      height: 100%;
      max-height: calc(100vh - var(--header-height, 67px) - 2rem);
      background: var(--card-bg);
      border: 1px solid var(--table-border-color);
      border-radius: $card-radius;
      overflow: hidden;
      transition: width $transition-smooth, opacity $transition-smooth;

      // Terminal scan line effect
      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 100%;
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 0, 0, 0.03) 2px,
          rgba(0, 0, 0, 0.03) 4px
        );
        pointer-events: none;
        z-index: 1;
        opacity: 0.5;
      }

      // Subtle inner glow
      box-shadow:
        inset 0 1px 0 var(--bs-border-color-translucent),
        inset 0 0 20px rgba(255, 160, 40, 0.02),
        var(--bs-box-shadow);

      // --- Collapsed State ---
      &--collapsed {
        width: $panel-width-collapsed;

        .assistente-panel__header {
          padding: 0.75rem;
          justify-content: center;
        }

        .assistente-panel__title-group {
          justify-content: center;
        }

        .assistente-panel__toggle {
          display: none;
        }
      }
    }

    // ============================================================
    // PANEL HEADER
    // ============================================================

    .assistente-panel__header {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.875rem 1rem;
      background: linear-gradient(180deg, var(--amber-6) 0%, transparent 100%);
      border-bottom: 1px solid var(--amber-25);
      gap: 0.75rem;
      z-index: 2;

      // Accent line
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 1px;
        background: linear-gradient(
          90deg,
          transparent 0%,
          var(--accent-amber) 20%,
          var(--accent-amber) 80%,
          transparent 100%
        );
        opacity: 0.4;
      }
    }

    .assistente-panel__title-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      min-width: 0;
    }

    // --- Icon with Glow ---
    .assistente-panel__icon-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .assistente-panel__icon {
      font-size: 1.125rem;
      color: var(--accent-amber);
      text-shadow: 0 0 12px var(--amber-50);
      z-index: 1;
      animation: icon-pulse 3s ease-in-out infinite;
    }

    .assistente-panel__icon-glow {
      position: absolute;
      width: 24px;
      height: 24px;
      background: radial-gradient(
        circle,
        var(--amber-30) 0%,
        transparent 70%
      );
      border-radius: 50%;
      filter: blur(4px);
      animation: glow-pulse 3s ease-in-out infinite;
    }

    @keyframes icon-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.8; }
    }

    @keyframes glow-pulse {
      0%, 100% {
        opacity: 0.6;
        transform: scale(1);
      }
      50% {
        opacity: 0.3;
        transform: scale(1.2);
      }
    }

    // --- Title Text ---
    .assistente-panel__title-text {
      min-width: 0;
      animation: title-enter 0.3s ease-out;
    }

    @keyframes title-enter {
      from {
        opacity: 0;
        transform: translateX(-8px);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }

    .assistente-panel__label {
      display: block;
      font-size: 0.5rem;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: var(--accent-amber);
      opacity: 0.8;
      margin-bottom: 0.125rem;
    }

    .assistente-panel__title {
      margin: 0;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--bs-emphasis-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    // --- Toggle Button ---
    .assistente-panel__toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 1.75rem;
      height: 1.75rem;
      padding: 0;
      background: var(--amber-8);
      border: 1px solid var(--amber-20);
      border-radius: $card-radius;
      color: var(--terminal-text-muted);
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: var(--amber-15);
        border-color: var(--amber-30);
        color: var(--accent-amber);
      }

      &:focus-visible {
        outline: none;
        box-shadow: 0 0 0 2px var(--amber-30);
      }

      i {
        font-size: 0.75rem;
        transition: transform 0.2s ease;
      }

      &:hover i {
        transform: translateX(1px);
      }
    }

    // ============================================================
    // PANEL CONTENT
    // ============================================================

    .assistente-panel__content {
      flex: 1;
      overflow-y: auto;
      padding: 1rem;
      z-index: 2;
      animation: content-enter 0.4s ease-out;

      // Custom scrollbar
      &::-webkit-scrollbar {
        width: 4px;
      }

      &::-webkit-scrollbar-track {
        background: transparent;
      }

      &::-webkit-scrollbar-thumb {
        background: var(--amber-20);
        border-radius: 2px;

        &:hover {
          background: var(--amber-30);
        }
      }

      // Firefox
      scrollbar-width: thin;
      scrollbar-color: var(--amber-20) transparent;
    }

    @keyframes content-enter {
      from {
        opacity: 0;
        transform: translateY(4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    // ============================================================
    // STATE: LOADING
    // ============================================================

    .assistente-panel__loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1rem 0;
    }

    .assistente-panel__loading-text {
      margin-top: 1rem;
      font-size: 0.75rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--terminal-text-muted);
    }

    .assistente-panel__skeleton {
      width: 100%;
    }

    // Skeleton animation
    .skeleton-card {
      background: var(--amber-6);
      border: 1px solid var(--amber-15);
      border-radius: 2px;
      padding: 0.875rem;
      margin-bottom: 0.75rem;

      &:last-child {
        margin-bottom: 0;
      }
    }

    .skeleton-line {
      height: 0.75rem;
      background: linear-gradient(
        90deg,
        var(--amber-10) 25%,
        var(--amber-20) 50%,
        var(--amber-10) 75%
      );
      background-size: 200% 100%;
      animation: skeleton-loading 1.5s ease-in-out infinite;
      border-radius: 1px;
      margin-bottom: 0.5rem;

      &--title {
        width: 60%;
        height: 0.875rem;
        margin-bottom: 0.75rem;
      }

      &--short {
        width: 40%;
      }

      &:last-child {
        margin-bottom: 0;
      }
    }

    @keyframes skeleton-loading {
      0% {
        background-position: 200% 0;
      }
      100% {
        background-position: -200% 0;
      }
    }

    // ============================================================
    // STATE: EMPTY
    // ============================================================

    .assistente-panel__empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
      text-align: center;

      i {
        font-size: 2rem;
        color: var(--terminal-text-muted);
        opacity: 0.5;
        margin-bottom: 0.75rem;
      }

      p {
        margin: 0;
        font-size: 0.8125rem;
        color: var(--terminal-text-muted);
      }
    }

    // ============================================================
    // STATE: ERROR
    // ============================================================

    .assistente-panel__error {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem 1rem;
      text-align: center;

      i {
        font-size: 2rem;
        color: var(--accent-amber);
        opacity: 0.8;
        margin-bottom: 0.75rem;
      }

      p {
        margin: 0 0 1rem;
        font-size: 0.8125rem;
        color: var(--terminal-text-muted);
      }
    }

    .assistente-panel__retry-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.375rem 0.75rem;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.02em;
      background: var(--amber-8);
      border-color: var(--amber-30);
      color: var(--accent-amber);

      &:hover {
        background: var(--amber-15);
        border-color: var(--amber-40);
        color: var(--accent-amber);
      }

      &:focus-visible {
        box-shadow: 0 0 0 2px var(--amber-30);
      }

      i {
        font-size: 0.875rem;
      }
    }

    // ============================================================
    // PANEL FOOTER
    // ============================================================

    .assistente-panel__footer {
      display: flex;
      align-items: center;
      padding: 0.5rem 1rem;
      background: var(--table-header-bg);
      border-top: 1px solid var(--table-border-color);
      z-index: 2;
    }

    .assistente-panel__status {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      font-size: 0.5625rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent-teal);

      i {
        font-size: 0.625rem;
      }
    }

    // ============================================================
    // MOBILE FAB
    // ============================================================

    .assistente-fab {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 56px;
      height: 56px;
      padding: 0;
      background: linear-gradient(135deg, var(--amber-25) 0%, var(--amber-15) 100%);
      border: 1px solid var(--amber-30);
      border-radius: 50%;
      color: var(--accent-amber);
      cursor: pointer;
      z-index: 1050;
      transition: all 0.3s ease;
      animation: fab-enter 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);

      // Glow effect
      box-shadow:
        0 4px 20px rgba(255, 160, 40, 0.3),
        0 0 40px rgba(255, 160, 40, 0.1),
        inset 0 1px 0 var(--amber-40);

      i {
        font-size: 1.5rem;
        text-shadow: 0 0 12px var(--amber-50);
        z-index: 1;
      }

      &:hover {
        transform: scale(1.08);
        background: linear-gradient(135deg, var(--amber-30) 0%, var(--amber-20) 100%);
        box-shadow:
          0 6px 28px rgba(255, 160, 40, 0.4),
          0 0 50px rgba(255, 160, 40, 0.15),
          inset 0 1px 0 var(--amber-50);
      }

      &:focus-visible {
        outline: none;
        box-shadow:
          0 0 0 3px var(--amber-40),
          0 4px 20px rgba(255, 160, 40, 0.3);
      }

      &:active {
        transform: scale(0.96);
      }
    }

    @keyframes fab-enter {
      from {
        opacity: 0;
        transform: scale(0.5) translateY(20px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    // --- FAB Pulse Ring ---
    .assistente-fab__pulse {
      position: absolute;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      border: 2px solid var(--accent-amber);
      opacity: 0;
      animation: pulse-ring 2.5s ease-out infinite;
    }

    @keyframes pulse-ring {
      0% {
        opacity: 0.6;
        transform: scale(1);
      }
      100% {
        opacity: 0;
        transform: scale(1.5);
      }
    }

    // ============================================================
    // LIGHT MODE OVERRIDES
    // ============================================================

    :host-context([data-bs-theme="light"]) {
      .assistente-panel {
        box-shadow:
          0 1px 4px rgba(0, 0, 0, 0.08),
          inset 0 1px 0 rgba(255, 255, 255, 0.8);

        &::before {
          opacity: 0.3;
        }
      }

      .assistente-panel__header {
        background: linear-gradient(180deg, var(--amber-4) 0%, transparent 100%);
        border-bottom-color: var(--amber-20);
      }

      .assistente-panel__icon {
        color: var(--daylight-amber, #B45309);
        text-shadow: none;
      }

      .assistente-panel__icon-glow {
        background: radial-gradient(
          circle,
          rgba(180, 83, 9, 0.15) 0%,
          transparent 70%
        );
      }

      .assistente-panel__label {
        color: var(--daylight-amber, #B45309);
      }

      .assistente-panel__toggle {
        background: var(--amber-6);
        border-color: var(--amber-15);

        &:hover {
          background: var(--amber-10);
          border-color: var(--amber-20);
          color: var(--daylight-amber, #B45309);
        }
      }

      .assistente-panel__status {
        color: var(--daylight-teal, #059669);
      }

      .assistente-fab {
        background: linear-gradient(135deg, rgba(180, 83, 9, 0.15) 0%, rgba(180, 83, 9, 0.08) 100%);
        border-color: rgba(180, 83, 9, 0.3);
        color: var(--daylight-amber, #B45309);
        box-shadow:
          0 4px 16px rgba(180, 83, 9, 0.2),
          inset 0 1px 0 rgba(255, 255, 255, 0.5);

        i {
          text-shadow: none;
        }

        &:hover {
          background: linear-gradient(135deg, rgba(180, 83, 9, 0.2) 0%, rgba(180, 83, 9, 0.12) 100%);
          box-shadow:
            0 6px 24px rgba(180, 83, 9, 0.25),
            inset 0 1px 0 rgba(255, 255, 255, 0.6);
        }
      }

      .assistente-fab__pulse {
        border-color: var(--daylight-amber, #B45309);
      }

      // State UI light mode overrides
      .skeleton-card {
        background: var(--amber-4);
        border-color: var(--amber-10);
      }

      .skeleton-line {
        background: linear-gradient(
          90deg,
          var(--amber-8) 25%,
          var(--amber-15) 50%,
          var(--amber-8) 75%
        );
        background-size: 200% 100%;
      }

      .assistente-panel__error i {
        color: var(--daylight-amber, #B45309);
      }

      .assistente-panel__retry-btn {
        background: var(--amber-4);
        border-color: var(--amber-20);
        color: var(--daylight-amber, #B45309);

        &:hover {
          background: var(--amber-8);
          border-color: var(--amber-30);
        }
      }
    }

    // ============================================================
    // RESPONSIVE — Mobile Overlay
    // ============================================================

    @media (max-width: 1199.98px) {
      .assistente-panel {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        max-width: $panel-width;
        max-height: 100vh;
        border-radius: 0;
        border-right: none;
        z-index: 1050;
        animation: panel-slide-in 0.3s ease-out;

        // Backdrop blur for overlay effect
        backdrop-filter: blur(8px);

        &--collapsed {
          display: none;
        }
      }

      @keyframes panel-slide-in {
        from {
          opacity: 0;
          transform: translateX(100%);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }
    }

    // ============================================================
    // REDUCED MOTION
    // ============================================================

    @media (prefers-reduced-motion: reduce) {
      .assistente-panel,
      .assistente-panel__content,
      .assistente-panel__title-text,
      .assistente-panel__toggle,
      .assistente-panel__toggle i,
      .assistente-fab {
        animation: none;
        transition: none;
      }

      .assistente-panel__icon,
      .assistente-panel__icon-glow,
      .skeleton-line {
        animation: none;
      }

      .assistente-fab__pulse {
        animation: none;
        display: none;
      }

      @media (max-width: 1199.98px) {
        .assistente-panel {
          animation: none;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AssistenteDicasPanelComponent {
  /** Panel title - customizable via input */
  titulo = input<string>('Assistente de Melhores Práticas');

  /** Panel state - controls which UI to display */
  state = input<AssistentePanelState>('success');

  /** Error details for error state */
  error = input<AssistentePanelError | null>(null);

  /** Emitted when retry button is clicked */
  retryRequested = output<void>();

  /** Panel expanded state - true by default */
  expanded = signal(true);

  /** Toggle panel visibility */
  togglePanel(): void {
    this.expanded.update(value => !value);
  }

  /** Handle retry button click */
  onRetry(): void {
    this.retryRequested.emit();
  }
}
