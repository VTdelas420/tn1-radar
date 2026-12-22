import React, { useState } from 'react';
import { ChevronRight, ScanLine } from 'lucide-react';
import type { MusicProject } from '../types/music';
import type { OwnedCd } from '../lib/cdStore';
import { LIBRARY_SAMPLE_ID } from '../data/tn1Discs';
import { isDemoMode } from '../lib/firebase';
import { projectLinks } from '../utils/listen';
import { DiscGrid } from './DiscGrid';
import { LinksSheet } from './LinksSheet';

interface UserProfileViewProps {
  projects: MusicProject[];
  /** CDs redeemed on this browser, newest first */
  ownedCds: OwnedCd[];
  onOpenScanner: () => void;
  /** The team's releases, to manage their CD codes; undefined when the person is not on the team */
  teamReleases?: MusicProject[];
  onOpenCdCodes: (project: MusicProject) => void;
}

/** "Meus discos": the CDs this person has, kept there; a cover opens the project's links, when it has any. The team also reaches the CD codes from here. */
export const UserProfileView: React.FC<UserProfileViewProps> = ({
  projects,
  ownedCds,
  onOpenScanner,
  teamReleases,
  onOpenCdCodes,
}) => {
  const [linksOf, setLinksOf] = useState<MusicProject | null>(null);
  const found = ownedCds.map((cd) => ({ cd, project: projects.find((p) => p.id === cd.projectId) }));
  const owned = found.flatMap(({ project }) => project ?? []);
  const sample = isDemoMode && !owned.some((p) => p.id === LIBRARY_SAMPLE_ID) ? projects.filter((p) => p.id === LIBRARY_SAMPLE_ID) : [];
  const discs = [...owned, ...sample];
  // Discs from before the example catalogue was removed are not real CDs
  const missing = found.filter(({ cd, project }) => !project && !cd.projectTitle.startsWith('[DEMO]'));
  const copyOf = (id: string) => {
    const cd = ownedCds.find((c) => c.projectId === id);
    return cd ? ` · cópia ${cd.copy} de ${cd.of}` : '';
  };

  return (
    <div className="pt-4 space-y-12">
      <h1 className="text-3xl font-bold text-ink">Meus discos</h1>

      {discs.length > 0 && (
        <DiscGrid
          discs={discs}
          caption={(p) => `${p.artistName}${copyOf(p.id)}`}
          onSelect={setLinksOf}
          canSelect={(p) => projectLinks(p).length > 0}
          plain
        />
      )}
      {missing.length > 0 && (
        <ul className="space-y-3">
          {missing.map(({ cd }) => (
            <li key={cd.projectId}>
              <p className="text-lg font-bold text-ink">{cd.projectTitle}</p>
              <p className="text-[15px] text-muted">{cd.artistName} · página fora do ar neste momento</p>
            </li>
          ))}
        </ul>
      )}
      {discs.length + missing.length === 0 && (
        <div className="py-14 text-center">
          <p className="text-lg font-bold text-ink">Nenhum disco ainda</p>
          <p className="mt-1 text-muted">Escaneie o código que vem no CD e ele aparece aqui.</p>
          <button
            onClick={onOpenScanner}
            className="mt-6 min-h-[52px] px-7 rounded-2xl bg-action hover:bg-action-hover text-white font-bold inline-flex items-center gap-2.5"
          >
            <ScanLine className="w-5 h-5" /> Escanear CD
          </button>
        </div>
      )}

      {teamReleases && teamReleases.length > 0 && (
        <section aria-labelledby="team-discs">
          <h2 id="team-discs" className="text-lg font-bold text-ink">
            Códigos dos CDs
          </h2>
          <p className="text-[15px] text-muted">Só a equipe vê esta parte.</p>
          <ul className="mt-3">
            {teamReleases.map((p) => (
              <li key={p.id}>
                <button onClick={() => onOpenCdCodes(p)} className="w-full min-h-[72px] flex items-center gap-4 text-left group">
                  <img src={p.coverArt} alt="" className="w-14 h-14 rounded-xl object-cover bg-control shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-ink truncate group-hover:underline underline-offset-4">{p.title}</span>
                    <span className="block text-[15px] text-muted truncate">{p.artistName}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-muted shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {linksOf && <LinksSheet project={linksOf} onClose={() => setLinksOf(null)} />}
    </div>
  );
};
