import { RETRIEVAL_THRESHOLD, Retrieved } from './retrieval';
import { ToolObservation } from './tools';

/** Everything the provider needs to write an answer — already retrieved/fetched. */
export interface GenerateInput {
  readonly question: string;
  readonly retrieved: readonly Retrieved[];
  readonly observations: readonly ToolObservation[];
}

/**
 * The generation seam. The offline provider below composes a grounded answer
 * deterministically so the app (and its evals) run with no credentials; a real
 * Azure provider would implement the same interface and only the prose quality
 * would change — never the grounding or the refusal decision, which happen
 * before generation.
 */
export interface LlmProvider {
  generate(input: GenerateInput): string;
}

/** DI token for the active provider. */
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');

/**
 * Deterministic, offline generation: surface the best-matched entry, fold in any
 * live tool observations, and cite every entry that cleared the threshold.
 */
export class OfflineProvider implements LlmProvider {
  generate(input: GenerateInput): string {
    const grounded = input.retrieved.filter((r) => r.score >= RETRIEVAL_THRESHOLD);
    const parts: string[] = [];
    if (grounded[0]) {
      parts.push(grounded[0].entry.content);
    }
    for (const observation of input.observations) {
      parts.push(observation.summary);
    }
    const sources = grounded.map((r) => r.entry.title).join('; ');
    if (sources) {
      parts.push(`Sources: ${sources}.`);
    }
    return parts.join(' ');
  }
}
