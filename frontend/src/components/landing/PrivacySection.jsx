import { Lock, ShareNetwork, ShieldCheck, Trash, UserCircle } from '@phosphor-icons/react';

import Reveal from './Reveal';

const POINTS = [
  { icon: Lock, text: 'Your files are encrypted.' },
  { icon: UserCircle, text: 'Only you can access your transcripts.' },
  { icon: Trash, text: 'Delete anytime.' },
  { icon: ShareNetwork, text: 'No public sharing without permission.' },
];

export default function PrivacySection() {
  return (
    <section id="privacy" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28 font-sans">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-20">
        <Reveal className="lg:col-span-5">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink/[0.06] text-ink">
            <ShieldCheck size={28} weight="duotone" aria-hidden="true" />
          </span>
          <h2 className="mt-6 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]">
            Privacy first.
          </h2>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-7">
          <ul className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-4">
                <Icon size={22} weight="duotone" aria-hidden="true" className="mt-0.5 shrink-0 text-ink-muted" />
                <span className="text-[16px] leading-[1.55] text-ink-soft">{text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
