// File: frontend/src/components/workspace/MediaPreviewCard.jsx

import { useId, useState, useEffect, useMemo } from "react";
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
import ProviderSelector from "../transcript/ProviderSelector";

const getPlatform = (media) => {
  if (media.type !== "url") {
    const isVideo = media.fileInstance?.type?.startsWith("video/") || /\.(mp4|mov|webm|mkv)$/i.test(media.fileInstance?.name || '');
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
  provider,
  onProviderChange,
  onGenerate,
  onReset,
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [localMediaBlobUrl, setLocalMediaBlobUrl] = useState(null);

  const { Icon, label, cls, weight } = getPlatform(media);
  const title = media.title || "Selected media";

  const rawUrl = media.url || "";
  const file = media.type === "file" ? (media.fileInstance || media.file) : null;
  const isVideoFile = file && (file.type?.startsWith("video/") || /\.(mp4|mov|webm|mkv)$/i.test(file.name));
  const isAudioFile = file && file.type?.startsWith("audio/");

  // Instagram Shortcode
  const instaCode = useMemo(() => {
    const match = rawUrl.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/i);
    return match ? match[1] : null;
  }, [rawUrl]);

  // Facebook Video Check
  const isFacebook = rawUrl.includes("facebook.com") || rawUrl.includes("fb.watch");

  // Local File Object URL for Instant Playback Preview
  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setLocalMediaBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setLocalMediaBlobUrl(null);
  }, [file]);

  return (
    <section
      className="mx-auto w-full max-w-[780px] text-left font-sans select-none"
      aria-label="Selected media"
    >
      {/* Top Header Row */}
      <div className="mb-6 flex items-center justify-between">
        <span className="flex items-center gap-2 text-[13px] text-ink-muted font-mono">
          <Icon size={16} weight={weight} aria-hidden="true" className={cls} />
          {label}
        </span>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-mono text-ink-subtle hover:text-ink transition-colors cursor-pointer"
        >
          <ArrowCounterClockwise size={13} weight="bold" />
          Change media
        </button>
      </div>

      {/* Main Preview Container */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-stretch rounded-3xl bg-surface border border-line p-6 shadow-sm">
        
        {/* ========================================================================= */}
        {/* LEFT BOX: 5-IN-1 ACTIVE MEDIA PREVIEW (Video/Audio Player)                 */}
        {/* ========================================================================= */}
        <div className="relative h-[160px] w-full shrink-0 overflow-hidden rounded-2xl bg-black border border-line sm:w-[260px] flex items-center justify-center shadow-inner">
          
          {/* 1. Local Video File -> REAL VIDEO PLAYER WITH CONTROLS! */}
          {isVideoFile && localMediaBlobUrl ? (
            <video
              src={localMediaBlobUrl}
              controls
              playsInline
              className="h-full w-full object-contain"
            />
          ) : 

          /* 2. Local Audio File -> REAL AUDIO PLAYER! */
          isAudioFile && localMediaBlobUrl ? (
            <div className="h-full w-full flex flex-col items-center justify-center p-3 bg-surface text-center space-y-2">
              <FileAudio size={32} weight="duotone" className="text-blue-500" />
              <audio src={localMediaBlobUrl} controls className="w-full h-8" />
            </div>
          ) : 

          /* 3. Instagram Reel Embed Player */
          instaCode ? (
            <iframe
              src={`https://www.instagram.com/reel/${instaCode}/embed/`}
              className="h-full w-full border-none bg-black"
              title="Instagram Reel Preview"
              allowFullScreen
            />
          ) : 

          /* 4. Facebook Video Embed Player */
          isFacebook ? (
            <iframe
              src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawUrl)}&show_text=false`}
              className="h-full w-full border-none bg-black"
              title="Facebook Video Preview"
              allowFullScreen
            />
          ) : 

          /* 5. YouTube Thumbnail Image with Play Icon */
          media.thumbnail && !thumbFailed ? (
            <div className="relative h-full w-full">
              <img
                src={media.thumbnail}
                alt=""
                loading="lazy"
                onError={() => setThumbFailed(true)}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <div className="h-9 w-9 rounded-full bg-white/90 text-zinc-950 flex items-center justify-center shadow-md">
                  <YoutubeLogo size={18} weight="fill" className="text-red-500" />
                </div>
              </div>
            </div>
          ) : (
            /* Fallback Icon */
            <div className="flex h-full w-full flex-col items-center justify-center text-ink-muted">
              <Icon size={40} weight="duotone" className="text-ink-muted mb-1" />
              <span className="text-[11px] font-mono">Stream Ready</span>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* RIGHT DETAILS COLUMN                                                      */}
        {/* ========================================================================= */}
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="min-w-0">
            <h2
              className="truncate text-[20px] font-bold tracking-tight text-ink"
              title={title}
            >
              {truncateFileName(title)}
            </h2>
            <p
              className="mt-1 truncate text-[12px] font-mono text-ink-muted"
              title={media.subtitle || media.url}
            >
              {media.subtitle || media.url || "Ready for transcription"}
            </p>
            <p className="mt-3 text-[12px] font-mono text-ink-subtle">
              {[media.duration, media.size].filter(Boolean).join("  ·  ")}
            </p>
          </div>

          {/* Clean AI Auto-Detect Badge */}
          <div className="flex items-center justify-between pt-3 border-t border-line">
            <span className="text-[12px] font-mono text-ink-muted">Spoken Language</span>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-elevated border border-line px-2.5 py-1 text-[11px] font-mono text-ink">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>AI Auto-Detect</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FULL-WIDTH PROVIDER / ENGINE SELECTOR (No More Truncation!)               */}
      {/* ========================================================================= */}
      <div className="mt-4">
        <ProviderSelector
          provider={provider}
          setProvider={onProviderChange}
        />
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        onClick={onGenerate}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cta text-[14px] font-medium text-cta-text transition-all duration-150 hover:opacity-90 active:scale-[0.99] cursor-pointer shadow-lg"
      >
        <span>Generate transcript</span>
        <ArrowRight size={15} weight="bold" />
      </button>
    </section>
  );
}