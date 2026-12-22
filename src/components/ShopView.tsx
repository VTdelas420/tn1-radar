import React, { useMemo } from 'react';
import type { MusicProject } from '../types/music';
import { newestFirst } from '../utils/activeReleases';
import { formatBrl } from '../utils/monetization';
import { DiscGrid } from './DiscGrid';
import { Tn1Logo } from './Tn1Logo';

interface ShopViewProps {
  projects: MusicProject[];
  onSelectProject: (project: MusicProject) => void;
}

/** Home: the TN1 discs, covers only. Discs with a CD ready come first, then the newest. */
export const ShopView: React.FC<ShopViewProps> = ({ projects, onSelectProject }) => {
  const discs = useMemo(
    () =>
      projects
        .filter((p) => p.cd)
        .sort((a, b) => Number(b.cd!.status === 'have') - Number(a.cd!.status === 'have') || newestFirst(a, b)),
    [projects]
  );

  return (
    <div className="pt-4">
      <h1 className="sr-only">Loja</h1>
      {discs.length === 0 ? (
        <p className="py-20 text-center text-muted">Os primeiros discos estão chegando.</p>
      ) : (
        <DiscGrid
          discs={discs}
          caption={(p) => (p.priceBrl > 0 ? `${p.artistName} · ${formatBrl(p.priceBrl)}` : p.artistName)}
          onSelect={onSelectProject}
        />
      )}
      <Tn1Logo outline className="w-full max-w-md mx-auto mt-24 text-[#4a5cff]" />
    </div>
  );
};
