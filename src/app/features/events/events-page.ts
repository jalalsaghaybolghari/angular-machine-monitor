import { ScrollingModule, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';

import { EVENT_SEVERITIES, EventSeverity, FleetEvent } from '@core/events/event';
import { EventsDataSource } from '@core/events/events-data-source';
import { EventSort, EventsService } from '@core/events/events.service';
import { RelativeTimePipe } from '@shared/pipes/relative-time-pipe';

interface SeverityView {
  readonly glyph: string;
  readonly label: string;
}

/** Row height in px — fixed, as CDK virtual scroll requires (never autosize). */
const ROW_HEIGHT = 44;
const EXPORT_LIMIT = 20_000;

/**
 * The activity log at scale: a CDK virtual-scroll viewport over a server-paged
 * data source, so 12k rows stay a handful of requests and a near-constant DOM.
 *
 * Filter and sort live in the URL (`?machineTag=&severity=&sort=`) so a link or
 * a reload restores the exact view. CSV export is generated client-side from
 * the *filtered* set. Rows carry `aria-rowindex` under an `aria-rowcount`
 * container and are keyboard navigable (arrows, Home/End).
 */
@Component({
  selector: 'mm-events-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ScrollingModule, ReactiveFormsModule, RouterLink, RelativeTimePipe],
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss',
})
export class EventsPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly events = inject(EventsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly viewport = viewChild(CdkVirtualScrollViewport);

  protected readonly rowHeight = ROW_HEIGHT;
  protected readonly severities = EVENT_SEVERITIES;
  protected readonly dataSource = new EventsDataSource(this.events);

  protected readonly form = this.fb.nonNullable.group({
    machineTag: '',
    severity: '' as EventSeverity | '',
    sort: 'newest' as EventSort,
  });

  protected readonly activeIndex = signal(0);
  protected readonly exporting = signal(false);
  protected readonly sort = computed(() => this.form.getRawValue().sort);
  protected readonly now = signal(nowMs());

  constructor() {
    // Seed the form from the URL so a shared link / reload restores the view.
    const params = this.route.snapshot.queryParamMap;
    this.form.patchValue(
      {
        machineTag: params.get('machineTag') ?? '',
        severity: asSeverity(params.get('severity')),
        sort: asSort(params.get('sort')),
      },
      { emitEvent: false },
    );

    this.form.valueChanges.pipe(debounceTime(250), takeUntilDestroyed()).subscribe(() => {
      this.syncUrl();
      this.reload();
    });

    setInterval(() => this.now.set(nowMs()), 5000);
  }

  ngOnInit(): void {
    this.reload();
  }

  protected setSort(column: 'time' | 'severity'): void {
    const current = this.form.getRawValue().sort;
    const next: EventSort =
      column === 'severity'
        ? current === 'severity'
          ? 'newest'
          : 'severity'
        : current === 'newest'
          ? 'oldest'
          : 'newest';
    this.form.controls.sort.setValue(next);
  }

  protected ariaSort(column: 'time' | 'severity'): 'ascending' | 'descending' | 'none' {
    const sort = this.form.getRawValue().sort;
    if (column === 'severity') {
      return sort === 'severity' ? 'descending' : 'none';
    }
    if (sort === 'oldest') {
      return 'ascending';
    }
    return sort === 'newest' ? 'descending' : 'none';
  }

  protected severityView(severity: EventSeverity): SeverityView {
    return SEVERITY_VIEWS[severity];
  }

  protected onKey(event: KeyboardEvent, index: number): void {
    const last = Math.max(0, this.dataSource.total() - 1);
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(last, index + 1);
        break;
      case 'ArrowUp':
        next = Math.max(0, index - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.focusRow(next);
  }

  protected exportCsv(): void {
    this.exporting.set(true);
    const { machineTag, severity, sort } = this.form.getRawValue();
    this.events.fetch({ machineTag, severity, sort, offset: 0, limit: EXPORT_LIMIT }).subscribe({
      next: (page) => {
        downloadCsv(page.items);
        this.exporting.set(false);
      },
      error: () => this.exporting.set(false),
    });
  }

  private reload(): void {
    const { machineTag, severity, sort } = this.form.getRawValue();
    this.activeIndex.set(0);
    this.dataSource.setQuery({ machineTag, severity, sort });
    this.viewport()?.scrollToIndex(0);
  }

  private focusRow(index: number): void {
    this.activeIndex.set(index);
    this.viewport()?.scrollToIndex(index);
    // Let the row render after the scroll, then move focus to it.
    setTimeout(() => {
      const el = this.host.nativeElement.querySelector<HTMLElement>(`[data-index="${index}"]`);
      el?.focus();
    });
  }

  private syncUrl(): void {
    const { machineTag, severity, sort } = this.form.getRawValue();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        machineTag: machineTag || null,
        severity: severity || null,
        sort: sort === 'newest' ? null : sort,
      },
      replaceUrl: true,
    });
  }
}

function nowMs(): number {
  return new Date().getTime();
}

function asSeverity(value: string | null): EventSeverity | '' {
  return value === 'info' || value === 'warning' || value === 'critical' ? value : '';
}

function asSort(value: string | null): EventSort {
  return value === 'oldest' || value === 'severity' ? value : 'newest';
}

function downloadCsv(items: FleetEvent[]): void {
  const header = ['id', 'time', 'machine', 'severity', 'message'];
  const lines = items.map((e) =>
    [e.id, e.at, e.machineTag, e.severity, e.message].map(csvCell).join(','),
  );
  const csv = [header.join(','), ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'events.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const SEVERITY_VIEWS: Record<EventSeverity, SeverityView> = {
  info: { glyph: '•', label: $localize`:@@severity.info:Info` },
  warning: { glyph: '▲', label: $localize`:@@severity.warning:Warning` },
  critical: { glyph: '✖', label: $localize`:@@severity.critical:Critical` },
};
