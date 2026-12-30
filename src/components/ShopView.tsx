import React, { useMemo } from 'react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import type { Stock } from '../utils/orders';
import { newestFirst } from '../utils/activeReleases';
import { BuyDisc } from './BuyDisc';
import { CaseStage } from './CaseStage';

interface ShopViewProps {
  projects: MusicProject[];
  ownedCds: Record<string, OwnedCd | undefined>;
  /** What is on sale now */
  stock: Stock[];
  /** Artists who left something on the map */
  onMap: string[];
  onBuy: (project: MusicProject) => void;
  onOpenArtist: (project: MusicProject) => void;
  onOpenScanner: () => void;
}

/** Home: the TN1 discs in their cases, as in "Meus discos". Only the ones the person does not have: the others are there. Discs with a CD ready come first, then the newest. */
export const ShopView: React.FC<ShopViewProps> = ({ projects, ownedCds, stock, onMap, onBuy, onOpenArtist, onOpenScanner }) => {
  const discs = useMemo(
    () =>
      projects
        .filter((p) => p.cd && !ownedCds[p.id])
        .sort((a, b) => Number(b.cd!.status === 'have') - Number(a.cd!.status === 'have') || newestFirst(a, b)),
    [projects, ownedCds]
  );
  const anyDisc = projects.some((p) => p.cd);

  return (
    <div className="pt-3">
      <h1 className="text-3xl font-bold text-ink">Loja</h1>
      {discs.length === 0 ? (
        <p className="py-20 text-center text-muted">
          {anyDisc ? 'Você já tem todos os discos. Os próximos aparecem aqui.' : 'Os primeiros discos estão chegando.'}
        </p>
      ) : (
        <CaseStage discs={discs} screen="shop">
          {(disc) => (
            <BuyDisc
              key={disc.id}
              project={disc}
              stock={stock.find((s) => s.projectId === disc.id)}
              hasMusic={onMap.includes(disc.artistName)}
              onBuy={() => onBuy(disc)}
              onOpenArtist={() => onOpenArtist(disc)}
              onOpenScanner={onOpenScanner}
            />
          )}
        </CaseStage>
      )}
    </div>
  );
};
