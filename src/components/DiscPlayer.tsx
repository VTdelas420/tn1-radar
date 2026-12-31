import React, { useEffect, useLayoutEffect } from 'react';
import { Lock, Pause, Play } from 'lucide-react';
import { shownName } from '../data/artists';
import type { MusicProject, Track } from '../types/music';
import { playDisc, playTrack, seekSong, showDisc, skipSong, songClock, togglePlayer, updateDisc, usePlayer, useSongTime } from '../lib/player';
import { formatDuration } from '../utils/duration';
import { useQuiet } from '../lib/useQuiet';
import type { WaterState } from '../lib/water';
import { GlassGroup } from './GlassGroup';
import { WaterLine } from './WaterLine';

interface LockedSongs {
  tracks: Track[];
  /** When the disc comes to Spotify, while it is ahead */
  spotifyDay: string | null;
  /** Someone touched one of them */
  onTouch: () => void;
}

interface DiscPlayerProps {
  project: MusicProject;
  /** Songs this person can hear, in the artist's order */
  tracks: Track[];
  /** The disc is still in its plastic: these songs wait for the CD */
  locked?: LockedSongs;
  /** The rest of the page, around the list of songs; the play button is in the middle of the bar over them */
  frame: (songs: React.ReactNode, play?: React.ReactNode) => React.ReactNode;
}

const silent = () => 0;

/** The water under the CD in front, open or closed: while its music plays, it is lit and takes the hand (WaterLine). */
export const DiscWater: React.FC<{ disc: MusicProject; water: React.RefObject<WaterState>; shore: HTMLElement | null }> = ({ disc, water, shore }) => {
  const now = usePlayer();
  const mine = now?.disc.id === disc.id ? now : null;
  const time = useSongTime(mine !== null);
  return (
    <WaterLine
      clock={mine ? songClock : silent}
      src={mine?.tracks[mine.index].bars}
      cover={disc.coverArt}
      playing={mine?.playing ?? false}
      on={mine !== null}
      time={time}
      length={mine?.length ?? 0}
      onSeek={seekSong}
      onToggle={togglePlayer}
      onNext={skipSong}
      water={water}
      shore={shore}
    />
  );
};

/**
 * The player of the disc in front (the sound itself is in src/lib/player.ts). When another disc is playing this one
 * stays off, and the music goes on until the person plays something here.
 */
export const DiscPlayer: React.FC<DiscPlayerProps> = ({ project, tracks, locked, frame }) => {
  const now = usePlayer();
  const mine = now?.disc.id === project.id ? now : null;
  const current = mine?.tracks[mine.index] ?? tracks[0];
  const playing = mine?.playing ?? false;
  const loading = mine?.loading ?? false;
  useLayoutEffect(() => showDisc(project.id), [project.id]);
  useQuiet(playing);
  const isMine = locked === undefined;
  // The plastic may come off in the middle of a song
  useEffect(() => updateDisc(project, tracks, isMine), [project.id, tracks.map((t) => t.audio).join(), isMine]);
  const toggle = () => (mine ? togglePlayer() : playDisc(project, tracks, 0, isMine));
  const pick = (song: Track) => {
    const index = tracks.indexOf(song);
    if (mine) playTrack(index);
    else playDisc(project, tracks, index, isMine);
  };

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
      {/* Only listening, the name is the song's: it takes the place of the disc's (DiscName) */}
      <p aria-hidden className="only-quiet absolute inset-x-0 top-0 text-center text-[22px] md:text-2xl leading-tight font-bold text-ink">
        {current.title}
        <span className="block mt-1.5 text-[15px] font-normal text-muted">
          {project.title} · {shownName(project.artistName)}
        </span>
      </p>
      {mine?.failed && (
        <p role="alert" className="quiet mt-2 text-amber-300">
          Não deu para tocar esta música. Veja a internet e tente de novo.
        </p>
      )}
      {frame(
        <SongList
          tracks={tracks}
          locked={locked}
          bonus={project.opening?.bonus}
          currentId={mine ? current.id : undefined}
          playing={playing}
          onPick={(song) => (mine && song.id === current.id ? toggle() : pick(song))}
        />,
        play
      )}
    </section>
  );
};

interface SongListProps {
  tracks: Track[];
  locked?: LockedSongs;
  /** The song that is only on the CD: its owner sees it marked */
  bonus?: number;
  currentId?: string;
  playing?: boolean;
  onPick?: (song: Track) => void;
}

/** The songs, all in the artist's order. With the disc in its plastic each one says by its sign and by a word if it plays or waits for the CD; there is no other button to play. */
export const SongList: React.FC<SongListProps> = ({ tracks, locked, bonus, currentId, playing, onPick }) => {
  const firstLocked = locked && [...locked.tracks].sort((a, b) => a.trackNumber - b.trackNumber)[0];
  return (
    <GlassGroup>
      <ol>
        {[...tracks, ...(locked?.tracks ?? [])].sort((a, b) => a.trackNumber - b.trackNumber).map((t, n) => {
          if (locked?.tracks.includes(t))
            return (
              <li key={t.id}>
                {/* Why they wait, once, over the first of them */}
                {locked.spotifyDay && t === firstLocked && (
                  <p className={`mx-4 pt-3 pb-1 ${n > 0 ? 'border-t border-line/60' : ''} text-[15px] leading-snug text-ink`}>
                    Com o CD, você ouve tudo hoje
                    <span className="block text-athos-300">No Spotify, só em {locked.spotifyDay}</span>
                  </p>
                )}
                <button onClick={locked.onTouch} className="w-full min-h-[50px] px-4 flex items-center gap-4 text-left text-muted">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1 min-w-0 truncate">{t.title}</span>
                  <span className="shrink-0 text-sm">só no CD</span>
                </button>
              </li>
            );
          const isCurrent = t.id === currentId;
          const Sign = isCurrent && playing ? Pause : Play;
          return (
            <li key={t.id}>
              <button
                data-glass
                onClick={() => onPick?.(t)}
                aria-current={isCurrent ? 'true' : undefined}
                className={`w-full min-h-[50px] px-4 flex items-center gap-4 text-left hover:text-ink ${
                  isCurrent ? 'text-ink font-bold' : locked ? 'text-ink' : 'text-muted'
                }`}
              >
                <TrackLine
                  track={t}
                  isBonus={!locked && t.trackNumber === bonus}
                  sign={
                    locked && (
                      <>
                        <Sign className={`w-4 h-4 shrink-0 fill-current ${isCurrent ? '' : 'text-athos-300'}`} aria-hidden="true" />
                        <span className="sr-only">{isCurrent && playing ? 'Pausar ' : 'Tocar '}</span>
                      </>
                    )
                  }
                />
              </button>
            </li>
          );
        })}
      </ol>
    </GlassGroup>
  );
};

const TrackLine: React.FC<{ track: Track; sign?: React.ReactNode; isBonus?: boolean }> = ({ track, sign, isBonus }) => (
  <>
    {sign || <span className="w-4 tabular-nums">{track.trackNumber}</span>}
    <span className="flex-1 min-w-0 truncate">{track.title}</span>
    {isBonus && <span className="text-sm font-normal text-athos-300">só no CD</span>}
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
