import { useId, useState } from "react";
import {
  YoutubeLogo,
  InstagramLogo,
  FacebookLogo,
  TiktokLogo,
  FileAudio,
  Video,
  Globe,
  ArrowRight,
  ArrowCounterClockwise,
} from "@phosphor-icons/react";

import { truncateFileName } from "../../utils/formatFileName";
import ProviderSelector from "../../components/transcript/ProviderSelector";

const getPlatform = (media) => {
  if (media.type !== "url") {
    const isVideo = media.fileInstance?.type?.startsWith("video/");
    return {
      Icon: isVideo ? Video : FileAudio,
      label: isVideo ? "Video file" : "Audio file",
      cls: "text-ink-muted",
      weight: "duotone",
    };
  }
  const url = media.url || "";
  if (url.includes("youtu"))
    return {
      Icon: YoutubeLogo,
      label: "YouTube",
      cls: "text-red-500",
      weight: "fill",
    };
  if (url.includes("insta"))
    return {
      Icon: InstagramLogo,
      label: "Instagram",
      cls: "text-pink-500",
      weight: "fill",
    };
  if (url.includes("facebook") || url.includes("fb.watch"))
    return {
      Icon: FacebookLogo,
      label: "Facebook",
      cls: "text-blue-500",
      weight: "fill",
    };
  if (url.includes("tiktok"))
    return {
      Icon: TiktokLogo,
      label: "TikTok",
      cls: "text-ink",
      weight: "fill",
    };
  return {
    Icon: Globe,
    label: "Web link",
    cls: "text-ink-muted",
    weight: "duotone",
  };
};

export default function MediaPreviewCard({
  media,
  selectedLanguage,
  onLanguageChange,

  provider,
  onProviderChange,

  onGenerate,
  onReset,
}) {
  const langId = useId();
  const [thumbFailed, setThumbFailed] = useState(false);
 

  const { Icon, label, cls, weight } = getPlatform(media);
  const title = media.title || "Selected media";
  const showThumb = media.thumbnail && !thumbFailed;



  return (
    <section
      className="mx-auto w-full max-w-[760px] text-left font-sans"
      aria-label="Selected media"
    >
      {/* Top row */}
      <div className="mb-6 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] text-ink-muted">
          <Icon size={16} weight={weight} aria-hidden="true" className={cls} />
          {label}
        </span>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-md px-1 text-[13px] text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
          Change media
        </button>
      </div>

      {/* Preview */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-stretch">
        <div className="relative h-[150px] w-full shrink-0 overflow-hidden rounded-xl bg-ink/[0.04] sm:w-[260px]">
          {showThumb ? (
            <img
              src={media.thumbnail}
              alt=""
              loading="lazy"
              onError={() => setThumbFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Icon
                size={40}
                weight="duotone"
                aria-hidden="true"
                className="text-ink-faint"
              />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-6">
          <div className="min-w-0">
            <h2
              className="truncate text-[22px] font-semibold leading-snug tracking-[-0.025em] text-ink"
              title={title}
            >
              {truncateFileName(title)}
            </h2>
            <p
              className="mt-1.5 truncate text-[13px] text-ink-subtle"
              title={media.subtitle || media.url}
            >
              {media.subtitle || media.url || "Ready for transcription"}
            </p>
            <p className="mt-4 text-[13px] text-ink-subtle">
              {[media.duration, media.size].filter(Boolean).join("  ·  ")}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
            <span className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Spoken Language
            </span>
            {/* Sleek Enterprise AI Auto-Detection Badge (Zero Manual Hassle) */}

            <ProviderSelector
              provider={provider}
              setProvider={onProviderChange}
            />
          </div>
        </div>
      </div>

      {/* Primary action */}
      <button
        type="button"
        onClick={onGenerate}
        className="group mt-10 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cta text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
      >
        Generate transcript
        <ArrowRight
          size={15}
          weight="bold"
          aria-hidden="true"
          className="transition-transform duration-150 group-hover:translate-x-0.5"
        />
      </button>
    </section>
  );
}
