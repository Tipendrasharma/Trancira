import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";
import {
  MagnifyingGlass,
  Trash,
  DownloadSimple,
  FileAudio,
  Video,
  YoutubeLogo,
  InstagramLogo,
  FacebookLogo,
  Globe,
  Copy,
  Check,
  Plus,
  PushPin
} from "@phosphor-icons/react";

import { transcriptService } from "../../services/transcript/transcript.service";
import DeleteModal from "../../components/transcript/DeleteModal";
import { notifyTranscriptsChanged } from "../../utils/liveEvents";

const SOURCE_FILTERS = [
  { id: "all", label: "All" },
  { id: "youtube", label: "YouTube" },
  { id: "social", label: "Social video" },
  { id: "audio", label: "Uploaded files" },
];

const EXPORT_FORMATS = ["srt", "vtt", "txt"];

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const normalizeList = (data) =>
  Array.isArray(data) ? data : data?.transcripts || data?.data || [];

// Turns raw URLs into readable topics.
// =============================================================================
// SMART REAL TITLE & CHANNEL RESOLVER (YouTube Title + Channel Name)
// =============================================================================

// 1. Asli Video Title nikaalta hai (e.g. "Stock Market in 2027" ya "Introduction Video Hindi")
const getSmartTitle = (item) => {
  // A. Agar database me asli YouTube title save hai to wahi return karein
  if (item.title && !item.title.startsWith("http")) {
    return item.title;
  }

  // B. Agar uploaded file hai (e.g. interview.mp3)
  if (item.originalFileName && !item.originalFileName.startsWith("http")) {
    return item.originalFileName;
  }

  // C. Fallback: Agar title nahi hai to transcript ke shuruati shabdon se title banayein
  if (item.transcript && item.transcript.trim().length > 0) {
    const words = item.transcript.trim().split(/\s+/).slice(0, 6).join(" ");
    return words.charAt(0).toUpperCase() + words.slice(1) + "...";
  }

  // D. Fallback: Clean domain name
  try {
    const rawUrl = item.sourceUrl || item.originalFileName || "";
    const url = new URL(rawUrl);
    return `Recording from ${url.hostname.replace("www.", "")}`;
  } catch {
    return "Online media stream";
  }
};

// 2. Creator / Channel Name subtext me dikhata hai (e.g. "Page3artist · YouTube")
const getSubtext = (item) => {
  // Agar YouTube creator/channel name maujood hai to use dikhayein
  if (item.channelName) {
    return `${item.channelName} · YouTube`;
  }

  // Agar URL hai
  if (item.source === "video-url") {
    try {
      const rawUrl = item.sourceUrl || item.originalFileName || "";
      const url = new URL(rawUrl);
      return `${url.hostname.replace("www.", "")}`;
    } catch {
      return "Online video link";
    }
  }

  return item.source?.replace("-", " ") || "Uploaded file";
};

const renderSourceIcon = (source, name = "") => {
  const common = { size: 18, "aria-hidden": true };
  if (source === "video-url") {
    if (name.includes("youtu"))
      return <YoutubeLogo {...common} weight="fill" className="text-red-500" />;
    if (name.includes("insta"))
      return (
        <InstagramLogo {...common} weight="fill" className="text-pink-500" />
      );
    if (name.includes("facebook"))
      return (
        <FacebookLogo {...common} weight="fill" className="text-blue-500" />
      );
    return <Globe {...common} weight="duotone" className="text-ink-muted" />;
  }
  if (source === "video-file")
    return <Video {...common} weight="duotone" className="text-ink-muted" />;
  return <FileAudio {...common} weight="duotone" className="text-ink-muted" />;
};

const iconButton =
  "rounded-lg p-2 text-ink-subtle transition-colors hover:bg-ink/[0.08] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25";

export default function TranscriptHistory() {
  const reduceMotion = useReducedMotion();

  const [transcripts, setTranscripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSource, setSelectedSource] = useState("all"); // 'all' | 'youtube' | 'social' | 'audio'
  const [sortBy, setSortBy] = useState("newest"); // 'newest' | 'oldest' | 'alpha'

  const [copiedId, setCopiedId] = useState(null);
  const [downloadDropdownId, setDownloadDropdownId] = useState(null);
  const [selectedDelete, setSelectedDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const searchInputRef = useRef(null);
  const requestIdRef = useRef(0);

  // One fetch path for both history and search. Late responses from older requests are ignored.
  const fetchTranscripts = useCallback(async (query) => {
    const requestId = ++requestIdRef.current;
    try {
      setLoading(true);
      const data = query
        ? await transcriptService.searchTranscript(query)
        : await transcriptService.getTranscriptHistory();
      if (requestId !== requestIdRef.current) return;
      setTranscripts(normalizeList(data));
    } catch {
      if (requestId !== requestIdRef.current) return;
      toast.error(query ? "Search failed" : "Could not load your transcripts");
      if (!query) setTranscripts([]);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  // Initial load + debounced search (empty query loads full history).
  useEffect(() => {
    const query = searchQuery.trim();
    const timer = setTimeout(() => fetchTranscripts(query), query ? 350 : 0);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchTranscripts]);

  // "/" focuses search, unless the user is already typing somewhere.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      const tag = el?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        el?.isContentEditable
      )
        return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close the export menu on outside click or Escape.
  useEffect(() => {
    if (!downloadDropdownId) return;
    const onPointerDown = (e) => {
      if (!e.target.closest?.("[data-export-menu]"))
        setDownloadDropdownId(null);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setDownloadDropdownId(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [downloadDropdownId]);

  // Filter & sort
  const processedTranscripts = useMemo(() => {
    let result = [...transcripts];

    if (selectedSource !== "all") {
      result = result.filter((item) => {
        if (selectedSource === "youtube")
          return (
            item.source === "video-url" &&
            item.originalFileName?.includes("youtu")
          );
        if (selectedSource === "social")
          return (
            item.source === "video-url" &&
            !item.originalFileName?.includes("youtu")
          );
        if (selectedSource === "audio")
          return item.source === "audio-file" || item.source === "video-file";
        return true;
      });
    }

    if (sortBy === "newest") {
      result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === "oldest") {
      result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === "alpha") {
      result.sort((a, b) => getSmartTitle(a).localeCompare(getSmartTitle(b)));
    }

    return result;
  }, [transcripts, selectedSource, sortBy]);

  const handleCopy = async (id, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Transcript copied");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleDownload = async (id, format, fileName) => {
    setDownloadDropdownId(null);
    try {
      toast.loading(`Preparing .${format}`, { id: "asset-dl" });
      await transcriptService.downloadTranscript(
        id,
        format,
        fileName || "transcript",
      );
      toast.success("Downloaded", { id: "asset-dl" });
    } catch {
      toast.error("Download failed", { id: "asset-dl" });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedDelete) return;
    setIsDeleting(true);
    try {
      await transcriptService.deleteTranscript(selectedDelete._id);
      setTranscripts((prev) =>
        prev.filter((item) => item._id !== selectedDelete._id),
      );
      toast.success("Transcript removed");
      notifyTranscriptsChanged();
      setSelectedDelete(null);
    } catch {
      toast.error("Delete failed");
    } finally {
      setIsDeleting(false);
    }
  };

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-12 font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      {/* Header */}
      <motion.header
        {...enter(0)}
        className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end"
      >
        <div>
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex items-center gap-2 text-[13px] text-ink-subtle select-none"
          >
            <span>Studio</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink-soft">
              Transcripts
            </span>
          </nav>
          <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">
            Transcripts
          </h1>
          <p className="mt-3 text-[15px] text-ink-muted">
            {loading && transcripts.length === 0
              ? "Loading your library"
              : `${transcripts.length} ${transcripts.length === 1 ? "transcript" : "transcripts"} in your library`}
          </p>
        </div>

        <Link
          to="/dashboard"
          className="group inline-flex h-11 items-center gap-2 self-start rounded-full bg-cta px-5 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:self-auto"
        >
          <Plus size={14} weight="bold" aria-hidden="true" />
          New transcript
        </Link>
      </motion.header>

      {/* Controls */}
      <motion.div {...enter(0.06)} className="mb-8 space-y-5">
        <div className="relative">
          <MagnifyingGlass
            size={17}
            weight="regular"
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-subtle"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by topic, words, or link"
            aria-label="Search transcripts"
            className="h-12 w-full rounded-xl bg-ink/[0.045] pl-11 pr-20 text-[14px] text-ink outline-none transition-colors duration-150 placeholder:text-ink-faint hover:bg-ink/[0.07] focus:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-ink/25 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                searchInputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[13px] text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              Clear
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-md bg-ink/[0.07] px-2 py-0.5 font-sans text-[12px] text-ink-subtle"
            >
              /
            </kbd>
          )}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {SOURCE_FILTERS.map((tab) => {
              const active = selectedSource === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedSource(tab.id)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 ${
                    active
                      ? "bg-cta font-medium text-cta-text"
                      : "text-ink-muted hover:bg-ink/[0.07] hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <label className="flex shrink-0 items-center gap-2 self-end text-[13px] text-ink-subtle sm:self-auto">
            Sort by
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="cursor-pointer rounded-lg bg-ink/[0.045] px-2.5 py-1.5 text-[13px] text-ink outline-none transition-colors hover:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="alpha">Topic (A to Z)</option>
            </select>
          </label>
        </div>
      </motion.div>

      {/* List */}
      {loading ? (
        <div
          className="space-y-2"
          aria-busy="true"
          aria-label="Loading transcripts"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-[76px] rounded-xl bg-ink/[0.035] motion-safe:animate-pulse"
            />
          ))}
        </div>
      ) : processedTranscripts.length === 0 ? (
        <div className="py-24 text-center">
          <MagnifyingGlass
            size={28}
            weight="regular"
            aria-hidden="true"
            className="mx-auto text-ink-faint"
          />
          <h2 className="mt-5 text-[18px] font-semibold tracking-tight text-ink">
            Nothing here yet
          </h2>
          <p className="mx-auto mt-2 max-w-[360px] text-[14px] leading-relaxed text-ink-subtle">
            {searchQuery
              ? `No transcripts match "${searchQuery}".`
              : selectedSource !== "all"
                ? "No transcripts in this category."
                : "Import a video link or an audio file to create your first transcript."}
          </p>
          {!searchQuery && selectedSource === "all" && (
            <Link
              to="/dashboard"
              className="mt-6 inline-block rounded-sm text-[14px] font-medium text-ink-soft underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              Create a transcript
            </Link>
          )}
        </div>
      ) : (
        <div>
          {/* Column labels */}
          <div className="mb-1 hidden grid-cols-12 gap-x-6 px-3 pb-2 text-[12px] text-ink-faint select-none md:grid">
            <div className="col-span-6">Name</div>
            <div className="col-span-2">Language</div>
            <div className="col-span-2">Created</div>
            <div className="col-span-2 text-right">
              <span className="sr-only">Actions</span>
            </div>
          </div>

          <ul>
            {processedTranscripts.map((item) => {
              const smartTitle = getSmartTitle(item);
              const subtext = getSubtext(item);
              const menuOpen = downloadDropdownId === item._id;

              return (
                <li key={item._id}>
                  <div className="group relative grid grid-cols-1 gap-x-6 gap-y-2 rounded-xl px-3 py-4 transition-colors duration-150 focus-within:bg-ink/[0.035] hover:bg-ink/[0.035] md:grid-cols-12 md:items-center">
                    {/* Name */}
                    <div className="flex min-w-0 items-start gap-4 md:col-span-6">
                      <span className="mt-0.5 shrink-0">
                        {renderSourceIcon(item.source, item.originalFileName)}
                      </span>
                      <div className="min-w-0">
                        {/* Stretched link: the whole row is clickable and keyboard reachable */}
                        <Link
                          to={`/dashboard/transcript/${item._id}`}
                          className="block truncate text-[15px] font-medium text-ink after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ink/25"
                        >
                          {smartTitle}
                        </Link>
                        <p className="mt-1 line-clamp-1 text-[13px] leading-relaxed text-ink-subtle">
                          {item.transcript || "No preview available."}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-ink-faint">
                          {subtext}
                        </p>
                      </div>
                    </div>

                    {/* Language + date (inline on mobile, grid columns on desktop) */}
                    <div className="flex items-center gap-4 pl-9 text-[13px] text-ink-muted md:contents md:pl-0">
                      <div className="md:col-span-2">
                        <span className="uppercase">
                          {item.language || "Auto"}
                        </span>
                        {item.languageProbability ? (
                          <span className="ml-1.5 text-ink-faint tabular-nums">
                            {Math.round(item.languageProbability * 100)}%
                          </span>
                        ) : null}
                      </div>
                      <div className="tabular-nums text-ink-subtle md:col-span-2">
                        {item.createdAt
                          ? dateFormatter.format(new Date(item.createdAt))
                          : ""}
                      </div>
                    </div>

                    {/* Actions: visible on touch, revealed on hover/focus on desktop */}
                    <div
                      className={`relative z-10 flex items-center gap-0.5 pl-7 transition-opacity duration-150 md:col-span-2 md:justify-end md:pl-0 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100 ${
                        menuOpen ? "md:opacity-100" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleCopy(item._id, item.transcript)}
                        aria-label="Copy transcript"
                        title="Copy transcript"
                        className={iconButton}
                      >
                        {copiedId === item._id ? (
                          <Check
                            size={16}
                            weight="bold"
                            className="text-success"
                          />
                        ) : (
                          <Copy size={16} />
                        )}
                      </button>

                      <div className="relative" data-export-menu>
                        <button
                          type="button"
                          onClick={() =>
                            setDownloadDropdownId(menuOpen ? null : item._id)
                          }
                          aria-label="Export transcript"
                          aria-haspopup="menu"
                          aria-expanded={menuOpen}
                          title="Export"
                          className={iconButton}
                        >
                          <DownloadSimple size={16} />
                        </button>

                        {menuOpen && (
                          <div
                            role="menu"
                            className="absolute right-0 top-full z-30 mt-1.5 w-36 rounded-xl bg-popover p-1.5 shadow-pop"
                          >
                            {EXPORT_FORMATS.map((fmt) => (
                              <button
                                key={fmt}
                                type="button"
                                role="menuitem"
                                onClick={() =>
                                  handleDownload(item._id, fmt, smartTitle)
                                }
                                className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.08] hover:text-ink focus-visible:bg-ink/[0.08] focus-visible:outline-none"
                              >
                                .{fmt}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedDelete(item)}
                        aria-label="Delete transcript"
                        title="Delete"
                        className={`${iconButton} hover:!bg-danger/10 hover:!text-danger`}
                      >
                        <Trash size={16} />
                      </button>
                  
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <DeleteModal
        isOpen={!!selectedDelete}
        fileName={selectedDelete ? getSmartTitle(selectedDelete) : ""}
        onClose={() => setSelectedDelete(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}
