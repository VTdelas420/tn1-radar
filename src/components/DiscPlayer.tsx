import React, { useLayoutEffect } from 'react';
import { Pause, Play } from 'lucide-react';
import { shownName } from '../data/artists';
import type { MusicProject, Track } from '../types/music';
import { playDisc, playTrack, seekSong, showDisc, skipSong, songClock, togglePlayer, usePlayer, useSongTime } from '../lib/player';
import { formatDuration } from '../utils/duration';
import { useQuiet } from '../lib/useQuiet';
import type { WaterState } from '../lib/water';
import { GlassGroup } from './GlassGroup';
import { WaterLine } from './WaterLine';

interface DiscPlayerProps {
  project: MusicProject;
  /** Songs with a file, in the artist's order */
  tracks: Track[];
  water: React.RefObject<WaterState>;
  /** Where the water is on the page */
  shore: HTMLElement | null;
  /** The disc's name */
  children: React.ReactNode;
  /** The rest of the page, around the list of songs; the play button is in the middle of the bar over them */
  frame: (songs: React.ReactNode, play?: React.ReactNode) => React.ReactNode;
}

const silent = () => 0;

/**
 * The player of the disc in front (the sound itself is in src/lib/player.ts). When another disc is playing this one
 * stays off, and the music goes on until the person plays something here.
 */
export const DiscPlayer: React.FC<DiscPlayerProps> = ({ project, tracks, water, shore, children, frame }) => {
  const now = usePlayer();
  const mine = now?.disc.id === project.id ? now : null;
  const time = useSongTime(mine !== null);
  const current = mine?.tracks[mine.index] ?? tracks[0];
  const playing = mine?.playing ?? false;
  const loading = mine?.loading ?? false;
  useLayoutEffect(() => showDisc(project.id), [project.id]);
  useQuiet(playing);
  const toggle = () => (mine ? togglePlayer() : playDisc(project, tracks));
  const pick = (index: number) => (mine ? playTrack(index) : playDisc(project, tracks, index));

  const line = (
    <WaterLine
      clock={mine ? songClock : silent}
      src={current.bars}
      cover={project.coverArt}
      playing={playing}
      on={mine !== null}
      time={time}
      length={mine?.length ?? current.durationSec}
      onSeek={seekSong}
      onToggle={togglePlayer}
      onNext={skipSong}
      water={water}
      shore={shore}
    />
  );
  const play = (
    <button
      onClick={toggle}
      aria-label={playing ? 'Pausar' : loading ? 'Carregando' : 'Tocar'}
      aria-busy={loading}
      className="bar-play aria-busy:animate-pulse"
    >
      {playing ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
    </button>
  );

  return (
    <section aria-label="Player">
      {line}
      <div className="relative">
        <div className="quiet">{children}</div>
        {/* Only listening, the name is the song's */}
        <p aria-hidden className="only-quiet absolute inset-x-0 top-0 text-center text-[22px] md:text-2xl leading-tight font-bold text-ink">
          {current.title}
          <span className="block mt-1.5 text-[15px] font-normal text-muted">
            {project.title} · {shownName(project.artistName)}
          </span>
        </p>
      </div>
      {mine?.failed && (
        <p role="alert" className="quiet mt-2 text-amber-300">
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
      </GlassGroup>, play)}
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
