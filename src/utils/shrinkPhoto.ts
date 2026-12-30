/** A smaller square copy of a picture (the middle of it, if it is not square), made on the phone before it is sent. The place written inside the file by the camera stays out. */
export async function shrinkPhoto(file: File, largestSide: number): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const from = Math.min(image.width, image.height);
  const side = Math.min(from, largestSide);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const pen = canvas.getContext('2d')!;
  // Transparent pictures become JPEG: white behind them, not black
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, side, side);
  pen.drawImage(image, (image.width - from) / 2, (image.height - from) / 2, from, from, 0, 0, side, side);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('photo'))), 'image/jpeg', 0.82)
  );
}
