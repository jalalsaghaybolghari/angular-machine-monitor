import { Injectable, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Observable, Subject, concat, of } from 'rxjs';

import { EventSeverity } from '../events/event';
import { EventsService } from '../events/events.service';
import { HistoryPoint, Machine, MachineStatus } from './machine';

interface LineSeed {
  readonly prefix: string;
  readonly line: string;
  readonly count: number;
  readonly baseTemp: number;
}

const LINES: readonly LineSeed[] = [
  { prefix: 'EXT', line: 'Extrusion', count: 6, baseTemp: 62 },
  { prefix: 'INJ', line: 'Injection', count: 6, baseTemp: 48 },
  { prefix: 'ASM', line: 'Assembly', count: 6, baseTemp: 34 },
  { prefix: 'PKG', line: 'Packaging', count: 6, baseTemp: 30 },
];

/**
 * In-memory telemetry simulator. It seeds a fixed fleet and nudges every
 * machine on a timer so the dashboard visibly moves without any hardware.
 *
 * Faults are sticky: a machine in fault stays in fault until a supervisor
 * acknowledges it, at which point it moves to maintenance. That is what makes
 * the acknowledge action meaningful — an auto-clearing fault would give a
 * supervisor nothing to act on.
 */
@Injectable()
export class TelemetryService implements OnModuleInit, OnModuleDestroy {
  private machines: Machine[] = [];
  private tick = 0;
  private timer?: ReturnType<typeof setInterval>;
  /** Fan-out of fleet snapshots to every open SSE client. */
  private readonly updates = new Subject<Machine[]>();

  constructor(private readonly events: EventsService) {}

  onModuleInit(): void {
    this.machines = seedFleet();
    this.timer = setInterval(() => this.advance(), 3000);
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
    this.updates.complete();
  }

  /** Current snapshot of the whole fleet. */
  list(): Machine[] {
    return this.machines.map((m) => ({ ...m }));
  }

  /**
   * A live stream of fleet snapshots for SSE: the current state immediately,
   * then a fresh snapshot on every tick and every acknowledgement. New clients
   * get the current picture without waiting up to a full tick for the first.
   */
  stream(): Observable<Machine[]> {
    return concat(of(this.list()), this.updates.asObservable());
  }

  /**
   * Record that `username` acknowledged the machine's fault and move it to
   * maintenance. Throws if the tag is unknown.
   */
  acknowledge(tag: string, username: string): Machine {
    const machine = this.machines.find((m) => m.tag === tag);
    if (!machine) {
      throw new NotFoundException(`Unknown machine: ${tag}`);
    }
    machine.status = 'maintenance';
    machine.acknowledgedBy = username;
    machine.acknowledgedAt = new Date().toISOString();
    this.events.record(tag, 'info', `${tag} acknowledged by ${username}`);
    this.updates.next(this.list());
    return { ...machine };
  }

  /**
   * A downsampled temperature/error-rate trail for one machine over
   * `[fromMs, toMs]` at `points` resolution.
   *
   * The trail is a pure function of the tag and the timestamp, anchored on the
   * machine's current readings. That determinism is deliberate: zooming (a
   * refetch of a narrower window at the same point count) must reveal more
   * detail of the *same* curve, not a freshly randomised one.
   */
  history(tag: string, fromMs: number, toMs: number, points: number): HistoryPoint[] {
    const machine = this.machines.find((m) => m.tag === tag);
    if (!machine) {
      throw new NotFoundException(`Unknown machine: ${tag}`);
    }
    const phase = hashString(tag);
    const span = Math.max(1, toMs - fromMs);
    const out: HistoryPoint[] = [];
    for (let i = 0; i < points; i += 1) {
      const frac = points === 1 ? 1 : i / (points - 1);
      const tMs = fromMs + span * frac;
      const temperatureC = round1(
        clamp(
          machine.temperatureC + wave(tMs, phase, 8, 1_800_000) + wave(tMs, phase * 1.7, 3, 400_000),
          20,
          110,
        ),
      );
      const errorRate = round1(clamp(machine.errorRate + wave(tMs, phase * 2.3, 1.5, 1_200_000), 0, 15));
      out.push({ t: new Date(tMs).toISOString(), temperatureC, errorRate });
    }
    return out;
  }

  /** Nudge every machine one step: a little thermal drift, rare status flips. */
  private advance(): void {
    this.tick += 1;
    const stamp = new Date().toISOString();
    const transitions: Array<{ tag: string; from: MachineStatus; to: MachineStatus }> = [];
    this.machines = this.machines.map((m, index) => {
      const drift = wobble(this.tick + index);
      const temperatureC = round1(clamp(m.temperatureC + drift, 20, 110));
      const status = nextStatus(m.status, temperatureC);
      const errorRate = round1(errorRateFor(status, m.errorRate, this.tick + index));
      if (status !== m.status) {
        transitions.push({ tag: m.tag, from: m.status, to: status });
      }
      // A fault that has cleared drops its acknowledgement; a live fault keeps it.
      const acknowledged = status === 'fault' || status === 'maintenance';
      return {
        ...m,
        temperatureC,
        errorRate,
        status,
        updatedAt: stamp,
        acknowledgedBy: acknowledged ? m.acknowledgedBy : null,
        acknowledgedAt: acknowledged ? m.acknowledgedAt : null,
      };
    });
    for (const t of transitions) {
      const view = statusEvent(t.to);
      this.events.record(t.tag, view.severity, `${t.tag} ${view.verb}`);
    }
    this.updates.next(this.list());
  }
}

function seedFleet(): Machine[] {
  const now = new Date().toISOString();
  const machines: Machine[] = [];
  for (const seed of LINES) {
    for (let i = 1; i <= seed.count; i += 1) {
      const n = machines.length;
      const status = SEED_STATUSES[n % SEED_STATUSES.length];
      machines.push({
        tag: `${seed.prefix}-${String(i).padStart(2, '0')}`,
        name: `${seed.line} ${i}`,
        line: seed.line,
        status,
        temperatureC: round1(seed.baseTemp + (n % 5)),
        errorRate: status === 'fault' ? 8.5 : round1((n % 4) * 0.6),
        updatedAt: now,
        acknowledgedBy: null,
        acknowledgedAt: null,
      });
    }
  }
  return machines;
}

// A fixed opening spread so the ribbon shows all four states on first paint.
const SEED_STATUSES: readonly MachineStatus[] = [
  'running',
  'running',
  'running',
  'idle',
  'maintenance',
  'fault',
];

function nextStatus(current: MachineStatus, temperatureC: number): MachineStatus {
  if (current === 'maintenance') {
    return 'maintenance';
  }
  // Sticky: a fault clears only through acknowledgement, never on its own.
  if (current === 'fault') {
    return 'fault';
  }
  if (temperatureC > 95) {
    return 'fault';
  }
  return current;
}

function errorRateFor(status: MachineStatus, previous: number, seed: number): number {
  if (status === 'fault') {
    return clamp(previous + 0.5, 5, 15);
  }
  return clamp(Math.abs(wobble(seed)) * 2, 0, 4);
}

// Deterministic pseudo-noise in roughly [-1.5, 1.5]; no Math.random so a boot
// is reproducible and tests are stable.
function wobble(seed: number): number {
  return Math.sin(seed * 12.9898) * 1.5;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Map a machine's new status to an event severity and verb. */
function statusEvent(to: MachineStatus): { severity: EventSeverity; verb: string } {
  switch (to) {
    case 'fault':
      return { severity: 'critical', verb: 'entered fault' };
    case 'maintenance':
      return { severity: 'warning', verb: 'moved to maintenance' };
    case 'idle':
      return { severity: 'info', verb: 'reported idle' };
    case 'running':
      return { severity: 'info', verb: 'returned to running' };
  }
}

/** Small stable integer from a string, to seed a machine's history phase. */
function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 100_000;
  }
  return hash;
}

/** Deterministic zero-mean oscillation, so history is reproducible per (tag, t). */
function wave(tMs: number, phase: number, amplitude: number, periodMs: number): number {
  return amplitude * Math.sin(tMs / periodMs + phase);
}
