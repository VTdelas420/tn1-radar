import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { numbers } from '../utils/caseMarks';
import { CASE } from '../utils/caseSpots';
import { STICKER_SIDE, stickerColour } from '../utils/stickerColour';

/** One side of the case, in the pixels of its picture */
const W = 512;
const H = Math.round((W * CASE.h) / CASE.w);
/** Nobody wraps two CDs the same way: each has its own creases, kept while the app is open so that it is the same CD on every page */
const wrapped = new Map<string, number>();

const seedOf = (cd: string) => {
  const seed = wrapped.get(cd) ?? Math.floor(Math.random() * 2 ** 31);
  wrapped.set(cd, seed);
  return seed;
};

/** Creases that leave the corners, a few loose ones, the folded ends and two broad bands of light, on black: only the light is added to the case */
function drawSide(pen: CanvasRenderingContext2D, next: () => number) {
  const between = (from: number, to: number) => from + next() * (to - from);
  const light = (alpha: number) => `rgba(215,227,255,${alpha.toFixed(3)})`;

  const slant = between(0.55, 1);
  const broad = pen.createLinearGradient(0, 0, W, H * slant);
  const first = between(0.16, 0.4);
  const second = between(0.6, 0.84);
  const bands: [at: number, alpha: number][] = [
    [0, 0.02],
    [first - 0.09, 0.05],
    [first, between(0.2, 0.32)],
    [first + between(0.07, 0.12), 0.09],
    [(first + second) / 2, 0.01],
    [second, between(0.08, 0.16)],
    [second + 0.05, 0.03],
    [1, 0.05],
  ];
  bands.forEach(([at, alpha]) => broad.addColorStop(at, light(alpha)));
  pen.fillStyle = broad;
  pen.fillRect(0, 0, W, H);

  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    // One corner is pulled tight, another hardly creased
    const pulled = between(0.45, 1.15);
    const creases = Math.round(between(4, 11));
    for (let i = 0; i < creases; i++) {
      const way = Math.atan2(H / 2 - y, W / 2 - x) + between(-0.8, 0.8);
      const long = (45 + next() * next() * 270) * pulled;
      const thick = between(0.8, 4.4);
      const bend = way + between(-0.16, 0.16);
      const [endX, endY] = [x + Math.cos(way) * long, y + Math.sin(way) * long];
      const [midX, midY] = [x + Math.cos(bend) * long * 0.55, y + Math.sin(bend) * long * 0.55];
      const fade = pen.createLinearGradient(x, y, endX, endY);
      fade.addColorStop(0, light(between(0.3, 0.75)));
      fade.addColorStop(1, light(0));
      pen.fillStyle = fade;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(midX, midY, endX, endY);
      pen.quadraticCurveTo(midX - Math.sin(way) * thick, midY + Math.cos(way) * thick, x, y);
      pen.fill();
    }
  }

  const loose = Math.round(between(1, 5));
  for (let i = 0; i < loose; i++) {
    const [x, y, long, way] = [between(0.05, 0.75) * W, between(0.08, 0.92) * H, between(30, 150), between(-0.5, 0.5)];
    pen.strokeStyle = light(between(0.07, 0.22));
    pen.lineWidth = between(0.7, 1.7);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + long / 2, y + between(-14, 14), x + Math.cos(way) * long, y + Math.sin(way) * long);
    pen.stroke();
  }

  pen.fillStyle = light(0.11);
  for (const [x, inward] of [[0, 1], [W, -1]]) {
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.lineTo(x + inward * between(17, 29), between(14, 40));
    pen.lineTo(x + inward * between(15, 27), H - between(14, 40));
    pen.lineTo(x, H);
    pen.fill();
  }
  pen.strokeStyle = light(0.5);
  pen.lineWidth = 1.2;
  pen.strokeRect(0.8, 0.8, W - 1.6, H - 1.6);
}

/**
 * Drawn by the processor, not by the graphics card: while the first screen opens the card is busy,
 * and a picture made there sometimes reached the scene blank, leaving a CD without its sticker.
 */
const penOf = (picture: HTMLCanvasElement) => picture.getContext('2d', { willReadFrequently: true })!;

/** The front and the back, side by side */
function drawFilm(seed: number) {
  const film = document.createElement('canvas');
  film.width = W * 2;
  film.height = H;
  const pen = penOf(film);
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, film.width, H);
  for (const side of [0, 1]) {
    pen.save();
    pen.translate(side * W, 0);
    pen.beginPath();
    pen.rect(0, 0, W, H);
    pen.clip();
    drawSide(pen, numbers(seed + side * 7919));
    pen.restore();
  }
  return film;
}

/** The plastic of this CD, always the same one: its front and its back, side by side */
export function filmOf(cd: string) {
  const map = new THREE.CanvasTexture(drawFilm(seedOf(cd)));
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** The shop's sticker, in the pixels of its picture: how high the letters are, and what is left around them for the shadow */
const LETTERS = 44;
const ROOM = 14;
/** Those letters on the case, and where the sticker ends: near the lower right corner, off the names most covers carry at the left */
const SCALE = (CASE.w * 0.054) / LETTERS;
const EDGE = 0.075;

/** Until the cover is read, or when it cannot be */
const PLAIN = 'rgb(28 34 58)';
const colours = new Map<string, string>();
/** Reads the sticker's colour from the cover, once */
export function readSticker(cover: string, picture: CanvasImageSource) {
  if (colours.has(cover)) return;
  const small = document.createElement('canvas');
  small.width = small.height = STICKER_SIDE;
  const pen = penOf(small);
  try {
    pen.drawImage(picture, 0, 0, STICKER_SIDE, STICKER_SIDE);
    const rgb = stickerColour(pen.getImageData(0, 0, STICKER_SIDE, STICKER_SIDE).data);
    colours.set(cover, `rgb(${rgb.map((v) => Math.round(v * 255)).join(' ')})`);
  } catch {
    /* a picture that cannot be read: the plain one stays */
  }
}

/** In the colour of the cover, with the title and the price in bold */
function drawSticker(lines: string[], colour: string) {
  const label = document.createElement('canvas');
  const pen = penOf(label);
  const [title, artist, price] = lines;
  const rows = [[title, 700], [artist, 400], [price, 700]].filter(([text]) => text) as [string, number][];
  const font = (weight: number, size: number) => `${weight} ${size}px Helvetica, Arial, sans-serif`;
  const widest = Math.max(
    ...rows.map(([text, weight]) => {
      pen.font = font(weight, LETTERS);
      return pen.measureText(text).width;
    })
  );
  // A long name gets smaller letters, never a sticker over the whole cover
  const size = Math.round(LETTERS * Math.min(1, 440 / widest));
  const line = Math.round(size * 1.2);
  const [w, h] = [Math.ceil((widest * size) / LETTERS) + 48, rows.length * line + 32];
  label.width = w + ROOM * 2;
  label.height = h + ROOM * 2;
  pen.shadowColor = 'rgb(0 0 0 / 0.55)';
  pen.shadowBlur = 10;
  pen.shadowOffsetY = 4;
  pen.fillStyle = colour;
  pen.beginPath();
  pen.roundRect(ROOM, ROOM, w, h, 14);
  pen.fill();
  pen.shadowColor = 'transparent';
  pen.fillStyle = '#fff';
  pen.textBaseline = 'middle';
  rows.forEach(([text, weight], i) => {
    pen.font = font(weight, size);
    pen.fillText(text, ROOM + 24, ROOM + 17 + line * (i + 0.5));
  });
  return label;
}

/** The plastic a new CD is sold in, over both sides of its case. */
export function sealer() {
  const side = (from: number) => {
    const plane = new THREE.PlaneGeometry(CASE.w, CASE.h).translate(0, 0, 0.054);
    const at = plane.attributes.uv;
    for (let i = 0; i < at.count; i++) at.setX(i, from + at.getX(i) / 2);
    return plane;
  };
  const geometry = mergeGeometries([side(0), side(0.5).rotateY(Math.PI)])!;
  const films: THREE.MeshBasicMaterial[] = [];
  const papers: THREE.Mesh[] = [];
  return {
    /** The plastic of this CD */
    wrap: (cd: string) => {
      const film = new THREE.MeshBasicMaterial({ map: filmOf(cd), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      films.push(film);
      return new THREE.Mesh(geometry, film);
    },
    /** The shop's sticker over it; `write` changes what it says, or takes the colour of a cover that has just been read */
    label: (cd: string, lines: string[]) => {
      // Nobody sticks two of them quite the same way
      const lean = (numbers(seedOf(cd) + 1)() - 0.6) * 0.09;
      const ink = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
      films.push(ink);
      const paper = new THREE.Mesh(new THREE.BufferGeometry(), ink);
      papers.push(paper);
      let said = '';
      const write = (next = lines) => {
        lines = next;
        const colour = colours.get(cd) ?? PLAIN;
        const saying = [...next, colour].join('|');
        if (saying === said) return;
        said = saying;
        const picture = drawSticker(next, colour);
        ink.map?.dispose();
        ink.map = new THREE.CanvasTexture(picture);
        ink.map.colorSpace = THREE.SRGBColorSpace;
        ink.map.anisotropy = 4;
        const [w, h] = [picture.width * SCALE, picture.height * SCALE];
        paper.geometry.dispose();
        paper.geometry = new THREE.PlaneGeometry(w, h).rotateZ(lean).translate(CASE.w / 2 - EDGE - w / 2, EDGE + h / 2 - CASE.h / 2, 0.056);
      };
      write();
      return Object.assign(paper, { write });
    },
    dispose: () => {
      geometry.dispose();
      papers.forEach((paper) => paper.geometry.dispose());
      films.forEach((film) => {
        film.map?.dispose();
        film.dispose();
      });
    },
  };
}
