/**
 * Domain model shared by the fleet dashboard and the telemetry service.
 *
 * These shapes mirror the server's `/api/machines` payload exactly. Keep them
 * in sync by hand for now — a generated client is Phase 2 work and would pull
 * in tooling the low dependency count is meant to avoid.
 */

/** The four states a machine can report. Order matters for the ribbon. */
export type MachineStatus = 'running' | 'idle' | 'maintenance' | 'fault';

export const MACHINE_STATUSES: readonly MachineStatus[] = [
  'running',
  'idle',
  'maintenance',
  'fault',
] as const;

export interface Machine {
  /** Stable identifier, e.g. `EXT-04`. Never changes for a physical unit. */
  readonly tag: string;
  /** Human-facing name shown in the table. */
  readonly name: string;
  /** Production line the machine belongs to, e.g. `Extrusion`. */
  readonly line: string;
  readonly status: MachineStatus;
  /** Drive temperature in °C. */
  readonly temperatureC: number;
  /** Errors per thousand cycles. */
  readonly errorRate: number;
  /** ISO-8601 timestamp of the last sample. */
  readonly updatedAt: string;
  /** Who acknowledged the current fault, or null. */
  readonly acknowledgedBy: string | null;
  /** ISO-8601 time of acknowledgement, or null. */
  readonly acknowledgedAt: string | null;
}

/** One downsampled reading in a machine's history trail. */
export interface HistoryPoint {
  /** ISO-8601 timestamp of the sample. */
  readonly t: string;
  readonly temperatureC: number;
  readonly errorRate: number;
}

/** Drive temperature above which a machine is considered in fault (°C). */
export const FAULT_TEMPERATURE_C = 95;

/** Count of machines in each status — drives the fleet ribbon. */
export type FleetSummary = Record<MachineStatus, number>;

export function emptySummary(): FleetSummary {
  return { running: 0, idle: 0, maintenance: 0, fault: 0 };
}

export function summarise(machines: readonly Machine[]): FleetSummary {
  const summary = emptySummary();
  for (const machine of machines) {
    summary[machine.status] += 1;
  }
  return summary;
}
