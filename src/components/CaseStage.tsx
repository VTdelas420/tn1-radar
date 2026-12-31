import React, { useEffect, useRef, useState } from 'react';
import { useCases } from '../lib/useCases';
import type { WaterState } from '../lib/water';
import { turned, wearOf } from '../lib/wear';
import type { MusicProject } from '../types/music';
import { stageSpot } from '../utils/caseSpots';
import { DiscCover } from './DiscCover';

interface CaseStageProps {
  discs: MusicProject[];
  /** Which screen this is: each one remembers the disc the person was on */
  screen: 'shop' | 'library' | 'disc' | 'artist';
  /** Comes to the front first, instead of the one remembered */
  startId?: string;
  /** Touching the case in front opens the disc somewhere else, instead of turning it */
  onOpen?: (disc: MusicProject) => void;
  /** The cases stand over water, which follows this (the page's part of it is WaterLine) */
  water?: React.RefObject<WaterState>;
  /** Everything about the disc in front, shown under the cases, or beside them on a computer; `shore` is the place in front of the case, where the water is */
  children: (disc: MusicProject, index: number, shore: HTMLElement | null) => React.ReactNode;
}

type Screen = CaseStageProps['screen'];
const lastSeen: Partial<Record<Screen, string>> = {};
const asked: Partial<Record<Screen, string>> = {};
/** The screen that is open now, and how to pass its discs to one of them */
const opened: Partial<Record<Screen, (discId: string) => void>> = {};
/** This disc comes to the front: at once if the screen is open, or when it opens. */
export const bringToFront = (screen: Screen, discId: string) => {
  if (opened[screen]) opened[screen](discId);
  else asked[screen] = discId;
};

/** CDs in their acrylic cases, in 3D: pull sideways to pass them, touch one to turn it (or to open it, with `onOpen`). */
export const CaseStage: React.FC<CaseStageProps> = ({ discs, screen, startId, onOpen, water, children }) => {
  const stage = useRef<HTMLDivElement>(null);
  const [wanted] = useState(() => asked[screen] ?? startId);
  const [front, setFront] = useState(() => Math.max(0, discs.findIndex((d) => d.id === (wanted ?? lastSeen[screen]))));
  const [away, setAway] = useState(false);
  const [shore, setShore] = useState<HTMLElement | null>(null);
  const index = Math.min(front, discs.length - 1);
  const disc = discs[index];

  /** The disc in front; when the list changes it is still the one from before, to find it again */
  const ids = discs.map((d) => d.id).join();
  const listed = useRef(ids);
  const shown = useRef(disc.id);
  if (listed.current === ids) shown.current = disc.id;
  const open = useRef(onOpen);
  open.current = onOpen;
  useEffect(() => {
    delete asked[screen];
    lastSeen[screen] = disc.id;
  }, [screen, disc.id]);

  /** The disc asked for may arrive after the screen opens (its cover is still coming) */
  const awaited = useRef(wanted && disc.id !== wanted ? wanted : undefined);
  const { scene, state, arriving } = useCases({
    discs,
    pad: stage,
    seen: () => [shown.current],
    spot: () => (stage.current ? stageSpot(stage.current.clientWidth, stage.current.clientHeight) : undefined),
    // Only the person's own cases are marked by use; in the shop they are new
    wear: screen === 'library' ? (d) => wearOf(d.id) : undefined,
    options: () => {
      listed.current = ids;
      if (awaited.current && discs.some((d) => d.id === awaited.current)) {
        shown.current = awaited.current;
        awaited.current = undefined;
      }
      // Discs may arrive or leave after the screen opened: stay on the one in front
      const same = discs[index].id === shown.current ? index : discs.findIndex((d) => d.id === shown.current);
      const start = same < 0 ? index : same;
      shown.current = discs[start].id;
      setFront(start);
      return {
        start,
        water: water && (() => water.current),
        onFront: setFront,
        onAway: setAway,
        onTurn: screen === 'library' ? (i) => turned(discs[i].id) : undefined,
        onOpen: onOpen && ((i) => open.current?.(discs[i])),
      };
    },
  });

  const pass = useRef((_: string) => {});
  pass.current = (id) => {
    const to = discs.findIndex((d) => d.id === id);
    if (to < 0) return;
    if (state === 'flat') setFront(to);
    else scene.current?.goTo(to);
  };
  useEffect(() => {
    const mine = (id: string) => pass.current(id);
    opened[screen] = mine;
    return () => {
      if (opened[screen] === mine) delete opened[screen];
    };
  }, [screen]);

  return (
    <div className={`tn1-discs ${water ? 'has-water' : ''}`}>
      <div className="tn1-discs__top">
        {/* The next case peeking from the side says there are more; only screen readers need the count */}
        {discs.length > 1 && (
          <p className="sr-only">
            {index + 1} de {discs.length}
          </p>
        )}
        {state === 'flat' ? (
          <div className="pb-4">
            <div className="max-w-xs mx-auto">
              <DiscCover key={index} project={disc} />
            </div>
            {discs.length > 1 && (
              <div className="mt-4 flex justify-center gap-3">
                {([['Anterior', -1], ['Próximo', 1]] as const).map(([label, by]) => (
                  <button
                    key={label}
                    onClick={() => setFront(index + by)}
                    disabled={!discs[index + by]}
                    className="glass-button min-h-[44px] px-5 text-ink disabled:opacity-40"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label={
              (discs.length > 1 ? 'Discos. Setas para passar, ' : `${disc.title}. `) + (onOpen ? 'Enter para abrir.' : 'Enter para virar a caixinha.')
            }
            className={`tn1-stage ${state === 'ready' ? 'is-ready' : ''} ${arriving ? 'is-arriving' : ''}`}
          >
            <img src={disc.coverArt} alt="" className="tn1-stage__cover" />
          </div>
        )}
        {water && <div ref={setShore} className="water-line" />}
      </div>
      <div className={`tn1-discs__page transition-opacity duration-200 ${away ? 'opacity-0' : ''}`}>
        {children(disc, index, shore)}
      </div>
    </div>
  );
};
