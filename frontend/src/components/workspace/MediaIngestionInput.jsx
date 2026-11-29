import { useId, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CloudArrowUp,
  YoutubeLogo,
  InstagramLogo,
  FacebookLogo,
  TiktokLogo,
  LinkSimple,
  ArrowRight,
} from '@phosphor-icons/react';

const MAX_BYTES = 500 * 1024 * 1024; // matches the "up to 500 MB" promise in the UI

const PLATFORMS = [
  { name: 'YouTube', Icon: YoutubeLogo, cls: 'text-red-500' },
  { name: 'Instagram', Icon: InstagramLogo, cls: 'text-pink-500' },
  { name: 'Facebook', Icon: FacebookLogo, cls: 'text-blue-500' },
  { name: 'TikTok', Icon: TiktokLogo, cls: 'text-ink' },
];

export default function MediaIngestionInput({ urlInput, setUrlInput, onUrlSubmit, onFileSelect }) {
  const urlId = useId();
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const acceptFile = (file) => {
    if (!file) return;
    const isMedia = file.type.startsWith('audio/') || file.type.startsWith('video/');
    if (!isMedia) {
      toast.error('Please choose an audio or video file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error('That file is larger than 500 MB.');
      return;
    }
    onFileSelect(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const value = urlInput.trim();

    if (!value) {
      setError('Paste a link to continue.');
      return;
    }
    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol');
    } catch {
      setError('Enter a valid link that starts with https://');
      return;
    }

    setError('');
    onUrlSubmit(e);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    acceptFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="mx-auto mt-14 w-full max-w-[680px] text-left font-sans">
      {/* Link field */}
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor={urlId} className="sr-only">
          Media link
        </label>

        <div
          className={`flex items-center gap-2 rounded-2xl bg-ink/[0.05] p-1.5 pl-4 transition-colors duration-150 hover:bg-ink/[0.07] focus-within:bg-ink/[0.07] focus-within:ring-2 focus-within:ring-ink/20 ${
            error ? 'ring-1 ring-danger/60' : ''
          }`}
        >
          <LinkSimple size={18} weight="bold" aria-hidden="true" className="shrink-0 text-ink-subtle" />
          <input
            id={urlId}
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (error) setError('');
            }}
            placeholder="Paste a link from YouTube, Instagram, Facebook or TikTok"
            aria-invalid={!!error}
            aria-describedby={error ? `${urlId}-error` : undefined}
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            type="submit"
            className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-cta px-5 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            Import
            <ArrowRight
              size={15}
              weight="bold"
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </button>
        </div>

        {error && (
          <p id={`${urlId}-error`} role="alert" className="mt-2.5 px-1 text-[13px] text-danger">
            {error}
          </p>
        )}

        <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-ink-subtle select-none">
          {PLATFORMS.map(({ name, Icon, cls }) => (
            <li key={name} className="flex items-center gap-1.5">
              <Icon size={15} weight="fill" aria-hidden="true" className={cls} />
              {name}
            </li>
          ))}
        </ul>
      </form>

      <p className="my-10 text-center text-[13px] text-ink-faint select-none">or upload a file</p>

      {/* Drop zone: a real button, so it works with keyboard and screen readers */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`flex w-full flex-col items-center justify-center rounded-2xl px-6 py-14 text-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 [&>*]:pointer-events-none ${
          isDragging ? 'bg-ink/[0.09] ring-2 ring-ink/25' : 'bg-ink/[0.03] hover:bg-ink/[0.06]'
        }`}
      >
        <CloudArrowUp
          size={30}
          weight="regular"
          aria-hidden="true"
          className={`transition-colors ${isDragging ? 'text-ink' : 'text-ink-subtle'}`}
        />
        <span className="mt-4 text-[15px] font-medium text-ink">
          {isDragging ? 'Drop to upload' : 'Drop an audio or video file'}
        </span>
        <span className="mt-1.5 text-[13px] text-ink-subtle">or click to browse</span>
        <span className="mt-5 text-[12px] text-ink-faint">MP3, WAV, M4A, MP4, MOV, up to 500 MB</span>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,video/*"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          acceptFile(e.target.files?.[0]);
          e.target.value = ''; // lets the user pick the same file again after "Change media"
        }}
        className="hidden"
      />
    </div>
  );
}