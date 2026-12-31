import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MusicProject } from '../types/music';
import type { Spot } from '../utils/caseSpots';
import type { Wear } from '../utils/caseMarks';
import { leaveCases, takeCase } from './caseFlight';
import type { CaseScene, CaseSceneOptions } from './caseScene';

interface Cases {
  discs: MusicProject[];
  /** The element the cases are drawn over */
  pad: React.RefObject<HTMLElement | null>;
  /** The discs seen whole when this opens: the one in front, or all of a row */
  seen: () => string[];
  /** Where a disc's case stands in the pad; the pad is on the screen */
  spot: (index: number) => Spot | undefined;
  /** How used the person's own case is */
  wear?: (disc: MusicProject) => Wear | undefined;
  /** This disc is still in its plastic */
  isSealed?: (disc: MusicProject) => boolean;
  /** This one has just become the person's, and they take its plastic off; the scene goes on without it */
  isWrapped?: (disc: MusicProject) => boolean;
  /** What the shop's sticker says on that plastic: title, artist and price */
  sticker?: (disc: MusicProject) => string[] | undefined;
  /** Read when the scene is made */
  options: () => Omit<CaseSceneOptions, 'intro' | 'onReady' | 'start'> & { start: number };
}

/** Puts the discs' 3D cases over an element, receiving the one that comes from the page before (caseFlight.ts). */
export function useCases({ discs, pad, seen, spot, wear, isSealed, isWrapped, sticker, options }: Cases) {
  const scene = useRef<CaseScene | null>(null);
  /** The plain cover holds the place until the 3D is ready, and stays when the device has none */
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading');
  /** A case is on its way from the page before: no plain cover is needed */
  const [arriving, setArriving] = useState(false);
  const [owner] = useState(() => ({}));

  useLayoutEffect(() => {
    let current = true;
    const { start, ...rest } = options();
    const flight = takeCase(seen(), owner);
    const lands = flight ? discs.findIndex((d) => d.id === flight.id) : -1;
    const host = document.createElement('div');
    host.className = 'tn1-stage__scene';
    setState('loading');
    setArriving(flight !== null);
    (async () => {
      await flight?.land(() => {
        const box = pad.current?.getBoundingClientRect();
        const at = box && spot(lands);
        return at && { x: box.left + at.x, y: box.top + at.y, w: at.w };
      });
      const { createCaseScene } = await import('./caseScene');
      if (!current || !pad.current) return;
      pad.current.append(host);
      scene.current = createCaseScene(
        host,
        discs.map((d) => ({ cover: d.coverArt, back: d.artwork?.backCover, tint: d.accentColor, wear: wear?.(d), sealed: isSealed?.(d), wrapped: isWrapped?.(d), sticker: sticker?.(d) })),
        {
          ...rest,
          start: flight ? lands : start,
          intro: !flight,
          onReady: () => {
            if (!current) return;
            setState('ready');
            flight?.end();
          },
        }
      );
    })().catch(() => {
      if (!current) return;
      host.remove();
      flight?.end();
      setState('flat');
    });
    return () => {
      current = false;
      // Not seen yet: the case still on its way goes on to the next page in its place
      if (scene.current?.ready()) leaveCases(host, scene.current, seen().map((id) => ({ id, index: discs.findIndex((d) => d.id === id) })).filter((d) => d.index >= 0), owner);
      else {
        flight?.offer(owner);
        scene.current?.dispose();
        host.remove();
      }
      scene.current = null;
    };
    // A disc that becomes the person's leaves its plastic
  }, [discs.map((d) => `${d.id}${isSealed?.(d) ? '*' : ''}`).join()]);

  // The price may arrive, or change, with the cases already there
  const stickers = sticker ? discs.map(sticker) : [];
  useEffect(() => stickers.forEach((lines, i) => lines && scene.current?.relabel(i, lines)), [stickers.join('|'), state]);

  return { scene, state, arriving };
}
