import React, { useState } from 'react';
import { ChevronRight, ScanLine } from 'lucide-react';
import { shownName } from '../data/artists';
import type { MusicProject } from '../types/music';
import type { OwnedCd } from '../lib/cdStore';
import { placeDisc, usePlaceCovers } from '../lib/dropsStore';
import { unseenDrops, type PlaceMusic } from '../types/artistDrops';
import { useAuth } from '../lib/auth';
import type { Order } from '../utils/orders';
import { AccountPanel } from './AccountPanel';
import { DiscCases, type FromArtists } from './DiscCases';
import { MyOrders } from './MyOrders';

interface UserProfileViewProps {
  projects: MusicProject[];
  /** The discs of this person's library: their own and, in the test phase, everyone's */
  library: MusicProject[];
  /** CDs in the person's account (or in this browser, without the database), newest first */
  ownedCds: OwnedCd[];
  /** Music this person got in places of the city: each one is a disc of the library too */
  placeMusic: PlaceMusic[];
  fromArtists: FromArtists;
  onOpenScanner: () => void;
  /** The disc that was just scanned, or the music just got, to open on it */
  justScanned?: string;
  /** The team's releases, to manage their CD codes; undefined when the person is not on the team */
  teamReleases?: MusicProject[];
  onOpenCdCodes: (project: MusicProject) => void;
  onOpenOrder: (order: Order) => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

/** "Meus discos": the CDs this person has, in their cases, with the songs, the artist's video and the details of the one in front. The team also reaches the CD codes from here. */
export const UserProfileView: React.FC<UserProfileViewProps> = ({
  projects,
  library,
  ownedCds,
  placeMusic,
  fromArtists,
  onOpenScanner,
  justScanned,
  teamReleases,
  onOpenCdCodes,
  onOpenOrder,
  onOpenPrivacy,
  onOpenTerms,
}) => {
  const { enabled, loading, user, openAuth } = useAuth();
  const found = ownedCds.map((cd) => ({ cd, project: projects.find((p) => p.id === cd.projectId) }));
  const covers = usePlaceCovers(placeMusic, true);
  // Opening on the disc that has something new saves looking for it
  const [startId] = useState(
    () => justScanned ?? library.find((disc) => unseenDrops(fromArtists.drops, [disc], fromArtists.redeemed, []).some(fromArtists.isNew))?.id
  );
  // Only on this computer: /?estante=12 fills the screen with repeated discs, to try how they pass
  const fill = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('estante')) : 0;
  const discs = fill > 0 ? Array.from({ length: fill }, (_, i) => projects[i % projects.length]) : [...library, ...placeMusic.flatMap((m) => (covers[m.id] ? placeDisc(m, covers[m.id]) : []))];
  // Discs from before the example catalogue was removed are not real CDs
  const missing = found.filter(({ cd, project }) => !project && !cd.projectTitle.startsWith('[DEMO]'));

  return (
    <div className="space-y-8">
      {/* The cases say it by themselves; the title is for screen readers */}
      <h1 className={discs.length > 0 ? 'sr-only' : 'text-3xl font-bold text-ink'}>Meus discos</h1>

      {discs.length > 0 && (
        <DiscCases
          discs={discs}
          ownedCd={(p) => ownedCds.find((c) => c.projectId === p.id)}
          fromArtists={fromArtists}
          startId={startId}
          justScanned={justScanned}
        />
      )}
      {missing.length > 0 && (
        <ul className="space-y-3">
          {missing.map(({ cd }) => (
            <li key={cd.projectId}>
              <p className="text-lg font-bold text-ink">{cd.projectTitle}</p>
              <p className="text-[15px] text-muted">{shownName(cd.artistName)} · página fora do ar neste momento</p>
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

      <MyOrders account={user?.uid} onOpen={onOpenOrder} />

      {enabled && !loading && !user && (
        <div className="max-w-lg mx-auto p-5 rounded-3xl bg-panel">
          <p className="text-ink">Entre para guardar seus discos e ver todos eles em qualquer celular.</p>
          <button
            onClick={() => openAuth('generic')}
            className="mt-4 w-full min-h-[52px] px-7 rounded-2xl bg-control hover:bg-control-hover text-ink font-bold"
          >
            Entrar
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
                    <span className="block text-[15px] text-muted truncate">{shownName(p.artistName)}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 text-muted shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AccountPanel onOpenPrivacy={onOpenPrivacy} onOpenTerms={onOpenTerms} />
    </div>
  );
};
