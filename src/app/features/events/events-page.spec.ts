import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of } from 'rxjs';

import { EventPage } from '@core/events/event';
import { EventsService } from '@core/events/events.service';
import { EventsPage } from './events-page';

class FakeEvents {
  calls = 0;
  fetch(): Observable<EventPage> {
    this.calls += 1;
    const n = this.calls;
    return of({
      items: [
        {
          id: n,
          at: '2026-08-05T10:00:00.000Z',
          machineTag: `EXT-0${n}`,
          severity: n === 1 ? 'critical' : 'info',
          message: `event ${n}`,
        },
      ],
      total: 3,
    });
  }
}

function setup() {
  const service = new FakeEvents();
  TestBed.configureTestingModule({
    imports: [EventsPage],
    providers: [provideRouter([]), { provide: EventsService, useValue: service }],
  });
  const fixture = TestBed.createComponent(EventsPage);
  fixture.detectChanges();
  return { fixture, service };
}

describe('EventsPage', () => {
  it('loads and renders events with a severity label', () => {
    const { fixture } = setup();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('table tbody tr')).toHaveLength(1);
    expect(el.textContent).toContain('event 1');
    expect(el.textContent).toContain('Critical');
  });

  it('appends the next page on "load more"', () => {
    const { fixture, service } = setup();
    const el = fixture.nativeElement as HTMLElement;
    const more = el.querySelector('.events__more') as HTMLButtonElement;
    expect(more).not.toBeNull();

    more.click();
    fixture.detectChanges();

    expect(service.calls).toBe(2);
    expect(el.querySelectorAll('table tbody tr')).toHaveLength(2);
    expect(el.textContent).toContain('event 2');
  });
});
