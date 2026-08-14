import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AssistantAnswer } from '@core/assistant/assistant';
import { AssistantService } from '@core/assistant/assistant.service';

/**
 * Ask-a-question panel for the retrieval-grounded maintenance assistant.
 * Loaded on interaction (`@defer` in `fleet-page.html`) — an operator glancing
 * at status never pays for this chunk.
 *
 * One question in, one answer out: the server is stateless per request, so
 * this holds no conversation history, just the latest result.
 */
@Component({
  selector: 'mm-assistant-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: './assistant-panel.html',
  styleUrl: './assistant-panel.scss',
})
export class AssistantPanel {
  private readonly fb = inject(FormBuilder);
  private readonly assistant = inject(AssistantService);

  /** Scopes the answer to one machine's live readings, when known. */
  readonly machineTag = input<string>();

  protected readonly form = this.fb.nonNullable.group({
    question: ['', Validators.required],
  });

  protected readonly asking = signal(false);
  protected readonly failed = signal(false);
  protected readonly result = signal<AssistantAnswer | null>(null);

  protected ask(): void {
    if (this.form.invalid || this.asking()) {
      this.form.markAllAsTouched();
      return;
    }
    this.asking.set(true);
    this.failed.set(false);
    const { question } = this.form.getRawValue();
    this.assistant.ask(question, this.machineTag()).subscribe({
      next: (answer) => {
        this.asking.set(false);
        this.result.set(answer);
      },
      error: () => {
        this.asking.set(false);
        this.failed.set(true);
      },
    });
  }
}
