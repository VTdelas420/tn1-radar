import React from 'react';
import { useAuth } from '../lib/auth';
import type { Order } from '../utils/orders';
import { AccountPanel } from './AccountPanel';
import { MyOrders } from './MyOrders';
import { TeamTools, type TeamToolsProps } from './TeamTools';

interface UserProfileViewProps {
  tools: TeamToolsProps;
  onOpenOrder: (order: Order) => void;
}

/** "Perfil" ("Gestão" for the team): the person's account and orders and, for artists and the team, their tools. The discs are in "Meus discos" (LibraryView). */
export const UserProfileView: React.FC<UserProfileViewProps> = ({ tools, onOpenOrder }) => {
  const { enabled, loading, user, isAdmin, openAuth } = useAuth();
  const hasTools = tools.isTeam || Boolean(tools.artistArea || tools.handSale);
  // In the tiles, privacy has its own, except for admins, who have the reports there
  const hasTile = hasTools && !(tools.isTeam && isAdmin);
  const account = <AccountPanel hasPrivacy={!hasTile} />;
  return (
    <div className={`max-w-md mx-auto pt-3 space-y-8 ${tools.isTeam ? 'lg:max-w-4xl' : ''}`}>
      <div>
        <h1 className="text-3xl font-bold text-ink">{tools.isTeam ? 'Gestão' : 'Perfil'}</h1>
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

      {hasTools && <TeamTools {...tools} key={user?.uid} account={account} />}

      <MyOrders account={user?.uid} onOpen={onOpenOrder} />

      {!hasTools && account}
    </div>
  );
};
