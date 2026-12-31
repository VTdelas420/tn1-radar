import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { shownName } from '../data/artists';
import type { MusicProject, Track } from '../types/music';
import { prepareSong, useSong } from '../lib/songs';
import { formatDuration } from '../utils/duration';
import { GlassGroup } from './GlassGroup';
import { RadioLine } from './RadioLine';

interface DiscPlayerProps {
  project: MusicProject;
  /** Songs with a file, in the artist's order */
  tracks: Track[];
  /** The artist's video is open: the song waits and then goes on */
  held: boolean;
  pulse: React.RefObject<number>;
  /** The disc's name, beside the play button */
  children: React.ReactNode;
  /** What goes under the radio, around the list of songs */
  frame: (songs: React.ReactNode) => React.ReactNode;
}

/** Plays the disc in the artist's order and stops at its end: no shuffle, no repeat, nothing after it. */
export const DiscPlayer: React.FC<DiscPlayerProps> = ({ project, tracks, held, pulse, children, frame }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** No song is highlighted until the person starts listening */
  const [begun, setBegun] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(tracks[0].durationSec);
  const [failed, setFailed] = useState(false);
  // Changing the track keeps playing only when the person was already listening
  const resume = useRef(false);
  const track = tracks[index];
  const [attempt, setAttempt] = useState(0);
  /** Undefined while a song kept in the database is on its way */
  const url = useSong(track.audio!, begun, attempt, () => {
    resume.current = false;
    setFailed(true);
  });
  const loading = begun && !url && !failed;

  const play = () => {
    setFailed(false);
    setBegun(true);
    if (!url) {
      resume.current = true;
      if (failed) setAttempt((n) => n + 1);
      return;
    }
    // After a failure the same file has to be asked for again
    if (audioRef.current?.error) audioRef.current.load();
    audioRef.current?.play().catch((err: DOMException) => {
      // AbortError: another track was chosen before this one loaded.
      // NotAllowedError: the song took long to arrive and the phone wants another tap
      if (err.name !== 'AbortError' && err.name !== 'NotAllowedError') setFailed(true);
    });
  };
  const toggle = () => (playing ? audioRef.current?.pause() : play());
  const seek = (seconds: number) => {
    setTime(seconds);
    if (audioRef.current) audioRef.current.currentTime = seconds;
  };
  const goTo = (next: number, start: boolean) => {
    if (next === index) {
      seek(0);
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
  const ended = () => {
    if (index < tracks.length - 1) return goTo(index + 1, true);
    setBegun(false);
    goTo(0, false);
  };

  useEffect(() => {
    if (!resume.current) return;
    if (!url) {
      setFailed(false);
      return setBegun(true);
    }
    resume.current = false;
    play();
  }, [index, url]);

  // The next song is ready before this one ends, even with the screen locked
  const following = tracks[index + 1]?.audio;
  useEffect(() => {
    if (playing && following) prepareSong(following).catch(() => {});
  }, [playing, following]);

  const waiting = useRef(false);
  useEffect(() => {
    if (held) {
      waiting.current = !audioRef.current?.paused;
      audioRef.current?.pause();
    } else if (waiting.current) {
      waiting.current = false;
      play();
    }
  }, [held]);

  // Song name and buttons on the phone's lock screen
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: shownName(project.artistName),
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
    <section aria-label="Player">
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setLength(e.currentTarget.duration)}
        onEnded={ended}
        // Before the person taps play there is nothing to complain about: playing tries again
        onError={() => begun && setFailed(true)}
      />
      <div className="flex items-center gap-5">
        <div className="flex-1 min-w-0">{children}</div>
        <button
          onClick={toggle}
          aria-label={playing ? 'Pausar' : loading ? 'Carregando' : 'Tocar'}
          aria-busy={loading}
          className="glass-action shrink-0 w-16 h-16 flex items-center justify-center aria-busy:animate-pulse"
        >
          {playing ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-1" />}
        </button>
      </div>
      <RadioLine
        audio={audioRef}
        src={track.bars}
        playing={playing}
        on={begun}
        time={time}
        length={length}
        onSeek={seek}
        pulse={pulse}
      />
      {failed && (
        <p role="alert" className="mb-2 text-amber-300">
          Não deu para tocar esta música. Veja a internet e tente de novo.
        </p>
      )}
      {frame(<GlassGroup>
        <ol>
          {tracks.map((t, i) => {
            const current = begun && i === index;
            return (
              <li key={t.id}>
                <button
                  data-glass
                  onClick={() => (current ? toggle() : goTo(i, true))}
                  aria-current={current ? 'true' : undefined}
                  className={`w-full min-h-[50px] px-4 flex items-center gap-4 text-left hover:text-ink ${
                    current ? 'text-ink font-bold' : 'text-muted'
                  }`}
                >
                  <TrackLine track={t} />
                </button>
              </li>
            );
          })}
        </ol>
      </GlassGroup>)}
    </section>
  );
};

const TrackLine: React.FC<{ track: Track }> = ({ track }) => (
  <>
    <span className="w-4 tabular-nums">{track.trackNumber}</span>
    <span className="flex-1 min-w-0 truncate">{track.title}</span>
    {track.durationSec > 0 && <span className="text-sm font-normal text-muted tabular-nums">{formatDuration(track.durationSec)}</span>}
  </>
);

/** The songs as printed on the disc, when they do not play here. */
export const TrackList: React.FC<{ tracks: Track[] }> = ({ tracks }) => (
  <ol className="glass-panel p-1.5">
    {[...tracks]
      .sort((a, b) => a.trackNumber - b.trackNumber)
      .map((t) => (
        <li key={t.id} className="min-h-[50px] px-4 flex items-center gap-4 text-muted">
          <TrackLine track={t} />
        </li>
      ))}
  </ol>
);
