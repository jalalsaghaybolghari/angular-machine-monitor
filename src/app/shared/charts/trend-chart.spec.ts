import { TestBed } from '@angular/core/testing';

import { HistoryPoint } from '@core/models/machine';
import { TrendChart } from './trend-chart';

const points: HistoryPoint[] = [
  { t: '2026-08-05T06:00:00.000Z', temperatureC: 60, errorRate: 1 },
  { t: '2026-08-05T07:00:00.000Z', temperatureC: 72, errorRate: 2 },
  { t: '2026-08-05T08:00:00.000Z', temperatureC: 65, errorRate: 1 },
];

function render(pts: HistoryPoint[], threshold: number | null = 95) {
  const fixture = TestBed.createComponent(TrendChart);
  fixture.componentRef.setInput('points', pts);
  fixture.componentRef.setInput('threshold', threshold);
  fixture.componentRef.setInput('label', 'Extruder 1');
  fixture.detectChanges();
  return fixture;
}

describe('TrendChart', () => {
  it('draws a temperature path and a threshold line', () => {
    const el = render(points).nativeElement as HTMLElement;
    const path = el.querySelector('path.chart__line');
    expect(path?.getAttribute('d')).toMatch(/^M/);
    expect(el.querySelector('line.chart__threshold')).not.toBeNull();
  });

  it('exposes an accessible summary and a data table with every point', () => {
    const el = render(points).nativeElement as HTMLElement;
    const svg = el.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toContain('Extruder 1');
    // One row per point in the visually-hidden table.
    expect(el.querySelectorAll('table tbody tr')).toHaveLength(points.length);
  });

  it('omits the threshold line when none is given', () => {
    const el = render(points, null).nativeElement as HTMLElement;
    expect(el.querySelector('line.chart__threshold')).toBeNull();
  });

  it('shows an empty message with fewer than two points', () => {
    const el = render(points.slice(0, 1)).nativeElement as HTMLElement;
    expect(el.querySelector('.chart__empty')).not.toBeNull();
    expect(el.querySelector('svg')).toBeNull();
  });

  it('handles brush pointer events safely without a screen CTM', () => {
    const fixture = render(points);
    const rangeEmitted: unknown[] = [];
    fixture.componentInstance.rangeSelected.subscribe((r) => rangeEmitted.push(r));
    const brush = (fixture.nativeElement as HTMLElement).querySelector('rect.chart__brush')!;

    brush.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    brush.dispatchEvent(new Event('pointermove', { bubbles: true }));
    brush.dispatchEvent(new Event('pointerup', { bubbles: true }));

    // jsdom has no getScreenCTM, so no range resolves — but nothing throws.
    expect(rangeEmitted).toHaveLength(0);
  });
});
