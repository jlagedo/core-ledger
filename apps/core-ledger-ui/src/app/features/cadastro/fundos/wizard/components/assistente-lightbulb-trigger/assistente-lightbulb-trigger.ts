import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { AssistentePanelState } from '../../models/assistente.model';

@Component({
  selector: 'app-assistente-lightbulb-trigger',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="ai-badge"
      [class.ai-badge--active]="hasTips()"
      [attr.aria-label]="hasTips() ? 'Ver ' + tipCount() + ' dicas do assistente' : 'Assistente sem dicas'"
      (click)="triggerClick.emit()">

      <!-- Hexagonal AI Badge SVG -->
      <svg class="ai-badge__icon" viewBox="0 0 100 100" aria-hidden="true">
        <!-- Ambient glow -->
        <defs>
          <filter id="ai-glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <linearGradient id="hex-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" class="hex-gradient-start"/>
            <stop offset="100%" class="hex-gradient-end"/>
          </linearGradient>
        </defs>

        <!-- Glow layer -->
        <g class="ai-badge__glow-layer">
          <polygon
            points="50,8 85,27 85,65 50,84 15,65 15,27"
            class="ai-badge__glow"
          />
        </g>

        <!-- Outer hexagon -->
        <polygon
          points="50,8 85,27 85,65 50,84 15,65 15,27"
          class="ai-badge__hexagon"
          fill="none"
        />

        <!-- Inner geometric pattern - neural nodes -->
        <g class="ai-badge__pattern">
          <!-- Central node -->
          <circle cx="50" cy="50" r="3" class="ai-badge__node ai-badge__node--center"/>

          <!-- Ring of nodes -->
          <circle cx="50" cy="30" r="2" class="ai-badge__node"/>
          <circle cx="65" cy="38" r="2" class="ai-badge__node"/>
          <circle cx="65" cy="62" r="2" class="ai-badge__node"/>
          <circle cx="50" cy="70" r="2" class="ai-badge__node"/>
          <circle cx="35" cy="62" r="2" class="ai-badge__node"/>
          <circle cx="35" cy="38" r="2" class="ai-badge__node"/>

          <!-- Connection lines -->
          <line x1="50" y1="30" x2="50" y2="50" class="ai-badge__line"/>
          <line x1="65" y1="38" x2="50" y2="50" class="ai-badge__line"/>
          <line x1="65" y1="62" x2="50" y2="50" class="ai-badge__line"/>
          <line x1="50" y1="70" x2="50" y2="50" class="ai-badge__line"/>
          <line x1="35" y1="62" x2="50" y2="50" class="ai-badge__line"/>
          <line x1="35" y1="38" x2="50" y2="50" class="ai-badge__line"/>

          <!-- Orbital ring -->
          <circle cx="50" cy="50" r="25" class="ai-badge__orbit" fill="none"/>
        </g>

        <!-- Corner accent markers -->
        <g class="ai-badge__accents">
          <line x1="50" y1="8" x2="50" y2="14" class="ai-badge__accent"/>
          <line x1="85" y1="27" x2="79" y2="30" class="ai-badge__accent"/>
          <line x1="85" y1="65" x2="79" y2="62" class="ai-badge__accent"/>
        </g>
      </svg>

      <!-- Tip Count Badge -->
      @if (hasTips()) {
        <span class="ai-badge__count">{{ tipCount() }}</span>
      }
    </button>
  `,
  styleUrl: './assistente-lightbulb-trigger.scss'
})
export class AssistenteLightbulbTrigger {
  state = input.required<AssistentePanelState>();
  tipCount = input<number>(0);
  triggerClick = output<void>();

  readonly hasTips = computed(() =>
    this.state() === 'success' && this.tipCount() > 0
  );
}
