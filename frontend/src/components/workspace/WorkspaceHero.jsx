export default function WorkspaceHero() {
  return (
    <header className="select-none text-center font-sans">
      <p className="flex items-center justify-center gap-2 text-[13px] text-ink-muted">
        <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
        </span>
        Whisper Large v3 engine online
      </p>

      <h1 className="mt-6 text-[40px] font-semibold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[56px]">
        Auto Transcript Maker
      </h1>

      <p className="mx-auto mt-5 max-w-[520px] text-[16px] leading-[1.65] text-ink-muted">
        Paste a link or upload a file. Speech is detected automatically and streams back with frame-accurate timecodes.
      </p>
    </header>
  );
}