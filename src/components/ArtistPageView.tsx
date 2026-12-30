import React, { useMemo } from 'react';
import { Pencil } from 'lucide-react';
import { artistInfo, shownName } from '../data/artists';
import type { MusicProject } from '../types/music';
import { artistKey, newestFirst } from '../utils/activeReleases';
import { discFacts } from '../utils/discFacts';
import { webLink } from '../utils/listen';
import { CaseRows } from './CaseRows';
import { CaseStage } from './CaseStage';
import { PageBar, ShareButton, iconButton } from './PageBar';

interface ArtistPageViewProps {
  /** As on the disc */
  name: string;
  /** This page's address, to share */
  path: string;
  projects: MusicProject[];
  onBack: () => void;
  /** To "Meus discos" when the person has it, to the shop when not */
  onOpenDisc: (project: MusicProject) => void;
  /** Only for the artist and the team */
  onEdit?: () => void;
}

/** An artist: photo, where they are from, a few words, links (what the artist wrote, or src/data/artists.ts) and discs, in their cases. No counts. */
export const ArtistPageView: React.FC<ArtistPageViewProps> = ({ name, path, projects, onBack, onOpenDisc, onEdit }) => {
  const info = artistInfo(name);
  const shown = shownName(name);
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
        {onEdit && (
          <button onClick={onEdit} aria-label="Mudar o perfil" className={iconButton}>
            <Pencil className="w-5 h-5" />
          </button>
        )}
        <ShareButton text={`${shown} na TN1`} path={path} />
      </PageBar>

      <header className="pt-4 pb-6 flex flex-col items-center text-center">
        {info?.photo ? (
          <img src={info.photo} alt={`Foto de ${shown}`} className="w-40 h-40 rounded-full object-cover bg-control" />
        ) : (
          <span
            aria-hidden="true"
            className="w-28 h-28 rounded-full bg-control text-ink text-4xl font-bold flex items-center justify-center"
          >
            {shown.charAt(0).toUpperCase()}
          </span>
        )}
        <h1 className="mt-5 text-3xl font-bold text-ink break-words">
          {/* Here the light on the cases comes from the artist, not from the logo (logoLight.ts) */}
          <span data-logo-light>{shown}</span>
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
