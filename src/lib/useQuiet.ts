import { useEffect } from 'react';

/** With no hand on the screen for this long, only the disc stays */
const WAIT_MS = 7000;
/** In px. A mouse on the table trembles by itself; a hand takes it further than this */
const TREMBLE = 8;
/** In px. Scrolled further than this, the page is being read. Less is the page settling as things leave it */
const TOP = 40;
/** The touch that brought the page back */
let waking: Event | null = null;
export const isWaking = (e: Event) => e === waking;
const SIGNS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'focusin'] as const;

/**
 * While the person only listens, everything marked `.quiet` fades away (index.css) and the disc stays alone with its name.
 * Any touch brings it back at once, and that touch presses nothing. Not with a window open, nor with the page scrolled down.
 */
export function useQuiet(listening: boolean) {
  useEffect(() => {
    if (!listening) return;
    const root = document.documentElement;
    let touched = performance.now();
    let timer = 0;
    /** Where the mouse was when it last counted as a hand */
    let mouse: { x: number; y: number } | null = null;
    // The mouse gives a sign at every step: only the hour is written down, and the clock looks at it when it rings
    const wake = (e: Event) => {
      if (e instanceof PointerEvent && e.type === 'pointermove') {
        // The page moving under a mouse that stands still gives this sign too, and the first one only tells where it is
        const still = !mouse || Math.hypot(e.screenX - mouse.x, e.screenY - mouse.y) < TREMBLE;
        if (mouse && still) return;
        mouse = { x: e.screenX, y: e.screenY };
        if (still) return;
      }
      if (e.type === 'scroll' && window.scrollY < TOP) return;
      touched = performance.now();
      if (!('quiet' in root.dataset)) return;
      waking = e;
      delete root.dataset.quiet;
      wait(WAIT_MS);
    };
    const wait = (ms: number) => {
      timer = window.setTimeout(() => {
        const left = touched + WAIT_MS - performance.now();
        if (left > 0) wait(left);
        else if (window.scrollY < TOP && !document.querySelector('[role="dialog"]')) root.dataset.quiet = '';
        else wait(WAIT_MS);
      }, ms);
    };
    wait(WAIT_MS);
    SIGNS.forEach((sign) => window.addEventListener(sign, wake, { capture: true, passive: true }));
    return () => {
      SIGNS.forEach((sign) => window.removeEventListener(sign, wake, { capture: true }));
      window.clearTimeout(timer);
      delete root.dataset.quiet;
    };
  }, [listening]);
}
