/** Which square of a picture is used: its middle and its side, in the picture's own pixels. */
export interface PhotoCrop {
  x: number;
  y: number;
  side: number;
}
interface Size {
  width: number;
  height: number;
}

export const MAX_ZOOM = 4;
const widest = (photo: Size) => Math.min(photo.width, photo.height);
const within = (n: number, least: number, most: number) => Math.min(Math.max(n, least), most);

/** The square never leaves the picture, so there is no empty edge. */
const fit = (photo: Size, { x, y, side }: PhotoCrop): PhotoCrop => {
  const s = within(side, widest(photo) / MAX_ZOOM, widest(photo));
  return { x: within(x, s / 2, photo.width - s / 2), y: within(y, s / 2, photo.height - s / 2), side: s };
};

/** The largest square, in the middle */
export const wholePhoto = (photo: Size): PhotoCrop => ({ x: photo.width / 2, y: photo.height / 2, side: widest(photo) });
/** 1 is the whole photo */
export const zoomOf = (photo: Size, crop: PhotoCrop): number => widest(photo) / crop.side;

/** The picture follows the finger. Distances are in parts of the frame: 1 is its whole width. */
export const dragPhoto = (photo: Size, crop: PhotoCrop, dx: number, dy: number): PhotoCrop =>
  fit(photo, { ...crop, x: crop.x - dx * crop.side, y: crop.y - dy * crop.side });

/** Changes the size around a point of the frame (0,0 is its middle): what is under the fingers stays there. */
export const zoomPhoto = (photo: Size, crop: PhotoCrop, zoom: number, atX = 0, atY = 0): PhotoCrop => {
  const side = widest(photo) / within(zoom, 1, MAX_ZOOM);
  return fit(photo, { x: crop.x + atX * (crop.side - side), y: crop.y + atY * (crop.side - side), side });
};
