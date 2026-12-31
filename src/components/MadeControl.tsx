import React, { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { GlassGroup } from './GlassGroup';

const step = 'w-11 h-11 shrink-0 flex items-center justify-center text-athos-300 disabled:opacity-30';
const MOST = 5000;

interface MadeControlProps {
  /** Discs with paid orders and no CD for them, and how many are missing */
  missing: { project: MusicProject; count: number }[];
  busy: boolean;
  onMade: (projectId: string, count: number) => void;
}

/** "Pedidos", A fabricar: only what the factory needs, which disc and how many. The ones made go to the stock, and the orders that waited go to Entregar, where the person and the address are. */
export const MadeControl: React.FC<MadeControlProps> = ({ missing, busy, onMade }) => {
  /** Starts at what is missing: most times it is just one tap */
  const [typed, setTyped] = useState<Record<string, string>>({});
  return (
    <GlassGroup><ul>
      {missing.map(({ project, count }) => {
        const text = typed[project.id] ?? String(count);
        const made = Number(text);
        const valid = text.trim() !== '' && Number.isInteger(made) && made >= 0 && made <= MOST;
        const set = (next: string) => setTyped((all) => ({ ...all, [project.id]: next }));
        return (
          <li key={project.id} data-glass className="p-3">
            <div className="px-1 sm:px-0 flex items-center gap-3">
              <img src={project.coverArt} alt="" className="w-14 h-14 rounded-2xl object-cover bg-control shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-ink truncate">{project.title}</p>
                <p className="text-sm font-bold text-amber-300">{count === 1 ? 'Falta 1 CD' : `Faltam ${count} CDs`}</p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center shrink-0">
                <button onClick={() => set(String(made - 1))} disabled={!valid || made <= 0} aria-label={`Um fabricado a menos de ${project.title}`} className={step}>
                  <Minus className="w-5 h-5" />
                </button>
                <input
                  type="number"
                  min={0}
                  max={MOST}
                  value={text}
                  onChange={(e) => set(e.target.value)}
                  aria-label={`CDs fabricados de ${project.title}`}
                  className="count w-9 h-11 text-center text-lg font-bold tabular-nums text-ink"
                />
                <button onClick={() => set(String(made + 1))} disabled={!valid || made >= MOST} aria-label={`Mais um fabricado de ${project.title}`} className={step}>
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <button
                onClick={() => {
                  onMade(project.id, made);
                  setTyped(({ [project.id]: _done, ...rest }) => rest);
                }}
                disabled={busy || !valid || made === 0}
                className="flex-1 min-h-[48px] px-2 glass-action font-bold disabled:opacity-40"
              >
                {made === 1 ? 'Fabricado' : 'Fabricados'}
              </button>
            </div>
          </li>
        );
      })}
    </ul></GlassGroup>
  );
};
