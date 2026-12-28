import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Pause, Play, SkipBack, SkipForward, Video } from 'lucide-react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject, Track } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { formatDuration } from '../utils/duration';
import { projectLinks } from '../utils/listen';
import { DiscCover } from './DiscCover';
import { PageBar } from './PageBar';

interface OwnedDiscViewProps {
  project: MusicProject;
  ownedCd?: OwnedCd;
  onBack: () => void;
}

const seenKey = (id: string) => `tn1-video-visto:${id}`;
const wasSeen = (id: string) => {
  try {
    return localStorage.getItem(seenKey(id)) !== null;
  } catch {
    return false;
  }
};
const markSeen = (id: string) => {
  try {
    localStorage.setItem(seenKey(id), '1');
  } catch {
    /* private window: the video simply opens again next time */
  }
};

/**
 * What the CD's code unlocks: the artist's own video, then the disc, with the player when
 * the artist chose to have the music here. The video opens by itself the first time only.
 */
export const OwnedDiscView: React.FC<OwnedDiscViewProps> = ({ project, ownedCd, onBack }) => {
  const [stage, setStage] = useState<'video' | 'disc'>(() =>
    project.artistVideo && !wasSeen(project.id) ? 'video' : 'disc'
  );
  const tracks = playableTracks(project);
  const links = projectLinks(project);

  // Braces matter: in newer browsers scrollTo returns a promise, which React would take for a cleanup
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [stage]);

  const openDisc = () => {
    markSeen(project.id);
    setStage('disc');
  };

  if (stage === 'video' && project.artistVideo) {
    return <VideoWindow src={project.artistVideo} artistName={project.artistName} onDone={openDisc} />;
  }

  return (
    <div className="max-w-5xl mx-auto">
      <PageBar onBack={onBack} />
      <div className="md:grid md:grid-cols-2 md:gap-14 md:items-start md:pt-4">
        <div className="relative max-w-md mx-auto md:max-w-none md:mx-0">
          <DiscCover project={project} />
        </div>
        <div className="mt-8 md:mt-0">
          <h1 className="text-3xl md:text-4xl font-bold text-ink break-words">{project.title}</h1>
          <p className="mt-1 text-muted">
            {project.artistName}
            {ownedCd && ` · cópia ${ownedCd.copy} de ${ownedCd.of}`}
          </p>

          {tracks.length > 0 && <DiscPlayer project={project} tracks={tracks} />}

          {project.artistVideo && (
            <button
              onClick={() => setStage('video')}
              className="mt-6 w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold flex items-center justify-center gap-2.5"
            >
              <Video className="w-5 h-5" /> Ver o vídeo de {project.artistName}
            </button>
          )}

          {links.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-x-6">
              {links.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1 text-muted hover:text-ink"
                  >
                    {link.name} <ArrowUpRight className="w-4 h-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * The artist's video alone in the dark, like a small window: nothing touches the edges of the
 * phone, and only an arrow leads on. Tapping the window pauses and plays.
 */
const VideoWindow: React.FC<{ src: string; artistName: string; onDone: () => void }> = ({ src, artistName, onDone }) => {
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
  useEffect(play, []);

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      {failed ? (
        <p role="status" className="max-w-[72vw] text-center text-muted">
          O vídeo não abriu agora. Você pode ver depois, na página do disco.
        </p>
      ) : (
        <button
          onClick={() => (videoRef.current?.paused ? play() : videoRef.current?.pause())}
          aria-label={`${paused ? 'Tocar' : 'Pausar'} o vídeo de ${artistName}`}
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
        aria-label="Ir para o disco"
        className="absolute left-1/2 -translate-x-1/2 bottom-[max(2.5rem,env(safe-area-inset-bottom))] w-14 h-14 rounded-full flex items-center justify-center text-muted hover:text-ink"
      >
        <ArrowRight className="w-7 h-7" />
      </button>
    </div>
  );
};

const roundButton = 'w-14 h-14 rounded-full flex items-center justify-center text-ink hover:bg-control-hover disabled:opacity-30';

/** Plays the disc in the artist's order and stops at its end: no shuffle, no repeat, nothing after it. */
const DiscPlayer: React.FC<{ project: MusicProject; tracks: Track[] }> = ({ project, tracks }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(tracks[0].durationSec);
  const [failed, setFailed] = useState(false);
  // Changing the track keeps playing only when the person was already listening
  const resume = useRef(false);
  const track = tracks[index];

  const play = () => {
    setFailed(false);
    audioRef.current?.play().catch((err: DOMException) => {
      // AbortError: another track was chosen before this one loaded
      if (err.name !== 'AbortError') setFailed(true);
    });
  };
  const goTo = (next: number, start: boolean) => {
    if (next === index) {
      if (audioRef.current) audioRef.current.currentTime = 0;
      if (start) play();
      return;
    }
    resume.current = start;
    setTime(0);
    setLength(tracks[next].durationSec);
    setIndex(next);
  };
  const previous = () => (time > 3 || index === 0 ? goTo(index, playing) : goTo(index - 1, playing));
  const next = () => index < tracks.length - 1 && goTo(index + 1, playing);

  useEffect(() => {
    if (resume.current) play();
    resume.current = false;
  }, [index]);

  // Song name and buttons on the phone's lock screen
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: project.artistName,
      album: project.title,
      artwork: [{ src: new URL(project.coverArt, location.href).href }],
    });
    session.setActionHandler('previoustrack', previous);
    session.setActionHandler('nexttrack', index < tracks.length - 1 ? next : null);
    return () => {
      session.setActionHandler('previoustrack', null);
      session.setActionHandler('nexttrack', null);
    };
  });
  useEffect(
    () => () => {
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = null;
    },
    []
  );

  return (
    <section aria-label="Player" className="mt-6 p-5 rounded-3xl bg-panel">
      <audio
        ref={audioRef}
        src={track.audio}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setLength(Math.round(e.currentTarget.duration))}
        onEnded={() => index < tracks.length - 1 && goTo(index + 1, true)}
        onError={() => setFailed(true)}
      />
      <p className="text-lg font-bold text-ink truncate">{track.title}</p>
      <input
        type="range"
        min={0}
        max={length || 1}
        step={1}
        value={Math.min(time, length)}
        onChange={(e) => {
          const at = Number(e.target.value);
          setTime(at);
          if (audioRef.current) audioRef.current.currentTime = at;
        }}
        aria-label="Ponto da música"
        aria-valuetext={`${formatDuration(time)} de ${formatDuration(length)}`}
        className="w-full h-11 cursor-pointer accent-athos-400"
      />
      <div className="-mt-2 flex justify-between text-sm text-muted tabular-nums">
        <span>{formatDuration(time)}</span>
        <span>{formatDuration(length)}</span>
      </div>
      <div className="mt-2 flex items-center justify-center gap-5">
        <button onClick={previous} aria-label="Música anterior" className={roundButton}>
          <SkipBack className="w-6 h-6 fill-current" />
        </button>
        <button
          onClick={() => (playing ? audioRef.current?.pause() : play())}
          aria-label={playing ? 'Pausar' : 'Tocar'}
          className="w-16 h-16 rounded-full bg-action hover:bg-action-hover text-white flex items-center justify-center"
        >
          {playing ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
        </button>
        <button onClick={next} disabled={index === tracks.length - 1} aria-label="Próxima música" className={roundButton}>
          <SkipForward className="w-6 h-6 fill-current" />
        </button>
      </div>
      {failed && (
        <p role="alert" className="mt-3 text-center text-amber-300">
          Não deu para tocar esta música. Veja a internet e tente de novo.
        </p>
      )}
      <ol className="mt-4">
        {tracks.map((t, i) => (
          <li key={t.id}>
            <button
              onClick={() => goTo(i, true)}
              aria-current={i === index ? 'true' : undefined}
              className={`w-full min-h-[48px] px-3 -mx-3 box-content rounded-xl flex items-center gap-4 text-left hover:bg-control-hover ${
                i === index ? 'text-ink font-bold' : 'text-muted'
              }`}
            >
              <span className="w-5 text-right tabular-nums">{t.trackNumber}</span>
              <span className="flex-1 min-w-0 truncate">{t.title}</span>
              {t.durationSec > 0 && <span className="text-sm font-normal text-muted tabular-nums">{formatDuration(t.durationSec)}</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
};
