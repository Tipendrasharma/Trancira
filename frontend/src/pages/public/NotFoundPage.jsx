import { useNavigate } from 'react-router-dom';
import { ArrowLeft, House } from '@phosphor-icons/react';
import Navbar from '../../components/layout/Navbar';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full bg-[#0c0c0e] text-zinc-100 font-sans flex flex-col justify-between selection:bg-white selection:text-zinc-950">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center select-none">
        <span className="text-[12px] font-mono uppercase tracking-widest text-zinc-500 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-full mb-6">
          Error 404 • Resource Not Found
        </span>
        <h1 className="text-[48px] sm:text-[64px] font-bold tracking-tight text-white leading-none">
          Page does not exist.
        </h1>
        <p className="text-[15px] text-zinc-400 mt-4 max-w-md leading-relaxed">
          The link you navigated to might be broken or the transcript ID has been permanently purged.
        </p>

        <div className="mt-8 flex items-center space-x-3">
          <button
            onClick={() => navigate(-1)}
            className="h-10 px-5 rounded-full border border-zinc-800 hover:border-zinc-700 bg-[#121217] text-zinc-300 hover:text-white text-[13px] font-medium transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Go Back</span>
          </button>

          <button
            onClick={() => navigate('/')}
            className="h-10 px-5 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 text-[13px] font-semibold transition-all flex items-center space-x-1.5 cursor-pointer shadow-md"
          >
            <House size={14} weight="bold" />
            <span>Return Home</span>
          </button>
        </div>
      </main>

      <footer className="border-t border-zinc-800/80 py-6 text-center text-[12px] font-mono text-zinc-600">
        Audio Intel Studio Platform
      </footer>
    </div>
  );
}