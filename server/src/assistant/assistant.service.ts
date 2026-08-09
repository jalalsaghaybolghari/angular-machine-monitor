import { Inject, Injectable } from '@nestjs/common';

import { EventsService } from '../events/events.service';
import { TelemetryService } from '../telemetry/telemetry.service';
import { AskRequest, AssistantAnswer } from './assistant.types';
import { LLM_PROVIDER, LlmProvider } from './llm-provider';
import { RETRIEVAL_THRESHOLD, retrieve, shouldRefuse } from './retrieval';
import { ToolObservation, machineStatusObservation, recentEventsObservation } from './tools';

const REFUSAL =
  "I don't have anything in the maintenance knowledge base that covers that, so I won't guess. " +
  'Try asking about faults, drive temperature, error rates, machine statuses or maintenance intervals.';

/**
 * Orchestrates a single question: retrieve grounding, refuse if it is too weak,
 * otherwise gather live tool observations (only when a machine is named) and
 * hand everything to the provider. Retrieval and the refusal decision happen
 * here, before generation — the provider never gets to answer an off-domain
 * question from its own knowledge.
 */
@Injectable()
export class AssistantService {
  constructor(
    private readonly telemetry: TelemetryService,
    private readonly events: EventsService,
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider,
  ) {}

  ask(request: AskRequest): AssistantAnswer {
    const question = (request.question ?? '').trim();
    const retrieved = retrieve(question);

    if (shouldRefuse(retrieved)) {
      return { refused: true, answer: REFUSAL, citations: [], usedTools: [] };
    }

    const observations = this.gatherTools(request.machineTag);
    const answer = this.provider.generate({ question, retrieved, observations });
    const citations = retrieved
      .filter((r) => r.score >= RETRIEVAL_THRESHOLD)
      .map((r) => ({ id: r.entry.id, title: r.entry.title }));

    return { refused: false, answer, citations, usedTools: observations.map((o) => o.tool) };
  }

  /** Live readings for a named machine — the "what is it doing" half. */
  private gatherTools(machineTag?: string): ToolObservation[] {
    if (!machineTag) {
      return [];
    }
    const machine = this.telemetry.list().find((m) => m.tag === machineTag);
    if (!machine) {
      return [];
    }
    const recent = this.events.list({ machineTag, limit: 3 }).items;
    return [machineStatusObservation(machine), recentEventsObservation(machine.tag, recent)];
  }
}
