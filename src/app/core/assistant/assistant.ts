/** A knowledge-base entry the answer is grounded in. Mirrors the server's `assistant/assistant.types.ts`. */
export interface Citation {
  readonly id: string;
  readonly title: string;
}

/** What the assistant sends back — an answer with sources, or a refusal. */
export interface AssistantAnswer {
  /** True when retrieval scored too low and the assistant declined to guess. */
  readonly refused: boolean;
  readonly answer: string;
  readonly citations: Citation[];
  readonly usedTools: string[];
}
