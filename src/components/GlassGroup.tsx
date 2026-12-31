import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createGlassBubble, growsIn, itemsOf, type GlassBubble } from '../lib/glassBubble';

/** Holding still for this long is a press; less than that may be the start of a scroll */
const PRESS_MS = 70;
const CHOSEN = '[aria-current="true"], [aria-expanded="true"], [aria-pressed="true"]';
/** After a tap the bubble stays long enough to be seen */
const LINGER_MS = 320;

/**
 * A panel of the dock's glass with things to touch in it. Each of them carries `data-glass`, and the bubble
 * slides to the one that is pressed, never after the mouse that only passes by (that is a still tint, in
 * index.css). The one that is chosen, open or pressed keeps it when nothing is touched.
 * `bare`: no panel around, for items that are glass themselves; the bubble goes over them. There, and in what
 * they open, it does not slide: it grows on the item, so it may follow the mouse and the keyboard too.
 */
export const GlassGroup: React.FC<{ className?: string; bare?: boolean; children: React.ReactNode }> = ({ className = '', bare, children }) => {
  const group = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const glass = useRef<GlassBubble | null>(null);
  const timer = useRef(0);
  /** Something is pressed, or under the mouse where the glass grows */
  const busy = useRef(false);
  /** The one the finger or the mouse is on */
  const touched = useRef<HTMLElement | null>(null);

  const grows = () => !!group.current && growsIn(group.current);
  const rest = () => {
    busy.current = false;
    touched.current = null;
    glass.current?.hold(false);
    // The screen may close with the finger still on it
    if (!group.current) return;
    glass.current?.to(itemsOf(group.current).find((item) => item.matches(CHOSEN)) ?? null);
  };
  const reach = (item: HTMLElement) => {
    busy.current = true;
    glass.current?.to(item);
  };
  /** By hand, and not by the keyboard. In the tiles of the team it moves once, to say that it is the one. */
  const touch = (item: HTMLElement) => {
    reach(item);
    if (touched.current !== item) glass.current?.hop(item);
    touched.current = item;
  };
  const itemOf = (e: React.SyntheticEvent) => {
    const item = (e.target as Element).closest<HTMLElement>('[data-glass]');
    return !item || item.matches(':disabled') || item.closest('.glass-group') !== group.current ? null : item;
  };
  const later = (run: () => void, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(run, ms);
  };

  useLayoutEffect(() => {
    const made = createGlassBubble(group.current!, bubble.current!);
    glass.current = made;
    const watch = new ResizeObserver(() => made.settle());
    watch.observe(group.current!);
    return () => {
      watch.disconnect();
      made.dispose();
    };
  }, []);
  // The song that plays changes by itself too
  useLayoutEffect(() => {
    if (!busy.current) rest();
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div
      ref={group}
      className={`${bare ? 'glass-group--bare' : 'glass-panel'} glass-group ${className}`}
      onPointerOver={(e) => {
        if (e.pointerType !== 'mouse' || !grows()) return;
        const item = itemOf(e);
        if (item) touch(item);
        // Reading what is open: the glass goes back to what opened it
        else if (bare && (e.target as Element).closest('.tile-inside')) rest();
      }}
      onPointerDown={(e) => {
        const item = itemOf(e);
        if (!item || e.button !== 0) return;
        later(() => {
          touch(item);
          glass.current?.hold(true);
        }, e.pointerType === 'mouse' ? 0 : PRESS_MS);
      }}
      onPointerUp={(e) => {
        const item = itemOf(e);
        window.clearTimeout(timer.current);
        glass.current?.hold(false);
        // The mouse is still on it
        if (e.pointerType === 'mouse' && grows()) return;
        if (item) touch(item);
        later(rest, LINGER_MS);
      }}
      // The page is scrolling: it was not a tap
      onPointerCancel={() => {
        window.clearTimeout(timer.current);
        rest();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        window.clearTimeout(timer.current);
        rest();
      }}
      onFocus={(e) => {
        const item = grows() && itemOf(e);
        if (item && (e.target as Element).matches(':focus-visible')) reach(item);
      }}
      onBlur={(e) => {
        if (grows() && !e.currentTarget.contains(e.relatedTarget) && !e.currentTarget.matches(':hover')) rest();
      }}
    >
      <span ref={bubble} aria-hidden="true" className="glass-bubble" />
      {children}
    </div>
  );
};
