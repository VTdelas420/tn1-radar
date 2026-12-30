import React, { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { projectLinks } from '../utils/listen';
import { CaseStage } from './CaseStage';
import { DiscPlayer, TrackList } from './DiscPlayer';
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
      {(disc, index) => (
        <OwnedDisc key={index} disc={disc} cd={ownedCd(disc)} justScanned={justScanned === disc.id} pulse={pulse} />
      )}
    </CaseStage>
  );
};

/** The songs, the artist's video and what is known about this copy. */
const OwnedDisc: React.FC<{ disc: MusicProject; cd?: OwnedCd; justScanned: boolean; pulse: React.RefObject<number> }> = ({
  disc,
  cd,
  justScanned,
  pulse,
}) => {
  const [video, setVideo] = useState<'first' | 'again' | null>(() =>
    justScanned && disc.artistVideo && !wasVideoSeen(disc.id) ? 'first' : null
  );
  const tracks = playableTracks(disc);
  const links = projectLinks(disc);
  const story = [disc.description, disc.linerNotes].filter(Boolean).join('\n\n');
  const facts = [
    disc.releaseDate.slice(0, 4),
    [disc.city, disc.state].filter(Boolean).join(', '),
    cd && `Cópia ${cd.copy} de ${cd.of}`,
    cd && `Seu desde ${new Date(cd.redeemedAt).toLocaleDateString('pt-BR')}`,
  ].filter(Boolean);
  const name = (
    <div aria-live="polite">
      <h2 className="text-3xl md:text-4xl leading-tight font-bold text-ink break-words">{disc.title}</h2>
      <p className="mt-1 text-lg text-muted">{disc.artistName}</p>
    </div>
  );

  return (
    <>
      {tracks.length > 0 ? (
        <DiscPlayer project={disc} tracks={tracks} held={video !== null} pulse={pulse}>
          {name}
        </DiscPlayer>
      ) : (
        <>
          {name}
          {disc.tracks.length > 0 && <TrackList tracks={disc.tracks} />}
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
      {story && <p className="mt-6 text-ink leading-relaxed whitespace-pre-line">{story}</p>}
      <p className="mt-5 text-sm text-muted">{facts.join(' · ')}</p>
      {links.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-x-5">
          {links.map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] inline-flex items-center gap-1 text-sm text-muted hover:text-ink"
              >
                {link.name} <ArrowUpRight className="w-4 h-4" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {video && <VideoWindow project={disc} first={video === 'first'} onDone={() => setVideo(null)} />}
    </>
  );
};
