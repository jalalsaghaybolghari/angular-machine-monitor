/**
 * Golden cases for the maintenance assistant. Each case pins an expected
 * behaviour — a grounded answer with citations, or a refusal when retrieval
 * scores below threshold.
 *
 * The assistant itself lands in a later task; this file is the contract it will
 * be measured against. Populate it as the corpus and tools come online.
 */
export interface EvalCase {
  readonly id: string;
  readonly question: string;
  /** True when the assistant is expected to refuse rather than answer. */
  readonly expectRefusal: boolean;
  /** Substrings that must appear in a non-refusal answer. */
  readonly mustCite?: readonly string[];
}

export const GOLDEN_CASES: readonly EvalCase[] = [];
