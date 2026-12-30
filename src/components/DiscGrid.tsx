import React from 'react';
import type { MusicProject } from '../types/music';

interface DiscGridProps {
  discs: MusicProject[];
  /** Grey line under the title */
  caption: (project: MusicProject) => string;
  onSelect: (project: MusicProject) => void;
  /** Covers that open something; the others are only shown. All of them, when absent */
  canSelect?: (project: MusicProject) => boolean;
}

/** Covers in a grid, with nothing on top of them. */
export const DiscGrid: React.FC<DiscGridProps> = ({ discs, caption, onSelect, canSelect }) => (
  <ul
    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-8 sm:gap-y-12"
  >
    {discs.map((p) => {
      const face = (
        <>
          <img
            src={p.coverArt}
            alt=""
            className="w-full aspect-square object-cover rounded-3xl bg-control transition-opacity group-hover:opacity-90"
          />
          <span className="block mt-3.5 px-1 text-lg leading-tight font-bold text-ink line-clamp-2">{p.title}</span>
          <span className="block mt-1 px-1 text-[15px] text-muted truncate">{caption(p)}</span>
        </>
      );
      return (
        <li key={p.id}>
          {!canSelect || canSelect(p) ? (
            <button onClick={() => onSelect(p)} className="group block w-full text-left rounded-3xl">
              {face}
            </button>
          ) : (
            face
          )}
        </li>
      );
    })}
  </ul>
);
