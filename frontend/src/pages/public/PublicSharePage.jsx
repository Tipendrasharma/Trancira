import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Waveform, ShieldCheck } from '@phosphor-icons/react';
import { transcriptService } from '../../services/transcript/transcript.service';
import SyncedVideoStudio from '../../components/workspace/SyncedVideoStudio';

export default function PublicSharePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    transcriptService.getPublicTranscriptById(id)
      .then((res) => {
        setData(res.transcript || res.data || res);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Shared transcript not found or link expired.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-canvas flex items-center justify-center font-mono text-[13px] text-ink-muted">
        Loading shared recording...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen w-full bg-canvas flex flex-col items-center justify-center px-6 text-center">
        <h2 className="text-[22px] font-bold text-ink">Link Unavailable</h2>
        <p className="text-[14px] text-ink-muted mt-2 max-w-sm">{error}</p>
        <Link to="/" className="mt-6 px-5 py-2 rounded-full bg-cta text-cta-text text-[13px] font-medium">
          Create Your Own Transcript
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-canvas text-ink font-sans flex flex-col justify-between selection:bg-cta selection:text-cta-text">
      {/* Top Simple Branding Header for Guests */}
      <header className="h-14 border-b border-line px-6 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <div className="h-7 w-7 rounded-lg bg-cta text-cta-text flex items-center justify-center shadow-sm">
            <Waveform size={17} weight="bold" />
          </div>
          <span className="font-bold text-[14px] text-ink">Audio Intel</span>
        </Link>

        <Link
          to="/register"
          className="h-8 px-3.5 rounded-full bg-cta text-cta-text text-[12px] font-medium flex items-center hover:opacity-90"
        >
          Try Free
        </Link>
      </header>

      {/* Main Studio View (Same Synced Player & Transcript) */}
      <main className="flex-1 w-full max-w-[1080px] mx-auto px-6 py-8">
        <SyncedVideoStudio
          transcriptData={data}
          mediaSource={{
            type: data.source === 'video-url' ? 'url' : 'file',
            url: data.originalFileName,
            title: data.originalFileName,
          }}
          isPublicView={true}
        />
      </main>

      <footer className="border-t border-line py-6 text-center text-[12px] font-mono text-ink-muted">
        Powered by Audio Intel Speech Engine
      </footer>
    </div>
  );
}