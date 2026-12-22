import React from 'react';
import { Play } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { listenLink } from '../utils/listen';

interface DiscGridProps {
  discs: MusicProject[];
  /** Grey line under the title */
  caption: (project: MusicProject) => string;
  onSelect: (project: MusicProject) => void;
}

/** Covers in a grid. The black button opens the disc on Spotify, only when it has a link. */
export const DiscGrid: React.FC<DiscGridProps> = ({ discs, caption, onSelect }) => (
  <ul
    className={
      discs.length === 1
        ? 'max-w-md mx-auto sm:mx-0'
        : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-9 sm:gap-x-10 sm:gap-y-12'
    }
  >
    {discs.map((p) => {
      const listen = listenLink(p);
      return (
        <li key={p.id} className="relative">
          <button onClick={() => onSelect(p)} className="group block w-full text-left rounded-3xl">
            <img
              src={p.coverArt}
              alt=""
              className="w-full aspect-square object-cover rounded-3xl bg-neutral-100 transition-opacity group-hover:opacity-90"
            />
            <span className="block mt-3.5 px-1 text-lg leading-tight font-bold text-neutral-900 line-clamp-2">{p.title}</span>
            <span className="block mt-1 px-1 text-[15px] text-neutral-500 truncate">{caption(p)}</span>
          </button>
          {listen && (
            // Square overlay the size of the cover, so the button sits on its corner
            <div className="absolute inset-x-0 top-0 aspect-square pointer-events-none">
              <a
                href={listen.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${listen.label}: ${p.title}`}
                className="absolute -right-1.5 -bottom-1.5 w-12 h-12 rounded-2xl bg-neutral-900 hover:bg-neutral-700 text-white flex items-center justify-center pointer-events-auto"
              >
                <Play className="w-5 h-5 fill-current" />
              </a>
            </div>
          )}
        </li>
      );
    })}
  </ul>
);
