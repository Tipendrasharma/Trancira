import { motion, useReducedMotion } from 'framer-motion';

import IngestPanel from './IngestPanel';
import ThemedShot from './ThemedShot';
import videosync from '../../assets/video-sync.webp';

export default function HeroSection() {
  const reduceMotion = useReducedMotion();

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <section className="relative px-6 pb-8 pt-36 text-center sm:pt-44">
      <motion.p
        {...enter(0)}
        className="inline-flex items-center gap-2 rounded-full bg-ink/[0.05] px-3.5 py-1.5 text-[13px] text-ink-muted"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
        Powered by Whisper Large v3
      </motion.p>

      <motion.h1
        {...enter(0.05)}
        className="mx-auto mt-7 max-w-[900px] text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[68px] lg:text-[80px]"
      >
        Turn any video or audio into a transcript.
      </motion.h1>

      <motion.p
        {...enter(0.1)}
        className="mx-auto mt-6 max-w-[640px] text-[17px] leading-[1.6] text-ink-muted sm:text-[19px]"
      >
        Paste a link or upload a file. Get a timecoded transcript you can search, follow along with the video, and
        export as SRT, VTT or TXT.
      </motion.p>

      {/* The working input: this is the first thing a visitor can use */}
      <motion.div {...enter(0.16)} className="mt-12">
        <IngestPanel />
      </motion.div>

      {/* Product shot, cropped and faded into the page */}
      <motion.div {...enter(0.24)} className="relative mx-auto mt-24 max-w-[1000px]">
        <div className="max-h-[520px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
          <ThemedShot
            src={videosync}
            alt="A YouTube video playing next to its transcript, with the current line highlighted"
            width={1523}
            height={846}
          />
        </div>
      </motion.div>
    </section>
  );
}