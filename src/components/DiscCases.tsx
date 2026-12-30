import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CaseScene } from '../lib/caseScene';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { projectLinks } from '../utils/listen';
import { DiscCover } from './DiscCover';
import { DiscPlayer, TrackList } from './DiscPlayer';
import { VideoWindow, wasVideoSeen } from './VideoWindow';

interface DiscCasesProps {
  discs: MusicProject[];
  ownedCd: (project: MusicProject) => OwnedCd | undefined;
  /** A disc just scanned: it comes to the front, with the artist's video the first time */
  justScanned?: string;
}

/** The disc the person was on, to find it again when they come back to this screen */
let lastSeen: string | undefined;

/**
 * The person's CDs in their acrylic cases, and under them everything about the one in front:
 * the songs, the artist's video and what is known about this copy.
 */
export const DiscCases: React.FC<DiscCasesProps> = ({ discs, ownedCd, justScanned }) => {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<CaseScene | null>(null);
  const pulse = useRef(0);
  const [front, setFront] = useState(() => {
    const wanted = justScanned ?? lastSeen;
    return Math.max(0, discs.findIndex((d) => d.id === wanted));
  });
  const [away, setAway] = useState(false);
  const [flat, setFlat] = useState(false);
  const index = Math.min(front, discs.length - 1);
  const disc = discs[index];
  const [video, setVideo] = useState<'first' | 'again' | null>(() =>
    justScanned === disc.id && disc.artistVideo && !wasVideoSeen(disc.id) ? 'first' : null
  );

  const shown = useRef(disc.id);
  shown.current = disc.id;
  const ids = discs.map((d) => d.id).join();
  useEffect(() => {
    lastSeen = disc.id;
  }, [disc.id]);

  useEffect(() => {
    let current = true;
    // The account's discs may arrive after this screen opened: stay on the one in front
    const start = Math.max(0, discs[index]?.id === shown.current ? index : discs.findIndex((d) => d.id === shown.current));
    setFront(start);
    import('../lib/caseScene')
      .then(({ createCaseScene }) => {
        if (!current || !stage.current) return;
        scene.current = createCaseScene(
          stage.current,
          discs.map((d) => ({ cover: d.coverArt, back: d.artwork?.backCover, tint: d.accentColor })),
          { start, intro: true, bass: () => pulse.current, onFront: setFront, onAway: setAway }
        );
      })
      .catch(() => {
        // No 3D on this device: the plain cover takes its place
        if (current) setFlat(true);
      });
    return () => {
      current = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [ids]);

  const tracks = playableTracks(disc);
  const links = projectLinks(disc);
  const cd = ownedCd(disc);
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
    <div className="tn1-discs">
      <div className="tn1-discs__top">
        {discs.length > 1 && (
          <p className="text-center text-sm text-muted tabular-nums">
            {index + 1} de {discs.length}
          </p>
        )}
        {flat ? (
          <div className="pb-4">
            <div className="max-w-xs mx-auto">
              <DiscCover key={index} project={disc} />
            </div>
            {discs.length > 1 && (
              <div className="mt-4 flex justify-center gap-3">
                {([['Anterior', -1], ['Próximo', 1]] as const).map(([label, by]) => (
                  <button
                    key={label}
                    onClick={() => setFront(index + by)}
                    disabled={!discs[index + by]}
                    className="min-h-[44px] px-5 rounded-2xl bg-control hover:bg-control-hover text-ink disabled:opacity-40"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label="Seus discos. Setas para passar, Enter para virar a caixinha."
            className="tn1-stage"
          />
        )}
      </div>

      <div className={`tn1-discs__page transition-opacity duration-200 ${away ? 'opacity-0' : ''}`}>
        {/* A new disc starts from silence */}
        {tracks.length > 0 ? (
          <DiscPlayer key={index} project={disc} tracks={tracks} held={video !== null} pulse={pulse}>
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
      </div>
      {video && <VideoWindow project={disc} first={video === 'first'} onDone={() => setVideo(null)} />}
    </div>
  );
};
