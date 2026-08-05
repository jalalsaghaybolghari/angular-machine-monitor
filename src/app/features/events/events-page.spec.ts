import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { EventPage } from '@core/events/event';
import { EventsService } from '@core/events/events.service';
import { EventsPage } from './events-page';

class FakeEvents {
  fetch(): Observable<EventPage> {
    return of({
      items: [
        {
          id: 1,
          at: '2026-08-05T10:00:00.000Z',
          machineTag: 'EXT-01',
          severity: 'critical',
          message: 'EXT-01 entered fault',
        },
      ],
      total: 3,
    });
  }
}

function setup() {
  TestBed.configureTestingModule({
    imports: [EventsPage],
    providers: [provideRouter([]), { provide: EventsService, useValue: new FakeEvents() }],
  });
  const fixture = TestBed.createComponent(EventsPage);
  fixture.detectChanges();
  return fixture;
}

describe('EventsPage', () => {
  it('shows the total match count from the service', () => {
    const fixture = setup();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('3 events match');
  });

  it('toggles the time sort between newest and oldest', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance as unknown as {
      setSort(c: 'time' | 'severity'): void;
      form: { getRawValue(): { sort: string } };
    };
    expect(cmp.form.getRawValue().sort).toBe('newest');
    cmp.setSort('time');
    expect(cmp.form.getRawValue().sort).toBe('oldest');
    cmp.setSort('severity');
    expect(cmp.form.getRawValue().sort).toBe('severity');
  });

  it('reflects sort direction in aria-sort and handles arrow keys', () => {
    const fixture = setup();
    const cmp = fixture.componentInstance as unknown as {
      setSort(c: 'time' | 'severity'): void;
      ariaSort(c: 'time' | 'severity'): string;
      onKey(e: Partial<KeyboardEvent>, i: number): void;
      activeIndex(): number;
    };
    expect(cmp.ariaSort('time')).toBe('descending');
    cmp.setSort('time');
    expect(cmp.ariaSort('time')).toBe('ascending');
    cmp.setSort('severity');
    expect(cmp.ariaSort('severity')).toBe('descending');
    expect(cmp.ariaSort('time')).toBe('none');

    const key = (k: string) => cmp.onKey({ key: k, preventDefault: () => undefined }, 0);
    key('ArrowDown');
    key('End');
    key('Home');
    key('x'); // ignored
    expect(cmp.activeIndex()).toBe(0);
  });

  it('exports the filtered set to CSV without throwing', () => {
    const url = URL as unknown as { createObjectURL: () => string; revokeObjectURL: () => void };
    url.createObjectURL = () => 'blob:mock';
    url.revokeObjectURL = () => undefined;
    const fixture = setup();
    const cmp = fixture.componentInstance as unknown as {
      exportCsv(): void;
      exporting(): boolean;
    };
    expect(() => cmp.exportCsv()).not.toThrow();
    expect(cmp.exporting()).toBe(false); // fake fetch resolves synchronously
  });
});
