/**
 * The maintenance knowledge base: what a machine *should* do. This is the only
 * thing retrieval searches. Live readings — what a machine *is* doing — come
 * from tools, never from here (see `tools.ts`). Keeping the two apart is what
 * lets the assistant say "the manual says X, and right now it is doing Y".
 *
 * Entries are short and self-contained: the offline provider surfaces the
 * matched entry's text more or less verbatim, so the wording here is the answer
 * an operator reads.
 */
export interface KnowledgeEntry {
  readonly id: string;
  readonly title: string;
  readonly content: string;
}

export const KNOWLEDGE_BASE: readonly KnowledgeEntry[] = [
  {
    id: 'fault-threshold',
    title: 'Fault temperature threshold',
    content:
      'A machine enters a fault when its drive temperature exceeds 95 °C. Below that it runs normally; a sustained reading above it trips the fault state and raises a critical event.',
  },
  {
    id: 'rising-temperature',
    title: 'Rising drive temperature',
    content:
      'A drive temperature that climbs steadily rather than spiking usually means a coolant problem. Check coolant flow, level and the pump before suspecting the drive itself.',
  },
  {
    id: 'rising-error-rate',
    title: 'Rising error rate',
    content:
      'A rising error rate points to tool wear or misalignment on the line. Inspect and replace worn tooling and re-run the calibration cycle before returning the machine to production.',
  },
  {
    id: 'acknowledging-faults',
    title: 'Acknowledging faults',
    content:
      'Only a supervisor can acknowledge a fault. Acknowledging records who signed it off and moves the machine into maintenance so the fault is not double-handled by another shift.',
  },
  {
    id: 'machine-statuses',
    title: 'Machine statuses',
    content:
      'A machine is always in exactly one of four statuses: running, idle, maintenance, or fault. Maintenance is entered by acknowledging a fault; fault is entered automatically on an over-temperature.',
  },
  {
    id: 'extruder-maintenance',
    title: 'Extruder maintenance interval',
    content:
      'Extruder drives need a lubrication and seal check every 500 operating hours. Skipping it is the most common cause of a slow coolant-side temperature climb on the extrusion line.',
  },
  {
    id: 'packaging-jams',
    title: 'Packaging line jams',
    content:
      'Repeated packaging jams show up as a burst of error events without an over-temperature. Clear the infeed, check the film tension, and only then reset the error counter.',
  },
];
