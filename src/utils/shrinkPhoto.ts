import { wholePhoto, type PhotoCrop } from './photoCrop';

/** A smaller square copy of a picture (the part chosen, or the middle of it), made on the phone before it is sent. The place written inside the file by the camera stays out. */
export async function shrinkPhoto(file: Blob, largestSide: number, crop?: PhotoCrop): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const { x, y, side: from } = crop ?? wholePhoto(image);
  const side = Math.round(Math.min(from, largestSide));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const pen = canvas.getContext('2d')!;
  // Transparent pictures become JPEG: white behind them, not black
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, side, side);
  pen.drawImage(image, x - from / 2, y - from / 2, from, from, 0, 0, side, side);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('photo'))), 'image/jpeg', 0.82)
  );
}
