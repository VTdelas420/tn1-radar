import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** The dialogs on the screen, the one in front last */
const open: object[] = [];
const REACHABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), audio[controls], [tabindex="0"]';

/** While dialogs are open the page behind them stays where it is */
function holdPage() {
  const { documentElement: page, body } = document;
  // Without the scrollbar the page would jump sideways
  const bar = window.innerWidth - page.clientWidth;
  page.style.overflow = 'hidden';
  if (bar > 0) body.style.paddingRight = `${bar}px`;
}
function freePage() {
  document.documentElement.style.overflow = '';
  document.body.style.paddingRight = '';
}

/** A closed window sinks instead of vanishing. React already let go of it: what is left is only the picture of it. */
function sink(veil: HTMLElement) {
  if (veil.isConnected) return;
  const at = veil.scrollTop;
  veil.inert = true;
  veil.style.cssText += 'animation: none; pointer-events: none;';
  for (const el of veil.children) (el as HTMLElement).style.transition = 'none';
  document.body.append(veil);
  veil.scrollTop = at;
  veil.animate({ opacity: [1, 0] }, { duration: 350, easing: 'ease' }).finished.finally(() => veil.remove());
}

/**
 * What every dialog does: Esc closes the one in front, Tab goes around inside it, the page behind
 * does not scroll, and closing gives the focus back. The ref goes on the dialog, with `tabIndex={-1}`.
 * `on` is false for what is part of the page this time, and not a dialog.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void, on = true) {
  const box = useRef<T>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Read before a field with `autoFocus` takes it
  const [before] = useState(() => document.activeElement);

  useLayoutEffect(() => {
    const veil = box.current?.closest<HTMLElement>('.lights-out');
    return () => {
      if (veil) queueMicrotask(() => sink(veil));
    };
  }, []);

  useEffect(() => {
    if (!on) return;
    const me = {};
    if (open.length === 0) holdPage();
    open.push(me);
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (open.at(-1) !== me || !box.current) return;
      if (e.key === 'Escape') {
        // Nothing behind hears it: not the dialog under this one, not the map
        e.stopImmediatePropagation();
        close.current();
      } else if (e.key === 'Tab') {
        const stops = [...box.current.querySelectorAll<HTMLElement>(REACHABLE)].filter((el) => el.getClientRects().length > 0);
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const leaving = e.shiftKey ? at <= 0 : at === -1 || at === stops.length - 1;
        if (!leaving || stops.length === 0) return;
        e.preventDefault();
        stops.at(e.shiftKey ? -1 : 0)!.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      open.splice(open.indexOf(me), 1);
      if (open.length === 0) freePage();
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, [before, on]);
  return box;
}
