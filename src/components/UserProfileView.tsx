import React from 'react';
import { ChevronRight, ScanLine } from 'lucide-react';
import type { MusicProject } from '../types/music';
import type { OwnedCd } from '../lib/cdStore';
import { DiscGrid } from './DiscGrid';

interface UserProfileViewProps {
  projects: MusicProject[];
  /** CDs redeemed on this browser, newest first */
  ownedCds: OwnedCd[];
  onSelectProject: (project: MusicProject) => void;
  onOpenScanner: () => void;
  /** The team's releases, to manage their CD codes; undefined when the person is not on the team */
  teamReleases?: MusicProject[];
  onOpenCdCodes: (project: MusicProject) => void;
}

/** "Meus discos": the CDs this person has. The team also reaches the CD codes from here. */
export const UserProfileView: React.FC<UserProfileViewProps> = ({
  projects,
  ownedCds,
  onSelectProject,
  onOpenScanner,
  teamReleases,
  onOpenCdCodes,
}) => {
  const found = ownedCds.map((cd) => ({ cd, project: projects.find((p) => p.id === cd.projectId) }));
  const discs = found.flatMap(({ project }) => project ?? []);
  // Discs from before the example catalogue was removed are not real CDs
  const missing = found.filter(({ cd, project }) => !project && !cd.projectTitle.startsWith('[DEMO]'));
  const copyOf = (id: string) => {
    const cd = ownedCds.find((c) => c.projectId === id)!;
    return `cópia ${cd.copy} de ${cd.of}`;
  };

  return (
    <div className="pt-4 space-y-12">
      <h1 className="text-3xl font-bold text-neutral-900">Meus discos</h1>

      {discs.length > 0 && (
        <DiscGrid discs={discs} caption={(p) => `${p.artistName} · ${copyOf(p.id)}`} onSelect={onSelectProject} />
      )}
      {missing.length > 0 && (
        <ul className="space-y-3">
          {missing.map(({ cd }) => (
            <li key={cd.projectId}>
              <p className="text-lg font-bold text-neutral-900">{cd.projectTitle}</p>
              <p className="text-[15px] text-neutral-500">{cd.artistName} · página fora do ar neste momento</p>
            </li>
          ))}
        </ul>
      )}
      {discs.length + missing.length === 0 && (
        <div className="py-14 text-center">
          <p className="text-lg font-bold text-neutral-900">Nenhum disco ainda</p>
          <p className="mt-1 text-neutral-500">Escaneie o código que vem no CD e ele aparece aqui.</p>
          <button
            onClick={onOpenScanner}
            className="mt-6 min-h-[52px] px-7 rounded-2xl bg-neutral-900 hover:bg-neutral-700 text-white font-bold inline-flex items-center gap-2.5"
          >
            <ScanLine className="w-5 h-5" /> Escanear CD
          </button>
        </div>
      )}

      {teamReleases && teamReleases.length > 0 && (
        <section aria-labelledby="team-discs">
          <h2 id="team-discs" className="text-lg font-bold text-neutral-900">
            Códigos dos CDs
          </h2>
          <p className="text-[15px] text-neutral-500">Só a equipe vê esta parte.</p>
          <ul className="mt-3">
            {teamReleases.map((p) => (
              <li key={p.id}>
                <button onClick={() => onOpenCdCodes(p)} className="w-full min-h-[72px] flex items-center gap-4 text-left group">
                  <img src={p.coverArt} alt="" className="w-14 h-14 rounded-xl object-cover bg-neutral-100 shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-neutral-900 truncate group-hover:underline underline-offset-4">{p.title}</span>
                    <span className="block text-[15px] text-neutral-500 truncate">{p.artistName}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-neutral-400 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
