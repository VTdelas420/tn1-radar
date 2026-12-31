import * as THREE from 'three';

/** Wide enough for the largest case on a sharp screen; the files are 2000 px and would weigh three times as much */
const WIDTH = 1280;
const KEPT = 16;
type Picture = ImageBitmap | HTMLImageElement;
const opened = new Map<string, Promise<Picture>>();

async function open(url: string): Promise<Picture> {
  try {
    // Opened away from the main thread: eight covers opened on it at once froze the page for a third of a second
    const file = await (await fetch(url)).blob();
    return await createImageBitmap(file, { resizeWidth: WIDTH, resizeQuality: 'high' });
  } catch {
    return new THREE.ImageLoader().loadAsync(url);
  }
}

/** A disc's picture, opened once for all the screens that show it. */
export async function discPicture(url: string): Promise<THREE.Texture> {
  let picture = opened.get(url);
  if (!picture) {
    picture = open(url);
    opened.set(url, picture);
    picture.catch(() => opened.delete(url));
    if (opened.size > KEPT) opened.delete(opened.keys().next().value!);
  }
  const texture = new THREE.Texture(await picture);
  // Browsers do not agree on turning these over as they load: the texture itself is read upside down
  texture.flipY = false;
  texture.repeat.set(1, -1);
  texture.offset.set(0, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
