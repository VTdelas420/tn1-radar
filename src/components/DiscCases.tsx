import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { shownName } from '../data/artists';
import type { OwnedCd } from '../lib/cdStore';
import { withOwnedSongs } from '../lib/songs';
import { dropsOfDisc, noteParts, songCount, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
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
  const pulse = useRef(0);
  return (
    <CaseStage discs={discs} screen="library" startId={startId} pulse={pulse}>
      {/* A new disc starts from silence, hence the key */}
      {(disc, index, spin) => (
        <OwnedDisc
          key={`${index}-${disc.id}`}
          disc={disc}
          cd={ownedCd(disc)}
          fromArtists={fromArtists}
          justScanned={justScanned === disc.id}
          pulse={pulse}
          onTurnCase={spin}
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
  pulse: React.RefObject<number>;
  onTurnCase: () => void;
}

type View = 'songs' | 'project';
const VIEWS: GlassItem<View>[] = [
  { id: 'songs', label: 'Faixas', drawn: 'Faixas' },
  { id: 'project', label: 'Informações', drawn: 'Informações' },
];
const VIEWS_SIZE = { side: 4, bar: 52, lens: 44, magnify: 1.06 };
const NOTHING = { note: undefined, music: [] };

/** The player, the artist's note, the songs with the trailer, or the project's information. */
const OwnedDisc: React.FC<OwnedDiscProps> = ({ disc, cd, fromArtists, justScanned, pulse, onTurnCase }) => {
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
    <div aria-live="polite">
      <h2 className="text-3xl md:text-4xl leading-tight font-bold text-ink break-words">{disc.title}</h2>
      <button onClick={() => onOpenArtist(disc.artistName)} className="min-h-[44px] -mt-1 text-lg text-muted hover:text-ink">
        {shownName(disc.artistName)}
      </button>
    </div>
  );
  const choose = (next: View) => {
    if (next === view) return;
    setView(next);
    // The case shows its back and front as the information opens
    if (next === 'project') onTurnCase();
  };
  const frame = (songs: React.ReactNode) => (
    <>
      {note && (
        <figure className="mt-4 mb-3 p-5 glass-panel">
          <figcaption className="flex items-center gap-3 font-bold text-ink">
            <ArtistFace name={disc.artistName} className="w-8 h-8 text-sm" />
            <span>
              Recado
              {isNew(note.id) && newDot}
            </span>
          </figcaption>
          <blockquote className="mt-3 text-ink leading-relaxed whitespace-pre-line break-words">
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
        </figure>
      )}
      {disc.tracks.length > 0 && (
        <GlassBar items={VIEWS} current={view} onPick={choose} className="glass-words mt-3 mb-3" label="O que mostrar do disco" size={VIEWS_SIZE} />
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
    </>
  );

  return (
    <>
      {tracks.length > 0 ? (
        <DiscPlayer project={disc} tracks={tracks} held={video !== null} pulse={pulse} frame={frame}>
          {name}
        </DiscPlayer>
      ) : (
        <>
          {name}
          {frame(<TrackList tracks={disc.tracks} />)}
        </>
      )}
      {music.length > 0 && (
        <section aria-labelledby="waiting-music" className="mt-8">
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
