import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { createGlassBubble, type GlassBubble } from '../lib/glassBubble';

/** Holding still for this long is a press; less than that may be the start of a scroll */
const PRESS_MS = 70;
/** After a tap the bubble stays long enough to be seen */
const LINGER_MS = 320;

/**
 * A panel of the dock's glass with things to touch in it. Each of them carries `data-glass`, and the bubble
 * slides to the one that is pressed, never after the mouse that only passes by (that is a still tint, in
 * index.css). The one with `aria-current` keeps it when nothing is pressed.
 */
export const GlassGroup: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const group = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const glass = useRef<GlassBubble | null>(null);
  const timer = useRef(0);
  /** Something is pressed */
  const busy = useRef(false);

  const rest = () => {
    busy.current = false;
    glass.current?.hold(false);
    // The screen may close with the finger still on it
    if (!group.current) return;
    glass.current?.to(group.current.querySelector<HTMLElement>('[data-glass][aria-current="true"]'));
  };
  const reach = (item: HTMLElement) => {
    busy.current = true;
    glass.current?.to(item);
  };
  const itemOf = (e: React.SyntheticEvent) => {
    const item = (e.target as Element).closest<HTMLElement>('[data-glass]');
    return item?.matches(':disabled') ? null : item;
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
      className={`glass-panel glass-group ${className}`}
      onPointerDown={(e) => {
        const item = itemOf(e);
        if (!item || e.button !== 0) return;
        later(() => {
          reach(item);
          glass.current?.hold(true);
        }, e.pointerType === 'mouse' ? 0 : PRESS_MS);
      }}
      onPointerUp={(e) => {
        const item = itemOf(e);
        window.clearTimeout(timer.current);
        glass.current?.hold(false);
        if (item) reach(item);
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
    >
      <span ref={bubble} aria-hidden="true" className="glass-bubble" />
      {children}
    </div>
  );
};
