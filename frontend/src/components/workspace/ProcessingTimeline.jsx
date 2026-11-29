import { CheckCircle, CircleNotch, Circle } from '@phosphor-icons/react';

const PIPELINE_STEPS = [
  { id: 'upload', label: 'Media received', detail: 'File buffered and validated' },
  { id: 'extract', label: 'Audio extracted', detail: '16 kHz audio, normalized' },
  { id: 'language', label: 'Language set', detail: 'Vocabulary and acoustics calibrated' },
  { id: 'transcribe', label: 'Transcribing speech', detail: 'Whisper Large v3 decoding' },
  { id: 'align', label: 'Aligning timecodes', detail: 'Millisecond boundary alignment' },
  { id: 'ready', label: 'Exports ready', detail: 'SRT, VTT and TXT generated' },
];

export default function ProcessingTimeline({ currentStepIndex = 0, isComplete = false }) {
  return (
    <section className="font-sans text-left" aria-label="Processing steps">
      <h3 className="mb-6 text-[13px] font-medium text-ink-muted">Pipeline</h3>

      <ol className="space-y-5">
        {PIPELINE_STEPS.map((step, idx) => {
          // FIX: Jab isComplete true ho ya step index aage ho, to done dikhaye
          const isDone = isComplete || (currentStepIndex >= 5 ? idx <= currentStepIndex : idx < currentStepIndex);
          const isCurrent = !isComplete && idx === currentStepIndex && currentStepIndex < 5;

          return (
            <li key={step.id} className="flex items-start gap-3.5" aria-current={isCurrent ? 'step' : undefined}>
              <span className="mt-0.5 shrink-0" aria-hidden="true">
                {isDone ? (
                  <CheckCircle size={17} weight="fill" className="text-emerald-500" />
                ) : isCurrent ? (
                  <CircleNotch size={17} weight="bold" className="text-ink motion-safe:animate-spin" />
                ) : (
                  <Circle size={17} weight="regular" className="text-ink-muted/40" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-[14px] leading-tight transition-colors duration-200 ${
                    isCurrent ? 'font-medium text-ink' : isDone ? 'text-ink' : 'text-ink-muted/60'
                  }`}
                >
                  {step.label}
                  <span className="sr-only">{isDone ? ' (done)' : isCurrent ? ' (in progress)' : ' (pending)'}</span>
                </p>
                <p className={`mt-1 text-[13px] ${isCurrent || isDone ? 'text-ink-muted' : 'text-ink-muted/40'}`}>
                  {step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}