import React from 'react';
import { Play } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { listenLink } from '../utils/listen';

interface DiscGridProps {
  discs: MusicProject[];
  /** Grey line under the title */
  caption: (project: MusicProject) => string;
  /** Shown under the caption, in the shop */
  price?: (project: MusicProject) => string | null;
  onSelect: (project: MusicProject) => void;
  /** Covers that open something; the others are only shown. All of them, when absent */
  canSelect?: (project: MusicProject) => boolean;
  /** Hides the Spotify button on the corner */
  plain?: boolean;
}

/** Covers in a grid. The corner button opens the disc on Spotify, only when it has a link. */
export const DiscGrid: React.FC<DiscGridProps> = ({ discs, caption, price, onSelect, canSelect, plain }) => (
  <ul
    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-8 sm:gap-y-12"
  >
    {discs.map((p) => {
      const listen = plain ? null : listenLink(p);
      const face = (
        <>
          <img
            src={p.coverArt}
            alt=""
            className="w-full aspect-square object-cover rounded-3xl bg-control transition-opacity group-hover:opacity-90"
          />
          <span className="block mt-3.5 px-1 text-lg leading-tight font-bold text-ink line-clamp-2">{p.title}</span>
          <span className="block mt-1 px-1 text-[15px] text-muted truncate">{caption(p)}</span>
          {price?.(p) && <span className="block mt-1.5 px-1 text-lg font-bold text-ink">{price(p)}</span>}
        </>
      );
      return (
        <li key={p.id} className="relative">
          {!canSelect || canSelect(p) ? (
            <button onClick={() => onSelect(p)} className="group block w-full text-left rounded-3xl">
              {face}
            </button>
          ) : (
            face
          )}
          {listen && (
            // Square overlay the size of the cover, so the button sits on its corner
            <div className="absolute inset-x-0 top-0 aspect-square pointer-events-none">
              <a
                href={listen.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${listen.label}: ${p.title}`}
                className="absolute -right-1.5 -bottom-1.5 w-12 h-12 rounded-2xl bg-action hover:bg-action-hover text-white flex items-center justify-center pointer-events-auto"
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
