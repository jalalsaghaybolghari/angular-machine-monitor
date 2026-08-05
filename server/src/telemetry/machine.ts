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
}
