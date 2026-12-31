import type { CaseDate } from '../types/events';
import { phase } from './pin';

/**
 * A place on the 3D map. Artists are the case of their current CD, the same one as in
 * the shop (drawn by `src/lib/pinCases.ts`; a flat cover holds the place until then),
 * standing right over a CD hub (the toothed ring that holds a disc) that lies on
 * the map and marks the spot. Events are a clear case with the date over the disc inside, above a ring of light.
 * Music an artist left in a place is their face in a circle: it is theirs, not the disc's.
 * Selected = the `is-open` class. Styles and motion: `.loc` in index.css.
 */

const SWAY_S = 7;
const FLOAT_S = 3.4;

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

type Shape = 'music' | 'event' | 'place';

/** The case, as big as its font size says; without a date, for an event still being made */
export const dateCaseMarkup = (date?: CaseDate): string =>
  `<span class="date-case${date?.isToday ? ' is-today' : ''}"><span>${date ? `<i>${escape(date.top)}</i><b>${escape(date.day)}</b><small>${escape(date.hour)}</small>` : ''}</span></span>`;

/** `cover`: the front of the case, or the face; a crowd of artists folded into one pin has none. `initial` stands for a missing photo */
export function pin3dMarkup(seed: string, shape: Shape, label: string, cover?: string, initial = '', date?: CaseDate): string {
  const picture = cover ? `<img src="${escape(cover)}" alt="" draggable="false">` : '';
  if (shape === 'place')
    return `<span class="loc__beam"></span>
    <span class="loc__float" style="animation-delay:${phase(seed, FLOAT_S)}"><span class="loc__solid loc__solid--place">${picture || escape(initial)}</span></span>
    <span class="loc__name">${escape(label)}</span>`;
  const solid =
    shape === 'music'
      ? `<b>${picture}</b><canvas class="loc__case"></canvas>`
      : `<span style="animation-delay:${phase('case', SWAY_S)}">${dateCaseMarkup(date)}</span>`;
  // The cases sway together, so that a bundle of them stays neat; it has a light of its own
  return `<span class="loc__beam"></span>${shape === 'event' ? '<span class="loc__beam loc__beam--pile"></span>' : ''}
    <span class="loc__float" style="animation-delay:${phase(seed, FLOAT_S)}">
      <span class="loc__solid loc__solid--${shape}">${solid}</span>
    </span>
    <span class="loc__name">${escape(label)}</span>`;
}

const TEETH = Array.from({ length: 12 }, (_, i) => `<path d="M50 38.5V45" transform="rotate(${i * 30} 50 50)"/>`).join('');

/** What lies on the map under it: the tray of a CD case, or a ring of light */
export const groundMarkup = (shape: Shape) =>
  shape === 'music'
    ? `<span></span><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="12"/><g>${TEETH}</g></svg>`
    : '<span></span><span></span>';
