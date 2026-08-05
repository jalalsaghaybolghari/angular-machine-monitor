import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { MachineStatus } from '@core/models/machine';

interface StatusView {
  readonly glyph: string;
  readonly label: string;
  readonly cssClass: string;
}

/**
 * Presentational status pill. Carries meaning three ways — colour, a glyph, and
 * a text label — so it survives colour blindness and greyscale printing
 * (WCAG 1.4.1). Never render status as colour alone anywhere in the app.
 */
@Component({
  selector: 'mm-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [class]="view().cssClass">
      <span class="glyph" aria-hidden="true">{{ view().glyph }}</span>
      <span class="label">{{ view().label }}</span>
    </span>
  `,
  styles: [
    `
      .badge {
        display: inline-flex;
        align-items: center;
        gap: var(--mm-space-2);
        padding: var(--mm-space-1) var(--mm-space-3);
        border-radius: 999px;
        border: 1px solid currentColor;
        font-size: 0.8125rem;
        font-weight: 600;
        white-space: nowrap;
      }
      .glyph {
        font-size: 0.75rem;
        line-height: 1;
      }
      .running {
        color: var(--mm-status-running);
      }
      .idle {
        color: var(--mm-status-idle);
      }
      .maintenance {
        color: var(--mm-status-maintenance);
      }
      .fault {
        color: var(--mm-status-fault);
      }
    `,
  ],
})
export class StatusBadge {
  readonly status = input.required<MachineStatus>();

  protected readonly view = computed<StatusView>(() => STATUS_VIEWS[this.status()]);
}

const STATUS_VIEWS: Record<MachineStatus, StatusView> = {
  running: { glyph: '●', label: $localize`:@@status.running:Running`, cssClass: 'running' },
  idle: { glyph: '◐', label: $localize`:@@status.idle:Idle`, cssClass: 'idle' },
  maintenance: {
    glyph: '⚙',
    label: $localize`:@@status.maintenance:Maintenance`,
    cssClass: 'maintenance',
  },
  fault: { glyph: '▲', label: $localize`:@@status.fault:Fault`, cssClass: 'fault' },
};
