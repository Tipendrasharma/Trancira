import { useId, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowUpRight, Copy, Sparkle } from '@phosphor-icons/react';

import { ChatGPTIcon, ClaudeIcon, PerplexityIcon } from '../ui/BrandIcons';
import { countWords, formatTimecode } from '../../utils/transcript';

const TASKS = [
  {
    id: 'summary',
    label: 'Summary',
    instruction: 'Write a clear summary of the transcript below: one short paragraph, then 5 key points.',
  },
  {
    id: 'takeaways',
    label: 'Key takeaways',
    instruction: 'List the main takeaways from the transcript below as short bullet points.',
  },
  {
    id: 'chapters',
    label: 'Chapters',
    timecoded: true,
    instruction:
      'Split the transcript below into chapters. For each chapter, give the start time (use the [mm:ss] markers) and a short title.',
  },
  {
    id: 'qa',
    label: 'Questions',
    instruction:
      'Read the transcript below. First suggest 5 questions I could ask about it, then wait for my questions and answer them using only the transcript.',
  },
];

const PROVIDERS = [
  { id: 'chatgpt', name: 'ChatGPT', host: 'chatgpt.com', url: 'https://chatgpt.com/', Icon: ChatGPTIcon, iconClass: 'text-ink' },
  { id: 'claude', name: 'Claude', host: 'claude.ai', url: 'https://claude.ai/new', Icon: ClaudeIcon, iconClass: '' },
  {
    id: 'perplexity',
    name: 'Perplexity',
    host: 'perplexity.ai',
    url: 'https://www.perplexity.ai/',
    Icon: PerplexityIcon,
    iconClass: '',
  },
];

export default function AskAiPanel({ segments = [], fullText = '' }) {
  const taskGroupId = useId();
  const [taskId, setTaskId] = useState('summary');

  const task = TASKS.find((t) => t.id === taskId) || TASKS[0];

  const plainText = useMemo(
    () => (fullText || segments.map((s) => s.text).join(' ')).trim(),
    [fullText, segments]
  );
  const words = useMemo(() => countWords(plainText), [plainText]);
  const minutes = Math.max(words ? 1 : 0, Math.ceil(words / 200));

  const buildPrompt = () => {
    const body = task.timecoded && segments.length
      ? segments.map((s) => `[${formatTimecode(s.start)}] ${(s.text || '').trim()}`).join('\n')
      : plainText;
    return `${task.instruction}\n\nTranscript:\n"""\n${body}\n"""`;
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildPrompt());
      return true;
    } catch {
      toast.error('Could not copy. Check your browser permissions.');
      return false;
    }
  };

  const openProvider = async (provider) => {
    // Open the tab first, inside the click, so pop-up blockers allow it.
    window.open(provider.url, '_blank', 'noopener,noreferrer');
    if (await copyPrompt()) {
      toast.success(`Copied. Paste it into ${provider.name} (Ctrl+V).`);
    }
  };

  const disabled = words === 0;

  return (
    <section aria-labelledby={`${taskGroupId}-title`} className="font-sans">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`${taskGroupId}-title`} className="flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.025em] text-ink">
            <Sparkle size={20} weight="fill" aria-hidden="true" className="text-accent" />
            Ask AI about this transcript
          </h2>
          <p className="mt-2 max-w-[560px] text-[14px] leading-relaxed text-ink-muted">
            Choose what you want, then pick a tool. Your transcript and instructions are copied to the clipboard and the
            tool opens in a new tab. Paste to start.
          </p>
        </div>
        <p className="text-[13px] tabular-nums text-ink-subtle">
          {words.toLocaleString()} words{minutes ? ` · about ${minutes} min read` : ''}
        </p>
      </div>

      {/* What to ask */}
      <div role="radiogroup" aria-label="What should the AI do" className="mt-6 flex flex-wrap gap-2">
        {TASKS.map((t) => {
          const active = t.id === taskId;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTaskId(t.id)}
              className={`rounded-full px-4 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 ${
                active ? 'bg-cta font-medium text-cta-text' : 'bg-ink/[0.05] text-ink-muted hover:bg-ink/[0.09] hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Where to ask */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PROVIDERS.map((provider) => (
          <button
            key={provider.id}
            type="button"
            disabled={disabled}
            onClick={() => openProvider(provider)}
            className="group flex items-center gap-4 rounded-2xl bg-ink/[0.045] p-4 text-left transition-all duration-150 hover:bg-ink/[0.08] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface shadow-card">
              <provider.Icon size={22} className={provider.iconClass} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium text-ink">{provider.name}</span>
              <span className="block truncate text-[12px] text-ink-subtle">{provider.host}</span>
            </span>
            <ArrowUpRight
              size={16}
              weight="bold"
              aria-hidden="true"
              className="shrink-0 text-ink-subtle transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
            />
            <span className="sr-only">Copies the prompt and opens {provider.name} in a new tab</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <button
          type="button"
          disabled={disabled}
          onClick={async () => (await copyPrompt()) && toast.success('Prompt and transcript copied')}
          className="inline-flex items-center gap-2 rounded-md text-[13px] text-ink-muted underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          <Copy size={14} aria-hidden="true" />
          Copy without opening a tool
        </button>
        {words > 15000 && (
          <p className="text-[12px] text-ink-subtle">
            This transcript is very long. Some tools may not accept all of it in one message.
          </p>
        )}
      </div>
    </section>
  );
}
