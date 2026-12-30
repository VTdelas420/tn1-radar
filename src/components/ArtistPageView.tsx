import React, { useMemo } from 'react';
import { artistInfo } from '../data/artists';
import type { MusicProject } from '../types/music';
import { artistKey, newestFirst } from '../utils/activeReleases';
import { discFacts } from '../utils/discFacts';
import { webLink } from '../utils/listen';
import { DiscGrid } from './DiscGrid';
import { PageBar, ShareButton } from './PageBar';

interface ArtistPageViewProps {
  /** As on the disc */
  name: string;
  /** This page's address, to share */
  path: string;
  projects: MusicProject[];
  onBack: () => void;
  onSelectProject: (project: MusicProject) => void;
}

/** An artist: photo, a few words, links (src/data/artists.ts) and discs. No counts. */
export const ArtistPageView: React.FC<ArtistPageViewProps> = ({ name, path, projects, onBack, onSelectProject }) => {
  const info = artistInfo(name);
  const releases = useMemo(
    () => projects.filter((p) => artistKey(p.artistName) === artistKey(name)).sort(newestFirst),
    [projects, name]
  );
  const links = (info?.links ?? []).flatMap((raw) => webLink(raw) ?? []);

  return (
    <div>
      <PageBar onBack={onBack}>
        <ShareButton text={`${name} na TN1`} path={path} />
      </PageBar>

      <header className="pt-4 pb-12 flex flex-col items-center text-center">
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
        <h1 className="mt-5 text-3xl font-bold text-ink break-words">{name}</h1>
        {info?.bio && <p className="mt-3 max-w-md text-muted leading-relaxed whitespace-pre-line">{info.bio}</p>}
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
        <DiscGrid discs={releases} caption={(disc) => discFacts(disc)} onSelect={onSelectProject} />
      </section>
    </div>
  );
};
