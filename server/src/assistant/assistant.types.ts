/** A knowledge-base entry the answer is grounded in. */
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
  /** Names of any live tools consulted (e.g. machine-status). */
  readonly usedTools: string[];
}

/** The client request: a question, optionally about a specific machine. */
export interface AskRequest {
  readonly question?: string;
  readonly machineTag?: string;
}
