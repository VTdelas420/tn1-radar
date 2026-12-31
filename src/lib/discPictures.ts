import * as THREE from 'three';

/** Wide enough for the largest case on a sharp screen; the files are 2000 px and would weigh three times as much */
const WIDTH = 1280;
const KEPT = 16;
/** How many times a picture lost on its way to the graphics card is sent again */
const TRIES = 3;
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

/**
 * Sends the picture to the graphics card and sees that it is there. A busy card sometimes loses it: the file is
 * good, no error comes, and the cover stays black until the screen closes (seen on an Intel one). Sent again, it arrives.
 */
export function sendPicture(renderer: THREE.WebGLRenderer, picture: THREE.Texture) {
  const small = new THREE.WebGLRenderTarget(4, 4);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: picture, toneMapped: false }));
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const seen = new Uint8Array(4 * 4 * 4);
  const before = renderer.getRenderTarget();
  for (let sent = 1; ; sent++) {
    renderer.setRenderTarget(small);
    renderer.render(sheet, eye);
    renderer.readRenderTargetPixels(small, 0, 0, 4, 4, seen);
    if (sent === TRIES || seen.some((v, i) => i % 4 < 3 && v > 0)) break;
    picture.needsUpdate = true;
  }
  renderer.setRenderTarget(before);
  small.dispose();
  sheet.geometry.dispose();
  sheet.material.dispose();
}
