import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Play } from 'lucide-react';
import type { OwnedCd } from '../lib/cdStore';
import { withOwnedSongs } from '../lib/songs';
import { dropsOfDisc, songCount, type ArtistDrop, type DiscClip, type PlaceMusic } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { ArtistFace } from './ArtistFace';
import { CaseStage } from './CaseStage';
import { ClipWindow } from './ClipWindow';
import { DiscPlayer, TrackList } from './DiscPlayer';
import { DiscProject } from './DiscProject';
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

type View = 'songs' | 'project' | 'clips';
const VIEWS: [View, string][] = [
  ['songs', 'Faixas'],
  ['project', 'Informações'],
  ['clips', 'Clipes'],
];
const NOTHING = { note: undefined, clips: [], music: [] };

/** The player, the artist's note, the songs, the project's information or the clips, and the artist's video. */
const OwnedDisc: React.FC<OwnedDiscProps> = ({ disc, cd, fromArtists, justScanned, pulse, onTurnCase }) => {
  const { drops, redeemed, isNew, onSeen, onOpenMusic } = fromArtists;
  // Music got in a place is already the end of the way: nothing more hangs on it
  const { note, clips, music } = disc.fromMap ? NOTHING : dropsOfDisc(drops, disc, redeemed);
  const [video, setVideo] = useState<'first' | 'again' | null>(() =>
    justScanned && disc.artistVideo && !wasVideoSeen(disc.id) ? 'first' : null
  );
  const [clip, setClip] = useState<DiscClip | null>(null);
  const [view, setView] = useState<View>(disc.tracks.length > 0 ? 'songs' : 'project');
  const views = VIEWS.filter(([id]) => (id === 'songs' ? disc.tracks.length > 0 : id === 'project' || clips.length > 0));
  // The note and the music waiting are in sight as soon as the disc is; the clips, when they open
  const inSight = [note, ...music, ...(view === 'clips' ? clips : [])].flatMap((d) => d?.id ?? []);
  useEffect(() => {
    if (inSight.length > 0) onSeen(inSight);
  }, [inSight.join()]);
  const newDot = <span className="ml-2 inline-block w-2 h-2 rounded-full bg-athos-300 align-middle"><span className="sr-only">novo</span></span>;
  const tracks = playableTracks(withOwnedSongs(disc, cd !== undefined));
  const name = (
    <div aria-live="polite">
      <h2 className="text-3xl md:text-4xl leading-tight font-bold text-ink break-words">{disc.title}</h2>
      <p className="mt-1 text-lg text-muted">{disc.artistName}</p>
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
        <figure className="mt-4 mb-3 p-5 rounded-3xl bg-panel">
          <figcaption className="flex items-center gap-3 font-bold text-ink">
            <ArtistFace name={disc.artistName} className="w-8 h-8 text-sm" />
            <span>
              Recado
              {isNew(note.id) && newDot}
            </span>
          </figcaption>
          <blockquote className="mt-3 text-ink leading-relaxed whitespace-pre-line break-words">{note.text}</blockquote>
        </figure>
      )}
      {views.length > 1 && (
        <div className="mt-2 mb-1 flex gap-6">
          {views.map(([id, label]) => (
            <button
              key={id}
              onClick={() => choose(id)}
              aria-pressed={view === id}
              className={`min-h-[48px] font-bold ${view === id ? 'text-ink' : 'text-muted hover:text-ink'}`}
            >
              {label}
              {id === 'clips' && clips.some((c) => isNew(c.id)) && newDot}
            </button>
          ))}
        </div>
      )}
      {view === 'songs' ? (
        songs
      ) : view === 'clips' && clips.length > 0 ? (
        <ul>
          {clips.map((c) => (
            <li key={c.id}>
              <button onClick={() => setClip(c)} className="w-full min-h-[56px] flex items-center gap-4 text-left text-ink">
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span className="flex-1 min-w-0 truncate">{c.title}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <DiscProject disc={disc} cd={cd} />
      )}
    </>
  );

  return (
    <>
      {tracks.length > 0 ? (
        <DiscPlayer project={disc} tracks={tracks} held={video !== null || clip !== null} pulse={pulse} frame={frame}>
          {name}
        </DiscPlayer>
      ) : (
        <>
          {name}
          {frame(<TrackList tracks={disc.tracks} />)}
        </>
      )}
      {disc.artistVideo && (
        <button
          onClick={() => setVideo('again')}
          className="mt-5 w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold"
        >
          Ver o vídeo
        </button>
      )}
      {music.length > 0 && (
        <section aria-labelledby="waiting-music" className="mt-8">
          <h3 id="waiting-music" className="font-bold text-ink">
            Esperando você no mapa
          </h3>
          <ul>
            {music.map((m) => (
              <li key={m.id}>
                <button onClick={() => onOpenMusic(m)} className="w-full min-h-[64px] flex items-center gap-4 border-b border-line text-left">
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
        </section>
      )}
      {clip && <ClipWindow clip={clip} onDone={() => setClip(null)} />}
      {video && <VideoWindow project={disc} first={video === 'first'} onDone={() => setVideo(null)} />}
    </>
  );
};
