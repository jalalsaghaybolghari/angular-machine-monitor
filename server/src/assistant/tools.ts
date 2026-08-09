import { FleetEvent } from '../events/event';
import { Machine } from '../telemetry/machine';

/**
 * A tool's finding about what a machine *is* doing right now. This is the half
 * the knowledge base deliberately does not hold — retrieval says what should
 * happen, tools report what is happening. The assistant fuses the two.
 */
export interface ToolObservation {
  readonly tool: string;
  readonly summary: string;
}

export function machineStatusObservation(machine: Machine): ToolObservation {
  return {
    tool: 'machine-status',
    summary: `Live status: ${machine.tag} reads ${machine.temperatureC} °C at a ${machine.errorRate}‰ error rate and is currently ${machine.status}.`,
  };
}

export function recentEventsObservation(tag: string, events: readonly FleetEvent[]): ToolObservation {
  const recent = events.slice(0, 3).map((e) => e.message);
  return {
    tool: 'recent-events',
    summary: `Recent events for ${tag}: ${recent.length ? recent.join('; ') : 'none'}.`,
  };
}
