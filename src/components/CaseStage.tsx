import React, { useEffect, useRef, useState } from 'react';
import { shownName } from '../data/artists';
import { useCases } from '../lib/useCases';
import type { WaterState } from '../lib/water';
import { turned, wearOf } from '../lib/wear';
import type { MusicProject } from '../types/music';
import { stageSpot } from '../utils/caseSpots';
import { shortBrl } from '../utils/monetization';
import { DiscCover } from './DiscCover';

interface CaseStageProps {
  discs: MusicProject[];
  /** Which screen this is: each one remembers the disc the person was on */
  screen: 'discs' | 'artist';
  /** Comes to the front first, instead of the one remembered */
  startId?: string;
  /** Touching the case in front opens the disc somewhere else, instead of turning it */
  onOpen?: (disc: MusicProject) => void;
  /** Another disc came to the front, by the hand or by `bringToFront` */
  onFront?: (disc: MusicProject) => void;
  /** The list: the places going around with no end, each with one disc or with those that take turns in it (indexes in `discs`) */
  places?: number[][];
  /** The person's own cases are marked by use, and the others are still in their plastic. Without it, all are open and new */
  isMine?: (disc: MusicProject) => boolean;
  /** For the shop's sticker on the plastic; zero leaves the price out */
  priceOf?: (disc: MusicProject) => number;
  /** The person's new disc, still in its plastic: they pull its tape, or `isPulled` does it for them */
  wrappedId?: string;
  isPulled?: boolean;
  onUnwrapped?: () => void;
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
export const CaseStage: React.FC<CaseStageProps> = ({ discs, screen, startId, onOpen, onFront, places, isMine, priceOf, wrappedId, isPulled, onUnwrapped, water, children }) => {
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
  const came = useRef(onFront);
  came.current = onFront;
  const bare = useRef(onUnwrapped);
  bare.current = onUnwrapped;
  const comes = (i: number) => {
    setFront(i);
    came.current?.(discs[i]);
  };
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
    isSealed: isMine && ((d) => !isMine(d)),
    isWrapped: (d) => d.id === wrappedId,
    spot: () => (stage.current ? stageSpot(stage.current.clientWidth, stage.current.clientHeight) : undefined),
    sticker: priceOf && ((d) => (isMine?.(d) ? undefined : [d.title, shownName(d.artistName), priceOf(d) > 0 ? shortBrl(priceOf(d)) : ''])),
    wear: (d) => (isMine?.(d) ? wearOf(d.id) : undefined),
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
        places,
        water: water && (() => water.current),
        onFront: comes,
        onAway: setAway,
        onTurn: (i) => isMine?.(discs[i]) && turned(discs[i].id),
        onUnwrapped: () => bare.current?.(),
        onOpen: onOpen && ((i) => open.current?.(discs[i])),
      };
    },
  });

  useEffect(() => {
    if (isPulled) scene.current?.unwrap();
    // Without the 3D there is no plastic to take off
    if (state === 'flat' && wrappedId) bare.current?.();
  }, [isPulled, state, wrappedId]);

  const pass = useRef((_: string) => {});
  pass.current = (id) => {
    const to = discs.findIndex((d) => d.id === id);
    // The address follows the hand: the one in front already is where it goes
    if (to < 0 || id === shown.current) return;
    if (state === 'flat') comes(to);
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
              {onOpen ? (
                <button onClick={() => onOpen(disc)} aria-label={`Abrir ${disc.title}`} className="block w-full">
                  <img src={disc.coverArt} alt="" className="w-full aspect-square object-cover rounded-3xl bg-control" />
                </button>
              ) : (
                <DiscCover key={index} project={disc} />
              )}
            </div>
            {discs.length > 1 && (
              <div className="mt-4 flex justify-center gap-3">
                {([['Anterior', -1], ['Próximo', 1]] as const).map(([label, by]) => (
                  <button
                    key={label}
                    onClick={() => comes((index + by + discs.length) % discs.length)}
                    disabled={!places && !discs[index + by]}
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
              wrappedId
                ? `${disc.title}, no plástico. Enter para abrir.`
                : (discs.length > 1 ? 'Discos. Setas para passar, ' : `${disc.title}. `) + (onOpen ? 'Enter para abrir.' : 'Enter para virar a caixinha.')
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
