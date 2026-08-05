import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formats an ISO timestamp as "3s ago", "5m ago", relative to a `now` that the
 * caller passes in explicitly.
 *
 * It is a PURE pipe on purpose. `now` is an argument, not `Date.now()` read
 * inside — that keeps it deterministic and testable, and lets one ticking
 * signal drive every relative time on the page. Do not make it impure.
 */
@Pipe({ name: 'relativeTime' })
export class RelativeTimePipe implements PipeTransform {
  transform(value: string | null | undefined, now: number): string {
    if (!value) {
      return '';
    }
    const then = Date.parse(value);
    if (Number.isNaN(then)) {
      return '';
    }
    const seconds = Math.max(0, Math.round((now - then) / 1000));
    if (seconds < 60) {
      return $localize`:@@relativeTime.seconds:${seconds}:count: s ago`;
    }
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) {
      return $localize`:@@relativeTime.minutes:${minutes}:count: min ago`;
    }
    const hours = Math.round(minutes / 60);
    return $localize`:@@relativeTime.hours:${hours}:count: h ago`;
  }
}
