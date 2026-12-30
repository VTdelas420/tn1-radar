import { useSyncExternalStore } from 'react';

/**
 * The site as an app on the phone's home screen (public/manifest.webmanifest). Android and the
 * computer hand us a question to show when the person wants; the iPhone has none, only a path in its menu.
 */
interface InstallQuestion extends Event {
  prompt: () => Promise<unknown>;
}

let question: InstallQuestion | null = null;
const listeners = new Set<() => void>();
const keep = (next: InstallQuestion | null) => {
  question = next;
  listeners.forEach((tell) => tell());
};
// Before the first screen: the browser asks only once, and early
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  keep(e as InstallQuestion);
});
window.addEventListener('appinstalled', () => keep(null));

const installed =
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** An iPad says it is a Mac, but a Mac has no touch screen */
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** How this device installs the app: with a question, by hand (iPhone), or null when it cannot or already did. */
export function useInstall(): 'ask' | 'by-hand' | null {
  const canAsk = useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => question !== null
  );
  if (installed) return null;
  return canAsk ? 'ask' : isApple ? 'by-hand' : null;
}

export async function askInstall(): Promise<void> {
  const asking = question;
  // The browser lets each question be used only once
  keep(null);
  await asking?.prompt();
}
