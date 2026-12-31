/** The colours of a cover, from its left side to its right one, as lights for the waves of the player. */
export const COVER_LIGHTS = 5;
/** Side of the small copy of the cover the colours are read from */
const SIDE = 40;
/** How much stronger the tone is than on the paper: on thin lines over the black a true one looks washed out */
const STRONG = 1.7;
/** But never a raw neon: the weakest of the three colours keeps at least this much */
const SOFTEST = 0.35;

/**
 * `count` colours (three numbers each, 0 to 1), one for each strip of a square picture of `side` pixels.
 * What has colour in a strip counts far more than its greys, and it comes out bright, whatever the cover: only the tone is kept.
 */
export function lightsOf(pixels: ArrayLike<number>, side: number, count: number): Float32Array {
  const lights = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) {
    const sum = [0, 0, 0];
    let weights = 0;
    for (let y = 0; y < side; y++)
      for (let x = Math.floor((n * side) / count); x < Math.floor(((n + 1) * side) / count); x++) {
        const at = (y * side + x) * 4;
        const rgb = [pixels[at] / 255, pixels[at + 1] / 255, pixels[at + 2] / 255];
        const most = Math.max(...rgb);
        const weight = (most - Math.min(...rgb)) ** 2 + 0.002 * most + 1e-6;
        rgb.forEach((v, c) => (sum[c] += v * weight));
        weights += weight;
      }
    const most = Math.max(...sum) / weights;
    const strong = Math.min(STRONG, (1 - SOFTEST) / Math.max(1e-6, 1 - Math.min(...sum) / weights / most));
    // A black strip has no tone: it gives a plain light
    sum.forEach((v, c) => (lights[n * 3 + c] = most < 0.02 ? 0.8 : 1 - strong * (1 - v / weights / most)));
  }
  return lights;
}

const covers = new Map<string, Promise<Float32Array>>();

/** Reads the colours of a cover once, away from the drawing of the screen; a plain light when the picture cannot be read. */
export function loadCoverLights(url: string): Promise<Float32Array> {
  let lights = covers.get(url);
  if (!lights) {
    lights = (async () => {
      const file = await fetch(url);
      if (!file.ok) throw new Error('no-cover');
      const picture = await createImageBitmap(await file.blob(), { resizeWidth: SIDE, resizeHeight: SIDE, resizeQuality: 'medium' });
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = SIDE;
      const pen = canvas.getContext('2d', { willReadFrequently: true })!;
      pen.drawImage(picture, 0, 0, SIDE, SIDE);
      picture.close();
      return lightsOf(pen.getImageData(0, 0, SIDE, SIDE).data, SIDE, COVER_LIGHTS);
    })().catch(() => {
      covers.delete(url);
      return new Float32Array(COVER_LIGHTS * 3).fill(0.8);
    });
    covers.set(url, lights);
  }
  return lights;
}
