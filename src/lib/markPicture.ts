import * as THREE from 'three';
import { caseMarks, type CaseMark, type Wear } from '../utils/caseMarks';

/** Pixels per millimetre: a hairline is a little over one pixel */
const SCALE = 7;
const [W, H] = [142, 125];

const INK: Record<CaseMark['side'], string> = { front: '255,0,0', back: '0,255,0', through: '0,0,255' };

/** The marks of a case as a picture: the front in red, the back in green, the cracks in blue. Null while it is new. */
export function markPicture(wear: Wear): THREE.Texture | null {
  const marks = caseMarks(wear);
  if (marks.length === 0) return null;
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.globalCompositeOperation = 'lighter';
  pen.lineCap = 'round';
  pen.setTransform(SCALE, 0, 0, SCALE, canvas.width / 2, canvas.height / 2);
  for (const { side, lines, width, depth } of marks) {
    for (const [x1, y1, midX, midY, x2, y2] of lines) {
      const tone = (a: number) => `rgba(${INK[side]},${a})`;
      if (side === 'through') pen.strokeStyle = tone(depth);
      else {
        // Deep in the middle and gone at both ends
        const fade = pen.createLinearGradient(x1, y1, x2, y2);
        fade.addColorStop(0, tone(0));
        fade.addColorStop(0.35, tone(depth));
        fade.addColorStop(1, tone(0));
        pen.strokeStyle = fade;
      }
      pen.lineWidth = width;
      pen.beginPath();
      pen.moveTo(x1, y1);
      pen.quadraticCurveTo(midX, midY, x2, y2);
      pen.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/** For a case with no marks */
export const noMarks = () => {
  const texture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  texture.needsUpdate = true;
  return texture;
};
