import React, { useLayoutEffect } from 'react';
import { Pause, Play } from 'lucide-react';
import type { MusicProject, Track } from '../types/music';
import { playDisc, playTrack, seekSong, showDisc, songClock, togglePlayer, usePlayer, useSongTime } from '../lib/player';
import { formatDuration } from '../utils/duration';
import { GlassGroup } from './GlassGroup';
import { RadioLine } from './RadioLine';

interface DiscPlayerProps {
  project: MusicProject;
  /** Songs with a file, in the artist's order */
  tracks: Track[];
  pulse: React.RefObject<number>;
  /** The disc's name */
  children: React.ReactNode;
  /** The rest of the page, around the list of songs: the stage stands on the bar over them, and the play button is in the middle of it */
  frame: (songs: React.ReactNode, stage?: React.ReactNode, play?: React.ReactNode) => React.ReactNode;
}

const silent = () => 0;

/**
 * The player of the disc in front (the sound itself is in src/lib/player.ts). When another disc is playing this one
 * stays off, and the music goes on until the person plays something here.
 */
export const DiscPlayer: React.FC<DiscPlayerProps> = ({ project, tracks, pulse, children, frame }) => {
  const now = usePlayer();
  const mine = now?.disc.id === project.id ? now : null;
  const time = useSongTime(mine !== null);
  const current = mine?.tracks[mine.index] ?? tracks[0];
  const playing = mine?.playing ?? false;
  const loading = mine?.loading ?? false;
  useLayoutEffect(() => showDisc(project.id), [project.id]);
  const toggle = () => (mine ? togglePlayer() : playDisc(project, tracks));
  const pick = (index: number) => (mine ? playTrack(index) : playDisc(project, tracks, index));

  const line = (
    <RadioLine
      clock={mine ? songClock : silent}
      src={current.bars}
      playing={playing}
      on={mine !== null}
      time={time}
      length={mine?.length ?? current.durationSec}
      onSeek={seekSong}
      pulse={pulse}
    />
  );
  const play = (
    <button
      onClick={toggle}
      aria-label={playing ? 'Pausar' : loading ? 'Carregando' : 'Tocar'}
      aria-busy={loading}
      className={`bar-play ${playing ? 'is-playing' : ''} aria-busy:animate-pulse`}
    >
      {playing ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
    </button>
  );

  return (
    <section aria-label="Player">
      {children}
      {mine?.failed && (
        <p role="alert" className="mt-2 text-amber-300">
          Não deu para tocar esta música. Veja a internet e tente de novo.
        </p>
      )}
      {frame(<GlassGroup>
        <ol>
          {tracks.map((t, i) => {
            const isCurrent = mine !== null && t.id === current.id;
            return (
              <li key={t.id}>
                <button
                  data-glass
                  onClick={() => (isCurrent ? toggle() : pick(i))}
                  aria-current={isCurrent ? 'true' : undefined}
                  className={`w-full min-h-[50px] px-4 flex items-center gap-4 text-left hover:text-ink ${
                    isCurrent ? 'text-ink font-bold' : 'text-muted'
                  }`}
                >
                  <TrackLine track={t} />
                </button>
              </li>
            );
          })}
        </ol>
      </GlassGroup>, line, play)}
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
