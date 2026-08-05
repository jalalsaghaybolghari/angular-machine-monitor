import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { HistoryPoint } from '@core/models/machine';

const W = 800;
const H = 260;
const PAD = { top: 16, right: 16, bottom: 28, left: 44 } as const;
const PLOT_W = W - PAD.left - PAD.right;
const PLOT_H = H - PAD.top - PAD.bottom;
/** Below this drag width (viewBox units) a brush is treated as a click. */
const MIN_BRUSH = 6;

interface Geometry {
  readonly linePath: string;
  readonly thresholdY: number | null;
  readonly yTop: number;
  readonly yBottom: number;
  readonly startClock: string;
  readonly endClock: string;
  readonly latest: number;
  readonly min: number;
  readonly max: number;
}

/**
 * A hand-rolled SVG temperature trend with brush-to-zoom. No charting library:
 * the point of this component is the SVG and the scaling maths, so a dependency
 * here would be the wrong call.
 *
 * Accessibility: the `<svg>` is `role="img"` with a summarising label, and the
 * same numbers are exposed in a visually-hidden data table. Zoom is a mouse
 * enhancement over that accessible baseline. There is no entry animation, so
 * `prefers-reduced-motion` needs nothing special.
 */
@Component({
  selector: 'mm-trend-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trend-chart.html',
  styleUrl: './trend-chart.scss',
})
export class TrendChart {
  readonly points = input.required<HistoryPoint[]>();
  /** Fault reference line (°C), or null to omit it. */
  readonly threshold = input<number | null>(null);
  /** Context for the accessible label, e.g. the machine name. */
  readonly label = input<string>('');
  /** Emits the selected window (epoch ms) when the user brushes a range. */
  readonly rangeSelected = output<{ from: number; to: number }>();

  private readonly svgRef = viewChild<ElementRef<SVGSVGElement>>('svg');
  private readonly drag = signal<{ x1: number; x2: number } | null>(null);

  protected readonly viewBox = `0 0 ${W} ${H}`;
  protected readonly plot = { x: PAD.left, y: PAD.top, w: PLOT_W, h: PLOT_H } as const;

  protected readonly geo = computed<Geometry | null>(() => {
    const pts = this.points();
    if (pts.length < 2) {
      return null;
    }
    const times = pts.map((p) => Date.parse(p.t));
    const temps = pts.map((p) => p.temperatureC);
    const tMin = times[0];
    const tMax = times[times.length - 1];
    const threshold = this.threshold();

    let lo = Math.min(...temps);
    let hi = Math.max(...temps);
    if (threshold !== null) {
      lo = Math.min(lo, threshold);
      hi = Math.max(hi, threshold);
    }
    const padY = Math.max(1, (hi - lo) * 0.1);
    lo -= padY;
    hi += padY;

    const xOf = (t: number): number => PAD.left + ((t - tMin) / (tMax - tMin || 1)) * PLOT_W;
    const yOf = (v: number): number => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * PLOT_H;

    const linePath = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(times[i]).toFixed(1)},${yOf(temps[i]).toFixed(1)}`)
      .join(' ');

    return {
      linePath,
      thresholdY: threshold !== null ? yOf(threshold) : null,
      yTop: Math.round(hi),
      yBottom: Math.round(lo),
      startClock: clock(tMin),
      endClock: clock(tMax),
      latest: temps[temps.length - 1],
      min: Math.min(...temps),
      max: Math.max(...temps),
    };
  });

  /** The live brush rectangle, or null when not dragging. */
  protected readonly selection = computed(() => {
    const d = this.drag();
    if (!d) {
      return null;
    }
    return { x: Math.min(d.x1, d.x2), width: Math.abs(d.x2 - d.x1) };
  });

  protected readonly summary = computed(() => {
    const g = this.geo();
    if (!g) {
      return '';
    }
    const body = $localize`:@@chart.summary:Temperature trend, latest ${g.latest}:latest: °C, low ${g.min}:min: °C, high ${g.max}:max: °C.`;
    const label = this.label();
    return label ? `${label} — ${body}` : body;
  });

  protected clockOf(t: string): string {
    return clock(Date.parse(t));
  }

  protected onPointerDown(event: PointerEvent): void {
    const x = this.toPlotX(event);
    if (x === null) {
      return;
    }
    (event.target as Element).setPointerCapture?.(event.pointerId);
    this.drag.set({ x1: x, x2: x });
  }

  protected onPointerMove(event: PointerEvent): void {
    const current = this.drag();
    const x = this.toPlotX(event);
    if (!current || x === null) {
      return;
    }
    this.drag.set({ x1: current.x1, x2: x });
  }

  protected onPointerUp(): void {
    const current = this.drag();
    const g = this.geo();
    this.drag.set(null);
    if (!current || !g) {
      return;
    }
    const lo = Math.min(current.x1, current.x2);
    const hi = Math.max(current.x1, current.x2);
    if (hi - lo < MIN_BRUSH) {
      return; // a click, not a range
    }
    const pts = this.points();
    const tMin = Date.parse(pts[0].t);
    const tMax = Date.parse(pts[pts.length - 1].t);
    const fracOf = (px: number): number => (px - PAD.left) / PLOT_W;
    this.rangeSelected.emit({
      from: tMin + fracOf(lo) * (tMax - tMin),
      to: tMin + fracOf(hi) * (tMax - tMin),
    });
  }

  /** Map a pointer event to an x in viewBox units, clamped to the plot. */
  private toPlotX(event: PointerEvent): number | null {
    const svg = this.svgRef()?.nativeElement;
    const ctm = svg?.getScreenCTM?.();
    if (!svg || !ctm) {
      return null;
    }
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    return Math.min(PAD.left + PLOT_W, Math.max(PAD.left, point.x));
  }
}

function clock(ms: number): string {
  return new Date(ms).toISOString().slice(11, 16);
}
