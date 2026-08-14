import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';

import { AssistantAnswer } from '@core/assistant/assistant';
import { AssistantService } from '@core/assistant/assistant.service';
import { AssistantPanel } from './assistant-panel';

const grounded: AssistantAnswer = {
  refused: false,
  answer: 'Run the coolant check before restarting.',
  citations: [{ id: 'kb-1', title: 'Coolant maintenance' }],
  usedTools: [],
};

const refused: AssistantAnswer = {
  refused: true,
  answer: "I don't have anything in the maintenance knowledge base that covers that.",
  citations: [],
  usedTools: [],
};

class FakeAssistant {
  response: AssistantAnswer | null = grounded;
  fails = false;

  ask(): Observable<AssistantAnswer> {
    if (this.fails) {
      return throwError(() => new Error('network error'));
    }
    return of(this.response!);
  }
}

function setup() {
  const fake = new FakeAssistant();
  TestBed.configureTestingModule({
    imports: [AssistantPanel],
    providers: [{ provide: AssistantService, useValue: fake }],
  });
  const fixture = TestBed.createComponent(AssistantPanel);
  fixture.detectChanges();
  return { fixture, fake };
}

function askQuestion(fixture: ReturnType<typeof setup>['fixture'], question = 'Why is it hot?') {
  const el = fixture.nativeElement as HTMLElement;
  const textarea = el.querySelector('textarea')!;
  textarea.value = question;
  textarea.dispatchEvent(new Event('input'));
  el.querySelector('form')!.dispatchEvent(new Event('submit'));
  fixture.detectChanges();
}

describe('AssistantPanel', () => {
  it('shows a grounded answer with its citations', () => {
    const { fixture } = setup();
    askQuestion(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Run the coolant check before restarting.');
    expect(el.querySelector('.assistant__citation')?.textContent).toContain(
      'Coolant maintenance',
    );
    expect(el.querySelector('.assistant__answer--refused')).toBeNull();
  });

  it('marks a refusal distinctly and without citations', () => {
    const { fixture, fake } = setup();
    fake.response = refused;
    askQuestion(fixture);
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.assistant__answer--refused')).not.toBeNull();
    expect(el.querySelector('.assistant__citation')).toBeNull();
  });

  it('shows an alert when the request fails and does not throw', () => {
    const { fixture, fake } = setup();
    fake.fails = true;
    expect(() => askQuestion(fixture)).not.toThrow();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.assistant__error')).not.toBeNull();
  });

  it('does not submit an empty question', () => {
    const { fixture } = setup();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.querySelector('.assistant__answer')).toBeNull();
  });
});
