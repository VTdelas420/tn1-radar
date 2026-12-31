import React from 'react';
import { ChevronRight } from 'lucide-react';
import { shownName } from '../data/artists';
import type { MusicProject } from '../types/music';
import { useAuth } from '../lib/auth';
import type { Order } from '../utils/orders';
import { AccountPanel } from './AccountPanel';
import { GlassGroup } from './GlassGroup';
import { MyOrders } from './MyOrders';
import { TeamTools, type TeamToolsProps } from './TeamTools';

interface UserProfileViewProps {
  tools: TeamToolsProps;
  /** The team's releases, to manage their CD codes; undefined when the person is not on the team */
  teamReleases?: MusicProject[];
  onOpenCdCodes: (project: MusicProject) => void;
  onOpenOrder: (order: Order) => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

/** "Perfil": the person's account and orders and, for artists and the team, their tools. The discs are in "Meus discos" (LibraryView). */
export const UserProfileView: React.FC<UserProfileViewProps> = ({ tools, teamReleases, onOpenCdCodes, onOpenOrder, onOpenPrivacy, onOpenTerms }) => {
  const { enabled, loading, user, openAuth } = useAuth();
  return (
    <div className="max-w-xl mx-auto pt-3 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-ink">Perfil</h1>
        {enabled && !loading && !user && (
          <>
            <p className="mt-2 text-muted">Entre para guardar seus discos e ver todos eles em qualquer celular.</p>
            <button
              onClick={() => openAuth('generic')}
              className="glass-action mt-5 w-full min-h-[56px] px-10 font-bold"
            >
              Entrar
            </button>
          </>
        )}
      </div>

      <TeamTools {...tools} />

      <MyOrders account={user?.uid} onOpen={onOpenOrder} />

      {teamReleases && teamReleases.length > 0 && (
        <section aria-labelledby="team-discs">
          <h2 id="team-discs" className="text-lg font-bold text-ink">
            Códigos dos CDs
          </h2>
          <p className="text-[15px] text-muted">Só a equipe vê esta parte.</p>
          <GlassGroup className="mt-3">
            <ul>
              {teamReleases.map((p) => (
                <li key={p.id}>
                  <button data-glass onClick={() => onOpenCdCodes(p)} className="w-full min-h-[76px] pl-2.5 pr-4 flex items-center gap-4 text-left">
                    <img src={p.coverArt} alt="" className="w-14 h-14 rounded-xl object-cover bg-control shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-ink truncate">{p.title}</span>
                      <span className="block text-[15px] text-muted truncate">{shownName(p.artistName)}</span>
                    </span>
                    <ChevronRight className="w-5 h-5 text-muted shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </GlassGroup>
        </section>
      )}

      <AccountPanel onOpenPrivacy={onOpenPrivacy} onOpenTerms={onOpenTerms} />
    </div>
  );
};
