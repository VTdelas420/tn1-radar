import React, { useRef, useState } from 'react';
import type { OwnedCd } from '../lib/cdStore';
import { withOwnedSongs } from '../lib/songs';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { CaseStage } from './CaseStage';
import { DiscPlayer, TrackList } from './DiscPlayer';
import { DiscProject } from './DiscProject';
import { VideoWindow, wasVideoSeen } from './VideoWindow';

interface DiscCasesProps {
  discs: MusicProject[];
  ownedCd: (project: MusicProject) => OwnedCd | undefined;
  /** A disc just scanned: it comes to the front, with the artist's video the first time */
  justScanned?: string;
}

/** The person's CDs in their cases, and under them everything about the one in front. */
export const DiscCases: React.FC<DiscCasesProps> = ({ discs, ownedCd, justScanned }) => {
  const pulse = useRef(0);
  return (
    <CaseStage discs={discs} screen="library" startId={justScanned} pulse={pulse}>
      {/* A new disc starts from silence, hence the key */}
      {(disc, index, spin) => (
        <OwnedDisc
          key={index}
          disc={disc}
          cd={ownedCd(disc)}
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
  justScanned: boolean;
  pulse: React.RefObject<number>;
  onTurnCase: () => void;
}

const VIEWS = [
  ['songs', 'Faixas'],
  ['project', 'Projeto'],
] as const;

/** The player, the songs or the project's information, and the artist's video. */
const OwnedDisc: React.FC<OwnedDiscProps> = ({ disc, cd, justScanned, pulse, onTurnCase }) => {
  const [video, setVideo] = useState<'first' | 'again' | null>(() =>
    justScanned && disc.artistVideo && !wasVideoSeen(disc.id) ? 'first' : null
  );
  const [view, setView] = useState<(typeof VIEWS)[number][0]>(disc.tracks.length > 0 ? 'songs' : 'project');
  const tracks = playableTracks(withOwnedSongs(disc, cd !== undefined));
  const name = (
    <div aria-live="polite">
      <h2 className="text-3xl md:text-4xl leading-tight font-bold text-ink break-words">{disc.title}</h2>
      <p className="mt-1 text-lg text-muted">{disc.artistName}</p>
    </div>
  );
  const choose = (next: typeof view) => {
    if (next === view) return;
    setView(next);
    // The case shows its back and front as the information opens
    if (next === 'project') onTurnCase();
  };
  const frame = (songs: React.ReactNode) => (
    <>
      {disc.tracks.length > 0 && (
        <div className="mt-2 mb-1 flex gap-6">
          {VIEWS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => choose(id)}
              aria-pressed={view === id}
              className={`min-h-[48px] font-bold ${view === id ? 'text-ink' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {view === 'songs' ? songs : <DiscProject disc={disc} cd={cd} />}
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
      {disc.artistVideo && (
        <button
          onClick={() => setVideo('again')}
          className="mt-5 w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold"
        >
          Ver o vídeo
        </button>
      )}
      {video && <VideoWindow project={disc} first={video === 'first'} onDone={() => setVideo(null)} />}
    </>
  );
};
