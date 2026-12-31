import React from 'react';
import { shownName } from '../data/artists';
import type { MusicProject } from '../types/music';

interface DiscNameProps {
  disc: MusicProject;
  onOpenArtist: () => void;
  /** The person's copy, always in sight: "Cópia 7 de 35" */
  copy?: string;
  /** How many more discs this artist has in the same place of the list */
  others?: number;
  onOther?: () => void;
}

/** The disc and its artist, side by side on the water under the case. */
export const DiscName: React.FC<DiscNameProps> = ({ disc, onOpenArtist, copy, others = 0, onOther }) => (
  <div aria-live="polite" className="quiet disc-name flex flex-wrap items-baseline justify-center gap-x-3 text-center text-[22px] md:text-2xl leading-tight">
    <h1 className="min-w-0 font-bold text-ink break-words text-balance">
      {disc.title}
    </h1>
    <button onClick={onOpenArtist} className="min-h-[44px] min-w-[44px] text-muted hover:text-ink break-words">
      {shownName(disc.artistName)}
    </button>
    {copy && <p className="basis-full -mt-1.5 lg:mt-0 text-[15px] text-muted">{copy}</p>}
    {others > 0 && (
      <button onClick={onOther} className="basis-full min-h-[44px] text-base text-muted underline decoration-line underline-offset-4 hover:text-ink">
        {others === 1 ? 'Outro disco' : `Mais ${others} discos`}
      </button>
    )}
  </div>
);
