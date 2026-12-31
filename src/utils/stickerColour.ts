/** Side of the small copy of the cover the colour is read from */
export const STICKER_SIDE = 24;
/** The tones are gathered in this many groups around the wheel, so that opposite ones do not mix into grey */
const TONES = 24;
/** White letters have to stand out this much from it (WCAG asks for 4.5) */
const CONTRAST = 5.5;
/** Of a cover with colour, even a faded one, the sticker is this vivid: from, to */
const VIVID = [0.42, 0.78];

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
function rgbOf(hue: number, vivid: number, light: number): number[] {
  const a = vivid * Math.min(light, 1 - light);
  return [0, 8, 4].map((n) => {
    const k = (n + hue * 12) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}
/** How much white stands out from a colour */
export const whiteOver = (rgb: number[]): number => 1.05 / (0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]) + 0.05);

/**
 * The colour of the shop's sticker, three numbers from 0 to 1, out of a cover's pixels: the tone that speaks loudest in it,
 * dark enough for white letters. A cover without colour gets a sticker in grey.
 */
export function stickerColour(pixels: ArrayLike<number>): number[] {
  const groups = Array.from({ length: TONES }, () => ({ weight: 0, x: 0, y: 0, vivid: 0 }));
  for (let at = 0; at < pixels.length; at += 4) {
    const [r, g, b] = [pixels[at] / 255, pixels[at + 1] / 255, pixels[at + 2] / 255];
    const most = Math.max(r, g, b);
    const span = most - Math.min(r, g, b);
    if (span < 0.03) continue;
    const hue = (((most === r ? (g - b) / span : most === g ? 2 + (b - r) / span : 4 + (r - g) / span) + 6) % 6) / 6;
    const group = groups[Math.floor(hue * TONES) % TONES];
    // What has colour counts more than its greys
    const weight = span ** 1.5;
    group.weight += weight;
    group.x += Math.cos(hue * 2 * Math.PI) * weight;
    group.y += Math.sin(hue * 2 * Math.PI) * weight;
    group.vivid += (span / most) * weight;
  }
  // A tone on the edge of a group counts with the next one
  const near = (i: number) => [groups[(i + TONES - 1) % TONES], groups[i], groups[(i + 1) % TONES]];
  const total = (i: number) => near(i).reduce((sum, g) => sum + g.weight, 0);
  const best = groups.reduce((top, _, i) => (total(i) > total(top) ? i : top), 0);
  const sum = near(best).reduce((all, g) => ({ weight: all.weight + g.weight, x: all.x + g.x, y: all.y + g.y, vivid: all.vivid + g.vivid }));
  // Less than this in the whole cover is only the noise of a black and white photo
  const hasColour = sum.weight / (pixels.length / 4) > 0.002;
  const hue = (Math.atan2(sum.y, sum.x) / (2 * Math.PI) + 1) % 1;
  const vivid = hasColour ? Math.min(VIVID[1], Math.max(VIVID[0], sum.vivid / sum.weight)) : 0;
  let light = 0.5;
  while (whiteOver(rgbOf(hue, vivid, light)) < CONTRAST) light -= 0.01;
  return rgbOf(hue, vivid, light);
}
