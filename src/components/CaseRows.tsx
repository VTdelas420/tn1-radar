import React, { useRef } from 'react';
import { useCases } from '../lib/useCases';
import type { MusicProject } from '../types/music';
import { cellSpot } from '../utils/caseSpots';

/** Several CDs in their 3D cases, three in each row; touching one opens it. */
export const CaseRows: React.FC<{ discs: MusicProject[]; onOpen: (disc: MusicProject) => void }> = ({ discs, onOpen }) => {
  const rows = useRef<HTMLUListElement>(null);
  const cells = () => [...(rows.current?.querySelectorAll<HTMLElement>('[data-case]') ?? [])];
  const { state, arriving } = useCases({
    discs,
    pad: rows,
    seen: () => discs.map((d) => d.id),
    spot: (index) => {
      const cell = cells()[index];
      return cell && rows.current ? cellSpot(cell.getBoundingClientRect(), rows.current.getBoundingClientRect()) : undefined;
    },
    options: () => ({ start: 0, bass: () => 0, onFront: () => {}, onAway: () => {}, cells: cells() }),
  });

  return (
    <ul
      ref={rows}
      className={`tn1-row -mx-2 pt-4 max-w-4xl sm:mx-auto flex flex-wrap justify-center gap-y-6 ${state === 'ready' ? 'is-ready' : ''} ${arriving ? 'is-arriving' : ''}`}
    >
      {discs.map((disc, i) => (
        <li key={`${i}-${disc.id}`} className="w-1/3">
          <button onClick={() => onOpen(disc)} className="group w-full px-1 rounded-2xl text-center">
            <span data-case className="flex items-center justify-center aspect-[1.1]">
              <img src={disc.coverArt} alt="" className="tn1-row__cover w-4/5 aspect-square object-cover" />
            </span>
            <span className="mt-1 text-[15px] leading-tight font-bold text-ink break-words line-clamp-2 group-hover:underline underline-offset-4">
              {disc.title}
            </span>
            <span className="block mt-0.5 text-sm text-muted">{disc.releaseDate.slice(0, 4)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
};
