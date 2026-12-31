import React, { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { OPEN_TEST } from '../config/phase';
import type { OwnedCd } from '../lib/cdStore';
import { usePlayer } from '../lib/player';
import { withSongs } from '../lib/songs';
import { dropsOfDisc, noteParts, songCount, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { ArtistFace } from './ArtistFace';
import { DiscFoot } from './DiscFoot';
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
}

interface OwnedDiscProps {
  disc: MusicProject;
  /** This disc's address, to share */
  path: string;
  cd?: OwnedCd;
  fromArtists: FromArtists;
  /** It opens with the artist's video, if it was never seen */
  justScanned: boolean;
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

/** Something the person has not seen yet */
export const NewDot = () => (
  <span className="ml-2 inline-block w-2 h-2 rounded-full bg-athos-300 align-middle">
    <span className="sr-only">novo</span>
  </span>
);

/** Under a disc of the person's: the player, the artist's note, the songs with the trailer, or the project's information. */
export const OwnedDisc: React.FC<OwnedDiscProps> = ({ disc, path, cd, fromArtists, justScanned }) => {
  const { drops, redeemed, isNew, onSeen, onOpenMusic } = fromArtists;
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
  // In the test phase the discs are everyone's, with no code
  const tracks = playableTracks(withSongs(disc, OPEN_TEST || cd !== undefined));
  const now = usePlayer();
  const isFull = now?.disc.id === disc.id && now.full;
  const frame = (songs: React.ReactNode, play?: React.ReactNode) => (
    <div className="disc-rest quiet">
      {note && (
        <figure className="mt-2 mb-3 px-4 py-2.5 flex items-start gap-3 glass-panel">
          <ArtistFace name={disc.artistName} className="mt-0.5 w-9 h-9 text-sm shrink-0" />
          <div className="min-w-0">
            <figcaption className="text-[13px] leading-[18px] text-muted">
              Recado
              {isNew(note.id) && <NewDot />}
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
          {isFull && <p className="rise rise--still mt-3 text-center text-sm text-muted">Som sem compressão, igual ao CD</p>}
        </>
      ) : (
        <>
          <DiscProject disc={disc} cd={cd} />
          {/* Music got in a place opens only for who got it */}
          {!disc.fromMap && <DiscFoot disc={disc} path={path} />}
        </>
      )}
    </div>
  );

  return (
    <>
      {tracks.length > 0 ? (
        <DiscPlayer project={disc} tracks={tracks} frame={frame} />
      ) : (
        frame(<TrackList tracks={disc.tracks} />)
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
                        {isNew(m.id) && <NewDot />}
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
