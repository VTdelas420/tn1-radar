/** Longest side and size of a flyer kept inside its event: a Firestore document holds up to 1 MB. */
const MAX_SIDE = 1080;
const MAX_CHARS = 300_000;

/** The flyer as a light JPEG that goes inside the event itself: storing files apart needs a paid plan. */
export async function flyerImage(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const ink = canvas.getContext('2d')!;
  let side = Math.min(MAX_SIDE, Math.max(picture.width, picture.height));
  for (;;) {
    const scale = side / Math.max(picture.width, picture.height);
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    // A transparent flyer would turn black
    ink.fillStyle = '#fff';
    ink.fillRect(0, 0, canvas.width, canvas.height);
    ink.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', 0.8);
    if (data.length <= MAX_CHARS) return data;
    side = Math.round(side * 0.8);
  }
}
