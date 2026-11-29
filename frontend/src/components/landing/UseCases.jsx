import { BookOpenText, Briefcase, GraduationCap, Microphone, VideoCamera } from '@phosphor-icons/react';

import Reveal from './Reveal';

const CASES = [
  { icon: VideoCamera, title: 'Content creators', text: 'Reuse videos as blogs.' },
  { icon: GraduationCap, title: 'Students', text: 'Convert lectures into notes.' },
  { icon: Microphone, title: 'Podcasters', text: 'Turn every episode into a transcript.' },
  { icon: Briefcase, title: 'Businesses', text: 'Meeting notes and documentation.' },
  { icon: BookOpenText, title: 'Researchers', text: 'Search thousands of words instantly.' },
];

export default function UseCases() {
  return (
    <section id="use-cases" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28 font-sans">
      <Reveal className="max-w-[640px]">
        <p className="text-[13px] font-medium text-ink-subtle">Use cases</p>
        <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]">
          Built for people who work with spoken words.
        </h2>
      </Reveal>

      <ul className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {CASES.map(({ icon: Icon, title, text }, index) => (
          <Reveal key={title} delay={index * 0.06}>
            <li className="group h-full list-none rounded-3xl bg-surface p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-pop">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/[0.06] text-ink transition-colors duration-300 group-hover:bg-cta group-hover:text-cta-text">
                <Icon size={22} weight="duotone" aria-hidden="true" />
              </span>
              <h3 className="mt-6 text-[16px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
              <p className="mt-2 text-[14px] leading-[1.65] text-ink-muted">{text}</p>
            </li>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}