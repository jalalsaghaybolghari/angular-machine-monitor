/** Server-side machine shape. Mirrors the client's `core/models/machine.ts`. */
export type MachineStatus = 'running' | 'idle' | 'maintenance' | 'fault';

export interface Machine {
  tag: string;
  name: string;
  line: string;
  status: MachineStatus;
  temperatureC: number;
  errorRate: number;
  updatedAt: string;
  /** Who acknowledged the current fault, or null. Cleared when it recovers. */
  acknowledgedBy: string | null;
  /** ISO-8601 time of acknowledgement, or null. */
  acknowledgedAt: string | null;
}

/** One downsampled reading in a machine's history trail. */
export interface HistoryPoint {
  /** ISO-8601 timestamp of the sample. */
  t: string;
  temperatureC: number;
  errorRate: number;
}

/** Drive temperature above which a machine is considered in fault (°C). */
export const FAULT_TEMPERATURE_C = 95;
