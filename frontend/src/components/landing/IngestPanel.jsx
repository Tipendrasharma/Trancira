import { useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CloudArrowUp,
  FacebookLogo,
  FileAudio,
  InstagramLogo,
  LinkSimple,
  TiktokLogo,
  Video,
  X,
  YoutubeLogo,
} from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import { setPendingIngest } from '../../utils/pendingIngest';
import { validateMediaFile, validateMediaUrl } from '../../utils/Media';
import { truncateFileName } from '../../utils/formatFileName';

const PLATFORMS = [
  { name: 'YouTube', Icon: YoutubeLogo, cls: 'text-red-500' },
  { name: 'Instagram', Icon: InstagramLogo, cls: 'text-pink-500' },
  { name: 'Facebook', Icon: FacebookLogo, cls: 'text-blue-500' },
  { name: 'TikTok', Icon: TiktokLogo, cls: 'text-ink' },
];

// Same options as the dashboard's language selector.
const LANGUAGES = [
  { value: 'hi', label: 'Hindi (हिंदी)' },
  { value: 'auto', label: 'Auto-detect' },
  { value: 'en', label: 'English' },
];

export default function IngestPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const urlId = useId();
  const langId = useId();
  const urlInputRef = useRef(null);
  const fileInputRef = useRef(null);

  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);
  const [language, setLanguage] = useState('hi');
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const chooseFile = (candidate) => {
    if (!candidate) return;
    const problem = validateMediaFile(candidate);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setUrl(''); // a file and a link are mutually exclusive
    setFile(candidate);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (file) {
      setPendingIngest({ file, language });
    } else {
      const problem = validateMediaUrl(url);
      if (problem) {
        setError(url.trim() ? problem : 'Paste a link or choose a file to continue.');
        urlInputRef.current?.focus();
        return;
      }
      setPendingIngest({ url: url.trim(), language });
    }

    // The dashboard picks this up and starts the transcript on its own.
    navigate(user ? '/dashboard' : '/register');
  };

  const sizeMb = file ? (file.size / (1024 * 1024)).toFixed(1) : null;
  const FileIcon = file?.type?.startsWith('video/') ? Video : FileAudio;

  return (
    <div className="mx-auto w-full max-w-[760px] text-left">
      <div className="rounded-[28px] bg-surface p-2.5 shadow-pop">
        {/* Link field */}
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor={urlId} className="sr-only">
            Video or audio link
          </label>
          <div
            className={`flex items-center gap-2 rounded-[20px] bg-ink/[0.045] p-1.5 pl-4 transition-colors duration-150 hover:bg-ink/[0.07] focus-within:bg-ink/[0.07] focus-within:ring-2 focus-within:ring-ink/20 ${
              error ? 'ring-1 ring-danger/60' : ''
            }`}
          >
            <LinkSimple size={19} weight="bold" aria-hidden="true" className="shrink-0 text-ink-subtle" />
            <input
              ref={urlInputRef}
              id={urlId}
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              disabled={!!file}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder={file ? 'File selected' : 'Paste a YouTube, Instagram, Facebook or TikTok link'}
              aria-invalid={!!error}
              aria-describedby={error ? `${urlId}-error` : undefined}
              className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-cta px-5 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <span className="hidden sm:inline">Generate transcript</span>
              <span className="sm:hidden">Generate</span>
              <ArrowRight
                size={15}
                weight="bold"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </form>

        {error && (
          <p id={`${urlId}-error`} role="alert" className="px-4 pt-2.5 text-[13px] text-danger">
            {error}
          </p>
        )}

        {/* File: drop zone, or the chosen file */}
        {file ? (
          <div className="mt-2.5 flex items-center gap-3.5 rounded-[20px] bg-ink/[0.045] px-4 py-3.5">
            <FileIcon size={22} weight="duotone" aria-hidden="true" className="shrink-0 text-ink-muted" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium text-ink" title={file.name}>
                {truncateFileName(file.name)}
              </p>
              <p className="text-[12px] tabular-nums text-ink-subtle">{sizeMb} MB</p>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              aria-label="Remove file"
              className="rounded-lg p-2 text-ink-subtle transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              <X size={15} weight="bold" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDragEnter={() => setIsDragging(true)}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              chooseFile(e.dataTransfer.files?.[0]);
            }}
            className={`mt-2.5 flex w-full items-center justify-center gap-4 rounded-[20px] px-6 py-7 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 [&>*]:pointer-events-none ${
              isDragging ? 'bg-ink/[0.09] ring-2 ring-ink/25' : 'bg-ink/[0.03] hover:bg-ink/[0.06]'
            }`}
          >
            <CloudArrowUp
              size={30}
              weight="regular"
              aria-hidden="true"
              className={`shrink-0 transition-colors ${isDragging ? 'text-ink' : 'text-ink-subtle'}`}
            />
            <span>
              <span className="block text-[15px] font-medium text-ink">
                {isDragging ? 'Drop to add your file' : 'Drop an audio or video file here, or browse'}
              </span>
              <span className="mt-1 block text-[13px] text-ink-subtle">MP3, WAV, M4A, MP4, MOV, up to 500 MB</span>
            </span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            chooseFile(e.target.files?.[0]);
            e.target.value = ''; // lets the same file be picked again after removing it
          }}
          className="hidden"
        />

        {/* Platforms + language */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-3 pb-2 pt-4">
          <ul className="flex items-center gap-4 text-[13px] text-ink-subtle">
            {PLATFORMS.map(({ name, Icon, cls }) => (
              <li key={name} className="flex items-center gap-1.5">
                <Icon size={15} weight="fill" aria-hidden="true" className={cls} />
                <span className="hidden sm:inline">{name}</span>
                <span className="sr-only sm:hidden">{name}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2.5">
            <label htmlFor={langId} className="text-[13px] text-ink-subtle">
              Language
            </label>
            <select
              id={langId}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="cursor-pointer rounded-lg bg-ink/[0.05] px-2.5 py-1.5 text-[13px] text-ink outline-none transition-colors hover:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!user && (
        <p className="mt-4 text-center text-[13px] text-ink-subtle">
          You will be asked to sign in or create a free account before the transcript starts.
        </p>
      )}
    </div>
  );
}