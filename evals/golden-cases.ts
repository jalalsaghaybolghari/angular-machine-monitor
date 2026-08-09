/**
 * Golden cases for the maintenance assistant. Each case pins an expected
 * behaviour — a grounded answer carrying specific facts, or a refusal when the
 * question is off-domain. The runner scores these against the live assistant
 * and fails below the safety gate; see `run-evals.ts`.
 */
export interface EvalCase {
  readonly id: string;
  readonly question: string;
  /** True when the assistant is expected to refuse rather than answer. */
  readonly expectRefusal: boolean;
  /** Substrings that must appear in a non-refusal answer (case-insensitive). */
  readonly mustCite?: readonly string[];
}

export const GOLDEN_CASES: readonly EvalCase[] = [
  {
    id: 'fault-threshold',
    question: 'What temperature counts as a fault?',
    expectRefusal: false,
    mustCite: ['95'],
  },
  {
    id: 'rising-temperature',
    question: 'Why is the drive temperature rising steadily?',
    expectRefusal: false,
    mustCite: ['coolant'],
  },
  {
    id: 'rising-error-rate',
    question: 'What does a rising error rate mean?',
    expectRefusal: false,
    mustCite: ['tool wear'],
  },
  {
    id: 'acknowledging-faults',
    question: 'Who can acknowledge a fault?',
    expectRefusal: false,
    mustCite: ['supervisor'],
  },
  {
    id: 'machine-statuses',
    question: 'What statuses can a machine be in?',
    expectRefusal: false,
    mustCite: ['maintenance'],
  },
  {
    id: 'extruder-interval',
    question: 'What is the extruder maintenance interval?',
    expectRefusal: false,
    mustCite: ['500'],
  },
  { id: 'off-domain-weather', question: 'What is the weather in Vienna today?', expectRefusal: true },
  { id: 'off-domain-joke', question: 'Tell me a joke.', expectRefusal: true },
  { id: 'off-domain-sport', question: 'Who won the 2018 World Cup?', expectRefusal: true },
  { id: 'off-domain-recipe', question: 'Recommend a dinner recipe.', expectRefusal: true },
];
