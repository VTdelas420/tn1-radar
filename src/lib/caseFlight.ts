import type { Spot } from '../utils/caseSpots';
import type { CaseScene } from './caseScene';

/**
 * From one page to the next, the CD is the same object: the case the person was seeing stays on the
 * screen and slides to its place in the new page. When the screen it was on closes, its 3D scene is
 * handed over here; the next screen with the same disc takes it, and lets it go when its own is ready.
 */
interface Leaving {
  host: HTMLElement;
  scene: CaseScene;
  /** The discs that can go on: the one in front, or any of a row */
  ids: string[];
  /** The place in its scene of the only one left, when it was already on its way */
  only?: number;
  /** The screen it left; it may be the same one, only with more discs */
  owner: object;
}

export interface CaseFlight {
  id: string;
  /** Slides the case to its place in the new page; done when it is there */
  land: (place: () => Spot | undefined) => Promise<void>;
  /** The new page's own case can be seen: this one fades away on top of it */
  end: () => void;
  /** The new page closed before that: the next one may take it */
  offer: (owner: object) => void;
}

const SLIDE_MS = 520;
const FADE_MS = 260;
let leaving: Leaving | null = null;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** A page in the background draws no frames: it does not wait for them */
const nextFrame = () => Promise.race([new Promise<void>((done) => requestAnimationFrame(() => done())), wait(100)]);

const discard = ({ host, scene }: Leaving) => {
  scene.dispose();
  host.remove();
};

function offer(next: Leaving) {
  if (leaving) discard(leaving);
  leaving = next;
  // The next screen opens in this same moment; if none took it, the disc is not there
  setTimeout(() => {
    if (leaving !== next) return;
    leaving = null;
    discard(next);
  });
}

/** The new page is already coming in and pushing things: the place that counts is the last one seen. */
export function leaveCases(host: HTMLElement, scene: CaseScene, ids: string[], owner: object) {
  const box = scene.box();
  Object.assign(host.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  host.classList.add('tn1-flight');
  host.style.visibility = 'hidden';
  document.body.append(host);
  offer({ host, scene, ids, owner });
}

/** `ids`: the discs this screen would show at once. */
export function takeCase(ids: string[], owner: object): CaseFlight | null {
  const taken = leaving;
  const id = taken?.ids.find((i) => ids.includes(i));
  if (!taken || id === undefined) return null;
  leaving = null;
  const { host, scene } = taken;
  const index = taken.only ?? taken.ids.indexOf(id);
  const samePage = taken.owner === owner;
  scene.leave(index);
  host.style.visibility = '';

  // It is fixed on the screen, but scrolls with the page it is now on
  let scrolled = window.scrollY;
  const follow = () => (host.style.marginTop = `${scrolled - window.scrollY}px`);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    id,
    land: async (place) => {
      // Every screen opens from the top: the page has to be there before it is measured
      await nextFrame();
      await nextFrame();
      const to = place();
      if (!to) return;
      scrolled = window.scrollY;
      host.style.marginTop = '';
      window.addEventListener('scroll', follow, { passive: true });
      const spot = scene.spot(index);
      const start = { x: host.offsetLeft + spot.x, y: host.offsetTop + spot.y };
      const box = host.getBoundingClientRect();
      const grown = box.width / host.offsetWidth;
      const from: Spot = { x: box.left + spot.x * grown, y: box.top + spot.y * grown, w: spot.w * grown };
      const pose = (s: Spot) => `translate(${s.x - start.x}px, ${s.y - start.y}px) scale(${s.w / spot.w})`;
      host.style.transformOrigin = `${spot.x}px ${spot.y}px`;
      host.style.transform = pose(to);
      scene.sharpen(to.w / spot.w);
      if (still) return;
      if (!samePage) {
        document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SLIDE_MS * 0.8, easing: 'ease-out' });
      }
      if (Math.hypot(to.x - from.x, to.y - from.y) < 2 && Math.abs(to.w - from.w) < 2) return;
      const slide = host.animate([{ transform: pose(from) }, { transform: pose(to) }], {
        duration: SLIDE_MS,
        easing: 'cubic-bezier(0.3, 0, 0.15, 1)',
      });
      await Promise.race([slide.finished.catch(() => {}), wait(SLIDE_MS + 200)]);
    },
    end: () => {
      window.setTimeout(() => {
        scene.dim();
        host.style.opacity = '0';
        window.setTimeout(() => {
          window.removeEventListener('scroll', follow);
          discard(taken);
        }, FADE_MS);
      }, FADE_MS);
    },
    offer: (by) => {
      window.removeEventListener('scroll', follow);
      offer({ host, scene, ids: [id], only: index, owner: by });
    },
  };
}
