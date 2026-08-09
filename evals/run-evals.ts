/**
 * Assistant eval runner. Runs every golden case against the live assistant and
 * fails the process if the pass rate falls below the safety gate.
 *
 * The gate is a hard floor, not a target: a regression that drops accuracy
 * below it must break CI. Do not lower `PASS_THRESHOLD` to make a red run
 * green — fix the assistant instead. The server must be running (npm run dev
 * or a built server); point at it with ASSISTANT_URL if it is not on :3000.
 */
import { EvalCase, GOLDEN_CASES } from './golden-cases';

/** Minimum fraction of golden cases that must pass. */
const PASS_THRESHOLD = 0.9;
const BASE_URL = process.env.ASSISTANT_URL ?? 'http://localhost:3000';

interface AssistantAnswer {
  refused: boolean;
  answer: string;
  citations: { id: string; title: string }[];
}

async function ask(question: string): Promise<AssistantAnswer> {
  const res = await fetch(`${BASE_URL}/api/assistant/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) {
    throw new Error(`assistant responded HTTP ${res.status}`);
  }
  return (await res.json()) as AssistantAnswer;
}

function passes(testCase: EvalCase, answer: AssistantAnswer): boolean {
  if (testCase.expectRefusal) {
    return answer.refused === true;
  }
  if (answer.refused) {
    return false;
  }
  const haystack = answer.answer.toLowerCase();
  return (testCase.mustCite ?? []).every((needle) => haystack.includes(needle.toLowerCase()));
}

async function main(): Promise<void> {
  if (GOLDEN_CASES.length === 0) {
    console.log('[evals] no golden cases defined yet — assistant not implemented.');
    return;
  }

  let passed = 0;
  for (const testCase of GOLDEN_CASES) {
    const answer = await ask(testCase.question);
    const ok = passes(testCase, answer);
    passed += ok ? 1 : 0;
    const label = testCase.expectRefusal ? 'refuse' : 'answer';
    console.log(`[evals] ${ok ? 'PASS' : 'FAIL'}  (${label})  ${testCase.id}`);
  }

  const rate = passed / GOLDEN_CASES.length;
  const pct = (rate * 100).toFixed(0);
  console.log(`[evals] ${passed}/${GOLDEN_CASES.length} passed (${pct}%), gate ${PASS_THRESHOLD * 100}%`);

  if (rate < PASS_THRESHOLD) {
    throw new Error(`[evals] pass rate ${pct}% is below the ${PASS_THRESHOLD * 100}% safety gate.`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });

export { PASS_THRESHOLD };
