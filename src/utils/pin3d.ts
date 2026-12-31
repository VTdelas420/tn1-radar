import { lightTexture, phase, type PinShape } from './pin';

/**
 * A place on the 3D map. Artists are the case of their current CD, the same one as in
 * the shop (drawn by `src/lib/pinCases.ts`; a flat cover holds the place until then),
 * standing right over a CD hub (the toothed ring that holds a disc) that lies on
 * the map and marks the spot. Events are an inverted pyramid on a beam of light.
 * Every one has the same size and motion.
 * Music an artist left in a place is their face in a circle: it is theirs, not the disc's.
 * Selected = the `is-open` class. Styles and motion: `.loc` in index.css.
 */

const SPIN_S = 14;
const FLOAT_S = 3.4;

const FACE = '<svg viewBox="0 0 34 36"><path d="M1 1H33L17 35Z"/></svg>';

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

type Shape = PinShape | 'place';

/** `cover`: the front of the case, or the face; a crowd of artists folded into one pin has none. `initial` stands for a missing photo */
export function pin3dMarkup(seed: string, shape: Shape, label: string, cover?: string, initial = ''): string {
  const picture = cover ? `<img src="${escape(cover)}" alt="" draggable="false">` : '';
  if (shape === 'place')
    return `<span class="loc__beam"></span>
    <span class="loc__float" style="animation-delay:${phase(seed, FLOAT_S)}"><span class="loc__solid loc__solid--place">${picture || escape(initial)}</span></span>
    <span class="loc__name">${escape(label)}</span>`;
  const solid =
    shape === 'music'
      ? `<b>${picture}</b><canvas class="loc__case"></canvas>`
      : `<span style="animation-delay:${phase(`${seed}~spin`, SPIN_S)}">${FACE.repeat(3)}</span>`;
  const light =
    shape === 'music'
      ? ''
      : `<span class="loc__light" style="background-image:url(${lightTexture('idle', shape)})"></span>
      <span class="loc__light loc__light--open" style="background-image:url(${lightTexture('selected', shape)})"></span>`;
  return `<span class="loc__beam"></span>
    <span class="loc__float" style="animation-delay:${phase(seed, FLOAT_S)}">
      ${light}
      <span class="loc__solid loc__solid--${shape}">${solid}</span>
    </span>
    <span class="loc__name">${escape(label)}</span>`;
}

const TEETH = Array.from({ length: 12 }, (_, i) => `<path d="M50 38.5V45" transform="rotate(${i * 30} 50 50)"/>`).join('');

/** What lies on the map under it: the tray of a CD case, or a triangle for events */
export const groundMarkup = (shape: Shape) =>
  shape === 'music'
    ? `<span></span><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="12"/><g>${TEETH}</g></svg>`
    : '<span></span><span></span>';
