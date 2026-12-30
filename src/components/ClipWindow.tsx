import React from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useEscape } from '../lib/useEscape';
import type { DiscClip } from '../types/artistDrops';

/** One of the artist's clips, alone in the dark like their first video, and then back to the disc. */
export const ClipWindow: React.FC<{ clip: DiscClip; onDone: () => void }> = ({ clip, onDone }) => {
  useEscape(true, onDone);
  return (
    <div role="dialog" aria-modal="true" aria-label={clip.title} className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-4">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${clip.youtubeId}?autoplay=1&rel=0&playsinline=1`}
        title={clip.title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        className="w-full max-w-4xl aspect-video rounded-2xl bg-control"
      />
      <p className="mt-5 max-w-4xl text-lg font-bold text-ink text-center break-words">{clip.title}</p>
      <a
        href={`https://www.youtube.com/watch?v=${clip.youtubeId}`}
        target="_blank"
        rel="noreferrer"
        className="min-h-[44px] inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
      >
        Abrir no YouTube <ArrowUpRight className="w-4 h-4" />
      </a>
      <button
        onClick={onDone}
        autoFocus
        aria-label="Voltar ao disco"
        className="absolute left-1/2 -translate-x-1/2 bottom-[max(2.5rem,env(safe-area-inset-bottom))] w-14 h-14 rounded-full flex items-center justify-center text-muted hover:text-ink"
      >
        <ArrowLeft className="w-7 h-7" />
      </button>
    </div>
  );
};
