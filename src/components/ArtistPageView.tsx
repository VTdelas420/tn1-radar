import React, { useMemo } from 'react';
import { artistInfo } from '../data/artists';
import type { MusicProject } from '../types/music';
import { artistKey, newestFirst } from '../utils/activeReleases';
import { discFacts } from '../utils/discFacts';
import { webLink } from '../utils/listen';
import { CaseRows } from './CaseRows';
import { CaseStage } from './CaseStage';
import { PageBar, ShareButton } from './PageBar';

interface ArtistPageViewProps {
  /** As on the disc */
  name: string;
  /** This page's address, to share */
  path: string;
  projects: MusicProject[];
  onBack: () => void;
  /** To "Meus discos" when the person has it, to the shop when not */
  onOpenDisc: (project: MusicProject) => void;
}

/** An artist: photo, where they are from, a few words, links (src/data/artists.ts) and discs, in their cases. No counts. */
export const ArtistPageView: React.FC<ArtistPageViewProps> = ({ name, path, projects, onBack, onOpenDisc }) => {
  const info = artistInfo(name);
  const releases = useMemo(
    () => projects.filter((p) => artistKey(p.artistName) === artistKey(name)).sort(newestFirst),
    [projects, name]
  );
  // Only on this computer: /artista/savita?estante=7 repeats the discs, to see the rows
  const fill = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('estante')) : 0;
  const discs = fill > 0 ? Array.from({ length: fill }, (_, i) => projects[i % projects.length]) : releases;
  const links = (info?.links ?? []).flatMap((raw) => webLink(raw) ?? []);

  return (
    <div>
      <PageBar onBack={onBack}>
        <ShareButton text={`${name} na TN1`} path={path} />
      </PageBar>

      <header className="pt-4 pb-6 flex flex-col items-center text-center">
        {info?.photo ? (
          <img src={info.photo} alt={`Foto de ${name}`} className="w-40 h-40 rounded-full object-cover bg-control" />
        ) : (
          <span
            aria-hidden="true"
            className="w-28 h-28 rounded-full bg-control text-ink text-4xl font-bold flex items-center justify-center"
          >
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <h1 className="mt-5 text-3xl font-bold text-ink break-words">
          {/* Here the light on the cases comes from the artist, not from the logo (logoLight.ts) */}
          <span data-logo-light>{name}</span>
        </h1>
        {info?.from && <p className="mt-1 text-muted">{info.from}</p>}
        {info?.bio && <p className="mt-3 max-w-md text-ink leading-relaxed whitespace-pre-line">{info.bio}</p>}
        {links.length > 0 && (
          <div className="mt-5 px-3 flex flex-wrap justify-center rounded-3xl border border-line">
            {links.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] px-3 flex items-center text-[15px] font-bold text-ink hover:underline underline-offset-4"
              >
                {link.name}
              </a>
            ))}
          </div>
        )}
      </header>

      <section aria-label="Discos">
        {discs.length > 1 ? (
          <CaseRows discs={discs} onOpen={onOpenDisc} />
        ) : (
          <CaseStage discs={discs} screen="artist" onOpen={onOpenDisc}>
            {(disc) => (
              <button onClick={() => onOpenDisc(disc)} className="group w-full min-h-[56px] text-center">
                <span className="block text-2xl leading-tight font-bold text-ink break-words group-hover:underline underline-offset-4">{disc.title}</span>
                <span className="block mt-1 text-[15px] text-muted">{discFacts(disc)}</span>
              </button>
            )}
          </CaseStage>
        )}
      </section>
    </div>
  );
};
