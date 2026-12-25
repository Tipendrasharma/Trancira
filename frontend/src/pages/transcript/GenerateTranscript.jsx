import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";

import { transcriptService } from "../../services/transcript/transcript.service";
import WorkspaceHero from "../../components/workspace/WorkspaceHero";
import MediaIngestionInput from "../../components/workspace/MediaIngestionInput";
import MediaPreviewCard from "../../components/workspace/MediaPreviewCard";
import AnimatedWaveform from "../../components/workspace/AnimatedWaveform";
import ProcessingTimeline from "../../components/workspace/ProcessingTimeline";
import TranscriptStream from "../../components/workspace/TranscriptStream";
import SyncedVideoStudio from "../../components/transcript/SyncedVideoStudio";
import { buildUrlMedia, buildFileMedia } from "../../utils/Media";
import { takePendingIngest } from "../../utils/pendingIngest";
import { notifyTranscriptsChanged } from "../../utils/liveEvents";
import { useAuth } from '../../contexts/AuthContext';

export default function GenerateTranscript() {
  const reduceMotion = useReducedMotion();

  const [urlInput, setUrlInput] = useState("");
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState("auto");
  const [serverError, setServerError] = useState("");

  // Workspace Stages: 'idle' | 'preview' | 'processing' | 'completed'
  const [stage, setStage] = useState("idle");
  const [timelineStep, setTimelineStep] = useState(0);
  const [progress, setProgress] = useState(0);
 const { user, checkAuth } = useAuth();
  const [provider, setProvider] = useState('groq'); 

  // Streaming Data
  const [fullResult, setFullResult] = useState(null);
  const [visibleSegments, setVisibleSegments] = useState([]);

  const streamTimerRef = useRef(null);

  // Stop the typewriter interval if the user navigates away mid-stream.
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    };
  }, []);

  // Instant Media Selection (Link Submit)
  const handleUrlSubmit = async (e) => {
    e?.preventDefault();
    setServerError('');
    const trimmed = urlInput.trim();
    if (!trimmed) return;
     
    const preview = await buildUrlMedia(trimmed);

    setSelectedMedia(preview);
    setStage('preview');
  };

  // Instant Media Selection (Local File Drop)
   const handleFileSelect = async (file) => {
    setServerError('');
    // Builds real video thumbnail instantly!
    const preview = await buildFileMedia(file);
    setSelectedMedia(preview);
    setStage('preview');
  };


  // =============================================================================
  // 2. UPDATED MASTER GENERATION FUNCTION (With Realtime Credit & Provider Sync)
  // =============================================================================
 // File: frontend/src/pages/transcript/GenerateTranscript.jsx

  // =============================================================================
  // TURBO RUN GENERATION: INSTANT 1-SECOND REVEAL (NO 4-MINUTE WAIT!)
  // =============================================================================
  const runGeneration = async (media, language = 'auto') => {
    if (!media) return;

    setServerError('');
    setStage('processing');
    setProgress(5);
    setTimelineStep(0);
    setVisibleSegments([]);

    try {
      const formData = new FormData();

      // Media File or Video URL
      if (media.type === 'file') {
        formData.append('media', media.fileInstance);
        formData.append('title', media.title || media.fileInstance.name);
      } else {
        formData.append('videoUrl', media.url);
        formData.append('title', media.title || media.url);
      }

      // Selected Engine ('local' vs 'groq')
      formData.append('provider', provider);

      // Language Parameter
      if (language && language !== 'auto') {
        formData.append('language', language);
      }

      // Upload progress tracking (0% -> 40%)
      const res = await transcriptService.generateTranscript(formData, (progressEvent) => {
        if (progressEvent.total) {
          const p = Math.round((progressEvent.loaded * 40) / progressEvent.total);
          setProgress(Math.max(5, p));
          if (p > 15) setTimelineStep(1);
        }
      });

      const data = res.transcript || res.data || res;
      setFullResult(data);

      // =========================================================================
      // INSTANT UNLOCK: Backend se aate hi 1 SECOND me transcript load karein!
      // =========================================================================
      const segments =
        data.segments && data.segments.length > 0
          ? data.segments
          : [{ start: 0, end: 10, text: data.transcript }];

      setTimelineStep(4);
      setProgress(95);

      // Poore segments ek jhatke me screen par daalein (Zero waiting!)
      setVisibleSegments(segments);

      // Finish instantly & open Synced Video Studio
      setTimelineStep(5);
      setProgress(100);
      setStage('completed');
      toast.success('Transcript complete');
      notifyTranscriptsChanged();

      // Live credit sync
      await checkAuth();

    } catch (err) {
      console.error('Generation Error:', err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Media processing failed. Check your connection or available credits.';
      setServerError(errMsg);
      setStage('preview');
    }
  };
  // 3. UPDATED BUTTON CLICK HANDLER
  const handleGenerate = () => {
    console.log('🚀 Generate Button Clicked. Provider:', provider);
    runGeneration(selectedMedia, selectedLanguage);
  };

  // Visitor came from the landing page: start straight away, skipping the preview step.
  useEffect(() => {
    const pending = takePendingIngest();
    if (!pending) return;

    const media = pending.file
      ? buildFileMedia(pending.file)
      : pending.url
        ? buildUrlMedia(pending.url)
        : null;
    if (!media) return;

    const language = pending.language || "auto";
    setSelectedLanguage(language);
    setSelectedMedia(media);
    runGeneration(media, language);
    // Runs once on mount; the pending input is cleared by takePendingIngest().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleReset = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    streamTimerRef.current = null;
    setSelectedMedia(null);
    setUrlInput("");
    setServerError("");
    setStage("idle");
    setTimelineStep(0);
    setProgress(0);
    setVisibleSegments([]);
    setFullResult(null);
  };

  const handleDownload = async (format) => {
    if (!fullResult?._id) return;
    try {
      toast.loading(`Preparing .${format}`, { id: "workspace-dl" });
      await transcriptService.downloadTranscript(
        fullResult._id,
        format,
        fullResult.originalFileName || "transcript",
      );
      toast.success("Downloaded", { id: "workspace-dl" });
    } catch {
      toast.error("Download failed", { id: "workspace-dl" });
    }
  };

  // One shared stage transition: short fade, no scattered effects.
  const stageMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
      };

  const statusLabel =
    stage === "completed"
      ? "Transcript ready"
      : stage === "processing"
        ? "Transcribing"
        : stage === "preview"
          ? "Ready to transcribe"
          : "";

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden px-6 pb-24 pt-10 font-sans antialiased selection:bg-cta selection:text-cta-text">
      {/* One quiet light source */}
      <div
        aria-hidden="true"
        className="page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px]"
      />

      {/* Screen-reader announcements for stage changes */}
      <p className="sr-only" role="status" aria-live="polite">
        {statusLabel}
        {stage === "processing" ? ` ${progress}%` : ""}
      </p>

      <div
        className={`z-10 mx-auto w-full text-center ${stage === "completed" ? "max-w-[1200px]" : "max-w-[1080px]"}`}
      >
        {/* 1. Hero */}
        {stage !== "completed" && <WorkspaceHero />}

        {/* Error */}
        <AnimatePresence>
          {serverError && (
            <motion.div
              role="alert"
              initial={reduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mt-8 flex max-w-[560px] items-start gap-3 rounded-xl bg-danger/[0.08] px-4 py-3 text-left"
            >
              <span
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                aria-hidden="true"
              />
              <p className="flex-1 text-[14px] leading-relaxed text-danger">
                {serverError}
              </p>
              <button
                type="button"
                onClick={() => setServerError("")}
                className="rounded-sm text-[13px] font-medium text-danger/70 transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {/* 2. Idle: ingestion */}
          {stage === "idle" && (
            <motion.div key="idle" {...stageMotion}>
              <MediaIngestionInput
                urlInput={urlInput}
                setUrlInput={setUrlInput}
                onUrlSubmit={handleUrlSubmit}
                onFileSelect={handleFileSelect}
              />
            </motion.div>
          )}

          {/* 3. Preview */}
          {stage === "preview" && selectedMedia && (
            <motion.div key="preview" {...stageMotion} className="mt-12">
              <MediaPreviewCard
                media={selectedMedia}
                selectedLanguage={selectedLanguage}
                onLanguageChange={setSelectedLanguage}
                provider={provider}
                onProviderChange={setProvider}
                onGenerate={handleGenerate}
                onReset={handleReset}
              />
            </motion.div>
          )}

          {/* 4. Processing / Completed workspace */}
          {stage === "processing" && (
            <motion.div
              key="workspace"
              {...stageMotion}
              className="mt-12 space-y-10 text-left"
            >
              {/* Status header: plain row + one progress line */}
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <AnimatedWaveform isProcessing={stage === "processing"} />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-3">
                        <h2 className="text-[17px] font-semibold tracking-tight text-ink">
                          {statusLabel}
                        </h2>
                        <span className="text-[13px] tabular-nums text-ink-subtle">
                          {progress}%
                        </span>
                      </div>
                      <p
                        className="mt-0.5 truncate text-[13px] text-ink-subtle"
                        title={selectedMedia?.title}
                      >
                        {selectedMedia?.title}
                      </p>
                    </div>
                  </div>

                  {stage === "processing" && (
                    <span className="hidden shrink-0 text-[13px] text-ink-subtle motion-safe:animate-pulse sm:block">
                      Streaming transcript
                    </span>
                  )}
                </div>

                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  aria-label="Transcription progress"
                  className="mt-5 h-[3px] w-full overflow-hidden rounded-full bg-ink/[0.07]"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                      stage === "completed" ? "bg-success" : "bg-cta"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Transcript + timeline */}
              <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <TranscriptStream segments={visibleSegments} isStreaming />
                </div>

                <div className="lg:sticky lg:top-24 lg:col-span-5">
                  <ProcessingTimeline
                    currentStepIndex={timelineStep}
                    progress={progress}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* 5. Completed: player + transcript studio */}
          {stage === "completed" && fullResult && (
            <motion.div key="studio" {...stageMotion} className="mt-4">
              <SyncedVideoStudio
                transcriptData={fullResult}
                mediaSource={selectedMedia}
                onDownload={handleDownload}
                onBack={handleReset}
                backLabel="New transcript"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
