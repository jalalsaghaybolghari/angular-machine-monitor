import { KNOWLEDGE_BASE, KnowledgeEntry } from './knowledge-base';

/**
 * A single retrieved entry and how well it matched the question, in [0, 1].
 */
export interface Retrieved {
  readonly entry: KnowledgeEntry;
  readonly score: number;
}

/**
 * Below this top score the assistant refuses rather than answers. The point is
 * to catch off-domain questions ("what's the weather?") that share no
 * vocabulary with the corpus — answering those from model knowledge is the
 * failure mode the refusal gate exists to prevent. Do not lower it to make the
 * assistant chattier.
 */
export const RETRIEVAL_THRESHOLD = 0.5;

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from', 'how',
  'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'should', 'that', 'the', 'to', 'what',
  'when', 'which', 'why', 'with', 'you', 'your',
]);

/**
 * Score every entry against the question and return them best-first. Score is
 * the fraction of meaningful question terms that appear in the entry, so an
 * off-domain question (no shared terms) scores 0 and will be refused.
 */
export function retrieve(question: string, limit = 3): Retrieved[] {
  const terms = tokenize(question);
  if (terms.length === 0) {
    return [];
  }
  const unique = [...new Set(terms)];
  return KNOWLEDGE_BASE.map((entry) => {
    const haystack = new Set(tokenize(`${entry.title} ${entry.content}`));
    const hits = unique.filter((term) => haystack.has(term)).length;
    return { entry, score: hits / unique.length };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** True when the best match is too weak to answer from. */
export function shouldRefuse(results: readonly Retrieved[]): boolean {
  return results.length === 0 || results[0].score < RETRIEVAL_THRESHOLD;
}

function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
    (word) => word.length > 1 && !STOP_WORDS.has(word),
  );
}
