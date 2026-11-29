import { motion, useReducedMotion } from 'framer-motion';

const BARS = [30, 85, 45, 95, 60, 30, 75, 100, 50, 90, 65, 40, 80, 55, 95, 40];

export default function AnimatedWaveform({ isProcessing = true }) {
  const reduceMotion = useReducedMotion();
  const animate = isProcessing && !reduceMotion;

  return (
    // Decorative: status is announced elsewhere, so hide from assistive tech.
    <div className="flex h-8 shrink-0 items-center gap-[3px]" aria-hidden="true">
      {BARS.map((height, i) => (
        <motion.span
          key={i}
          // Animate transform (scaleY) instead of height: no layout work per frame.
          style={{ height: '100%', originY: 0.5 }}
          animate={{
            scaleY: animate ? [height / 100, 0.15, height / 100] : isProcessing ? height / 100 : 0.3,
          }}
          transition={
            animate
              ? { repeat: Infinity, duration: 0.85, delay: i * 0.045, ease: 'easeInOut' }
              : { duration: 0.3 }
          }
          className={`w-[3px] rounded-full transition-colors duration-300 ${
            isProcessing ? 'bg-ink/80' : 'bg-success'
          }`}
        />
      ))}
    </div>
  );
}