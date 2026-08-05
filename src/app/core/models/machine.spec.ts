import { Machine, emptySummary, summarise } from './machine';

function machine(tag: string, status: Machine['status']): Machine {
  return {
    tag,
    name: `Machine ${tag}`,
    line: 'Extrusion',
    status,
    temperatureC: 40,
    errorRate: 1,
    updatedAt: '2026-08-05T10:00:00.000Z',
    acknowledgedBy: null,
    acknowledgedAt: null,
  };
}

describe('summarise', () => {
  it('returns an all-zero summary for an empty fleet', () => {
    expect(summarise([])).toEqual(emptySummary());
  });

  it('counts machines by status', () => {
    const fleet = [
      machine('A', 'running'),
      machine('B', 'running'),
      machine('C', 'fault'),
      machine('D', 'maintenance'),
    ];
    expect(summarise(fleet)).toEqual({ running: 2, idle: 0, maintenance: 1, fault: 1 });
  });
});
