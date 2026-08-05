/**
 * Assistant eval runner. Runs every golden case against the live assistant and
 * fails the process if the pass rate falls below the safety gate.
 *
 * The gate is a hard floor, not a target: a regression that drops accuracy
 * below it must break CI. Do not lower `PASS_THRESHOLD` to make a red run
 * green — fix the assistant instead.
 */
import { GOLDEN_CASES } from './golden-cases';

/** Minimum fraction of golden cases that must pass. */
const PASS_THRESHOLD = 0.9;

async function main(): Promise<void> {
  if (GOLDEN_CASES.length === 0) {
    // The assistant feature is not built yet. Report honestly and succeed —
    // there is nothing to regress against. Cases arrive with the assistant.
    console.log('[evals] no golden cases defined yet — assistant not implemented.');
    return;
  }

  // Once the assistant exists, each case is exercised here and scored against
  // PASS_THRESHOLD. Left intentionally unimplemented until that task lands.
  throw new Error(
    `[evals] ${GOLDEN_CASES.length} cases defined but the runner is not wired to an assistant yet.`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });

export { PASS_THRESHOLD };
