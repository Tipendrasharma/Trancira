import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { WarningCircle, CircleNotch } from '@phosphor-icons/react';

import { truncateFileName } from '../../utils/formatFileName';

export default function DeleteModal({ isOpen, onClose, onConfirm, isDeleting, fileName }) {
  const reduceMotion = useReducedMotion();
  const titleId = useId();
  const descId = useId();

  const panelRef = useRef(null);
  const cancelRef = useRef(null);

  // Latest values for the keydown handler, so the open/close effect only depends on `isOpen`.
  const isDeletingRef = useRef(isDeleting);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    isDeletingRef.current = isDeleting;
    onCloseRef.current = onClose;
  });

  // Open: lock scroll, focus the safe action, trap Tab, close on Escape, restore focus on close.
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (!isDeletingRef.current) {
          e.stopPropagation();
          onCloseRef.current?.();
        }
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = panelRef.current?.querySelectorAll('button:not([disabled])');
      if (!focusable || focusable.length === 0) {
        e.preventDefault();
        panelRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  // Buttons disable while deleting, so keep focus inside the dialog.
  useEffect(() => {
    if (isOpen && isDeleting) panelRef.current?.focus();
  }, [isOpen, isDeleting]);

  if (typeof document === 'undefined') return null;

  const backdropMotion = reduceMotion
    ? {}
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };

  const panelMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, scale: 0.97, y: 10 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.97, y: 6 },
        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
      };

  return createPortal(
    // AnimatePresence stays mounted so the exit animation can play.
    <AnimatePresence>
      {isOpen && (
        <div key="delete-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            {...backdropMotion}
            aria-hidden="true"
            onClick={!isDeleting ? onClose : undefined}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm dark:bg-black/70"
          />

          {/* Dialog */}
          <motion.div
            {...panelMotion}
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            tabIndex={-1}
            className="relative z-10 w-full max-w-[440px] rounded-[22px] bg-popover p-7 shadow-modal outline-none sm:p-8"
          >
            {/* Soft red light behind the icon */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 left-0 h-40 w-64 rounded-full bg-danger/10 blur-3xl"
            />

            <div className="relative">
              <WarningCircle size={30} weight="duotone" className="text-danger" aria-hidden="true" />

              <h2 id={titleId} className="mt-5 text-[22px] font-semibold tracking-[-0.03em] text-ink">
                Delete this transcript?
              </h2>

              <p id={descId} className="mt-3 text-[14px] leading-relaxed text-ink-muted [overflow-wrap:anywhere]">
                <span className="font-medium text-ink" title={fileName}>
                  {truncateFileName(fileName)}
                </span>{' '}
                and all of its segments and exports will be permanently removed. This cannot be undone.
              </p>

              <div className="mt-8 flex items-center justify-end gap-2.5">
                <button
                  ref={cancelRef}
                  type="button"
                  onClick={onClose}
                  disabled={isDeleting}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-ink/[0.07] px-5 text-[14px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.12] hover:text-ink active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={isDeleting}
                  aria-busy={isDeleting}
                  className="inline-flex h-11 min-w-[104px] items-center justify-center gap-2 rounded-full bg-danger-solid px-6 text-[14px] font-medium text-white transition-all duration-150 hover:bg-danger-solid/90 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/60 focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
                >
                  {isDeleting ? (
                    <>
                      <CircleNotch size={16} weight="bold" className="motion-safe:animate-spin" aria-hidden="true" />
                      Deleting
                    </>
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}