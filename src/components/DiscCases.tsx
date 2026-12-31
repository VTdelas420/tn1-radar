import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { shownName } from '../data/artists';
import type { OwnedCd } from '../lib/cdStore';
import { withOwnedSongs } from '../lib/songs';
import { dropsOfDisc, noteParts, songCount, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
import { stillWater, type WaterState } from '../lib/water';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { ArtistFace } from './ArtistFace';
import { CaseStage } from './CaseStage';
import { DiscPlayer, TrackList } from './DiscPlayer';
import { DiscProject } from './DiscProject';
import { GlassBar, type GlassItem } from './GlassBar';
import { GlassGroup } from './GlassGroup';
import { VideoWindow, wasVideoSeen } from './VideoWindow';

/** What the artists sent, and what of it is new to this person */
export interface FromArtists {
  drops: ArtistDrop[];
  /** Ids of the music the person already got */
  redeemed: string[];
  /** Not seen before this visit */
  isNew: (id: string) => boolean;
  onSeen: (ids: string[]) => void;
  /** The point on the map */
  onOpenMusic: (music: PlaceMusic) => void;
  /** The artist's page, by the name on the disc */
  onOpenArtist: (artistName: string) => void;
}

interface DiscCasesProps {
  discs: MusicProject[];
  ownedCd: (project: MusicProject) => OwnedCd | undefined;
  fromArtists: FromArtists;
  /** Comes to the front: the disc just scanned, the music just got or one with something new */
  startId?: string;
  /** A disc just scanned opens with the artist's video the first time */
  justScanned?: string;
}

/** The person's CDs in their cases, and under them everything about the one in front. */
export const DiscCases: React.FC<DiscCasesProps> = ({ discs, ownedCd, fromArtists, startId, justScanned }) => {
  const water = useRef(stillWater());
  return (
    <CaseStage discs={discs} screen="library" startId={startId} water={water}>
      {/* Each disc has its own page, hence the key; the music does not stop with it (src/lib/player.ts) */}
      {(disc, index, shore) => (
        <OwnedDisc
          key={`${index}-${disc.id}`}
          disc={disc}
          cd={ownedCd(disc)}
          fromArtists={fromArtists}
          justScanned={justScanned === disc.id}
          water={water}
          shore={shore}
        />
      )}
    </CaseStage>
  );
};

interface OwnedDiscProps {
  disc: MusicProject;
  cd?: OwnedCd;
  fromArtists: FromArtists;
  justScanned: boolean;
  water: React.RefObject<WaterState>;
  shore: HTMLElement | null;
}

type View = 'songs' | 'project';
const VIEWS: GlassItem<View>[] = [
  { id: 'songs', label: 'Faixas', drawn: 'Faixas' },
  { id: 'project', label: 'Informações', drawn: 'Informações' },
];
const VIEWS_SIZE = { side: 4, bar: 52, lens: 44, magnify: 1.06 };
/** With room for the play button */
const VIEWS_AROUND = { ...VIEWS_SIZE, gap: 56 };
const NOTHING = { note: undefined, music: [] };

/** The player, the artist's note, the songs with the trailer, or the project's information. */
const OwnedDisc: React.FC<OwnedDiscProps> = ({ disc, cd, fromArtists, justScanned, water, shore }) => {
  const { drops, redeemed, isNew, onSeen, onOpenMusic, onOpenArtist } = fromArtists;
  // Music got in a place is already the end of the way: nothing more hangs on it
  const { note, music } = disc.fromMap ? NOTHING : dropsOfDisc(drops, disc, redeemed);
  const [video, setVideo] = useState<'first' | 'again' | null>(() =>
    justScanned && disc.artistVideo && !wasVideoSeen(disc.id) ? 'first' : null
  );
  const [view, setView] = useState<View>(disc.tracks.length > 0 ? 'songs' : 'project');
  // In sight as soon as the disc is
  const inSight = [note, ...music].flatMap((d) => d?.id ?? []);
  useEffect(() => {
    if (inSight.length > 0) onSeen(inSight);
  }, [inSight.join()]);
  const newDot = <span className="ml-2 inline-block w-2 h-2 rounded-full bg-athos-300 align-middle"><span className="sr-only">novo</span></span>;
  const tracks = playableTracks(withOwnedSongs(disc, cd !== undefined));
  const name = (
    <div aria-live="polite" className="disc-name flex flex-wrap items-baseline justify-center gap-x-3 text-center text-[22px] md:text-2xl leading-tight">
      <h2 className="min-w-0 font-bold text-ink break-words text-balance">{disc.title}</h2>
      <button onClick={() => onOpenArtist(disc.artistName)} className="min-h-[44px] min-w-[44px] text-muted hover:text-ink break-words">
        {shownName(disc.artistName)}
      </button>
    </div>
  );
  const frame = (songs: React.ReactNode, play?: React.ReactNode) => (
    <div className="disc-rest quiet">
      {note && (
        <figure className="mt-2 mb-3 px-4 py-2.5 flex items-start gap-3 glass-panel">
          <ArtistFace name={disc.artistName} className="mt-0.5 w-9 h-9 text-sm shrink-0" />
          <div className="min-w-0">
            <figcaption className="text-[13px] leading-[18px] text-muted">
              Recado
              {isNew(note.id) && newDot}
            </figcaption>
            <blockquote className="text-ink leading-snug whitespace-pre-line break-words">
              {noteParts(note.text).map((part, i) =>
                part.url ? (
                  <a key={i} href={part.url} target="_blank" rel="noreferrer" className="py-2 break-all underline underline-offset-4">
                    {part.text}
                  </a>
                ) : (
                  part.text
                )
              )}
            </blockquote>
          </div>
        </figure>
      )}
      {disc.tracks.length > 0 && (
        <div className="relative mt-3 mb-3">
          <GlassBar items={VIEWS} current={view} onPick={setView} className="glass-words" label="O que mostrar do disco" size={play ? VIEWS_AROUND : VIEWS_SIZE} />
          {play}
        </div>
      )}
      {view === 'songs' ? (
        <>
          {songs}
          {disc.artistVideo && (
            <button
              onClick={() => setVideo('again')}
              className="glass-button mt-3 w-full min-h-[56px] text-ink font-bold"
            >
              Ver o trailer
            </button>
          )}
        </>
      ) : (
        <DiscProject disc={disc} cd={cd} />
      )}
    </div>
  );

  return (
    <>
      {tracks.length > 0 ? (
        <DiscPlayer project={disc} tracks={tracks} water={water} shore={shore} frame={frame}>
          {name}
        </DiscPlayer>
      ) : (
        <>
          {name}
          {frame(<TrackList tracks={disc.tracks} />)}
        </>
      )}
      {music.length > 0 && (
        <section aria-labelledby="waiting-music" className="disc-rest quiet mt-8">
          <h3 id="waiting-music" className="font-bold text-ink">
            Esperando você no mapa
          </h3>
          <GlassGroup className="mt-3">
            <ul>
              {music.map((m) => (
                <li key={m.id}>
                  <button data-glass onClick={() => onOpenMusic(m)} className="w-full min-h-[64px] px-4 flex items-center gap-4 text-left">
                    <span className="flex-1 min-w-0">
                      <span className="block text-ink truncate">
                        {m.title}
                        {isNew(m.id) && newDot}
                      </span>
                      <span className="block text-sm text-muted">
                        {songCount(m.songs.length)} em {m.city}
                      </span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-muted shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </GlassGroup>
        </section>
      )}
      {video && <VideoWindow project={disc} first={video === 'first'} onDone={() => setVideo(null)} />}
    </>
  );
};
