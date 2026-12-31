import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { shownName } from '../data/artists';
import { holdPlayer } from '../lib/player';
import { useDialog } from '../lib/useDialog';
import type { MusicProject } from '../types/music';

const seenKey = (id: string) => `tn1-video-visto:${id}`;
export const wasVideoSeen = (id: string) => {
  try {
    return localStorage.getItem(seenKey(id)) !== null;
  } catch {
    return false;
  }
};
const markVideoSeen = (id: string) => {
  try {
    localStorage.setItem(seenKey(id), '1');
  } catch {
    /* private window: the video simply opens again next time */
  }
};

/**
 * The artist's video alone in the dark, like a small window: nothing touches the edges of the
 * phone, and only an arrow leads on (or back, when it was opened from the disc). Tapping the window pauses and plays.
 */
export const VideoWindow: React.FC<{ project: MusicProject; first: boolean; onDone: () => void }> = ({ project, first, onDone }) => {
  const { artistVideo: src, artistName } = project;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = () => {
    videoRef.current?.play().catch((err: DOMException) => {
      // The browser may hold a video with sound until the person taps it
      if (err.name === 'NotAllowedError') setPaused(true);
    });
  };
  useEffect(holdPlayer, []);
  useEffect(play, []);
  useEffect(() => markVideoSeen(project.id), [project.id]);
  const box = useDialog(onDone);

  // Out of the disc's page, which stands under the dock: there the dock would cover the arrow
  return createPortal(
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`Trailer de ${shownName(artistName)}`}
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
    >
      {failed ? (
        <p role="status" className="max-w-[72vw] text-center text-muted">
          O trailer não abriu agora. Você pode ver depois, na página do disco.
        </p>
      ) : (
        <button
          onClick={() => (videoRef.current?.paused ? play() : videoRef.current?.pause())}
          aria-label={`${paused ? 'Tocar' : 'Pausar'} o trailer de ${shownName(artistName)}`}
          className={`relative transition-[opacity,scale] duration-1000 ease-out ${
            ready || paused ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <video
            ref={videoRef}
            src={src}
            playsInline
            onLoadedData={() => setReady(true)}
            onPlay={() => setPaused(false)}
            onPause={() => setPaused(true)}
            onEnded={onDone}
            onError={() => setFailed(true)}
            className="block max-w-[min(72vw,40rem)] max-h-[60dvh]"
          />
          {paused && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Play className="w-10 h-10 fill-current ml-1" />
            </span>
          )}
        </button>
      )}
      <button
        onClick={onDone}
        aria-label={first ? 'Ir para o disco' : 'Voltar ao disco'}
        className="absolute left-1/2 -translate-x-1/2 bottom-[max(2.5rem,env(safe-area-inset-bottom))] w-14 h-14 rounded-full flex items-center justify-center text-muted hover:text-ink"
      >
        {first ? <ArrowRight className="w-7 h-7" /> : <ArrowLeft className="w-7 h-7" />}
      </button>
    </div>,
    document.body
  );
};
