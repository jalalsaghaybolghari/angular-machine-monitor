import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';

import { EVENT_SEVERITIES, EventSeverity, FleetEvent } from '@core/events/event';
import { EventsService } from '@core/events/events.service';
import { RelativeTimePipe } from '@shared/pipes/relative-time-pipe';

interface SeverityView {
  readonly glyph: string;
  readonly label: string;
}

const PAGE_SIZE = 50;

/**
 * The activity log: what happened across the fleet, newest first. The dashboard
 * shows *now*; this is where a shift lead investigates *what happened*.
 *
 * Filtering is a typed reactive form bridged to the fetch through a debounced
 * RxJS pipe (a text keystroke is an edge, so it is RxJS, not a signal). Paging
 * is server-side — "load more" appends the next page rather than pulling
 * everything, so the endpoint stays honest about volume.
 */
@Component({
  selector: 'mm-events-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, RelativeTimePipe],
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss',
})
export class EventsPage implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly events = inject(EventsService);

  protected readonly severities = EVENT_SEVERITIES;
  protected readonly form = this.fb.nonNullable.group({
    machineTag: '',
    severity: '' as EventSeverity | '',
  });

  private offset = 0;

  protected readonly items = signal<FleetEvent[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly hasMore = computed(() => this.items().length < this.total());

  protected readonly now = signal(nowMs());
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    // A keystroke is an edge — debounce it, and reset to the first page.
    this.form.valueChanges.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => this.reload());
  }

  ngOnInit(): void {
    this.reload();
    this.timer = setInterval(() => this.now.set(nowMs()), 5000);
  }

  ngOnDestroy(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
    }
  }

  protected reload(): void {
    this.offset = 0;
    this.fetch('replace');
  }

  protected loadMore(): void {
    this.offset += PAGE_SIZE;
    this.fetch('append');
  }

  protected severityView(severity: EventSeverity): SeverityView {
    return SEVERITY_VIEWS[severity];
  }

  private fetch(mode: 'replace' | 'append'): void {
    this.loading.set(true);
    const { machineTag, severity } = this.form.getRawValue();
    this.events.fetch({ machineTag, severity, offset: this.offset, limit: PAGE_SIZE }).subscribe({
      next: (page) => {
        this.items.update((current) =>
          mode === 'append' ? [...current, ...page.items] : page.items,
        );
        this.total.set(page.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}

function nowMs(): number {
  return new Date().getTime();
}

const SEVERITY_VIEWS: Record<EventSeverity, SeverityView> = {
  info: { glyph: '•', label: $localize`:@@severity.info:Info` },
  warning: { glyph: '▲', label: $localize`:@@severity.warning:Warning` },
  critical: { glyph: '✖', label: $localize`:@@severity.critical:Critical` },
};
