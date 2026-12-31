import * as THREE from 'three';
import { caseGeometry, clearPlastic } from './clearCase';

/**
 * One jewel case, with its plastic, its light and its printed paper: the same object in the
 * shop, in the library and standing on the map. Loaded apart: three.js is heavy.
 */
export interface CaseDisc {
  /** None: an empty case, with the hub showing */
  cover?: string;
  back?: string;
  /** Used while the cover loads, or if it does not */
  tint: string;
  /** What is printed on the side */
  spine?: string;
}

/** The lamps the plastic reflects; never seen directly */
function lamps() {
  const room = new THREE.Scene();
  const lamp = (w: number, h: number, x: number, y: number, z: number, light: number, lean = 0) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(light, light, light), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    m.rotateZ(lean);
    room.add(m);
  };
  room.add(
    new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide }))
  );
  lamp(9, 3, 0, 9, 3, 9);
  lamp(1.6, 9, -10, 3, 3, 6);
  lamp(1.2, 7, 10, 2, 1, 5);
  lamp(1.6, 16, -4.6, 1, 10, 2.6, 0.45);
  lamp(0.4, 16, -2.4, 1, 10.5, 2.2, 0.45);
  lamp(14, 4, 0, -8, 7, 0.4);
  return room;
}

/** The printed strip on the side: the disc's art, darkened, under the names */
function spinePaper(text: string, art?: CanvasImageSource) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 72;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#0d0f16';
  pen.fillRect(0, 0, 1024, 72);
  if (art) {
    pen.globalAlpha = 0.7;
    pen.drawImage(art, 0, 0, 1024, 72);
    pen.globalAlpha = 1;
  }
  pen.fillStyle = '#fff';
  pen.font = '700 44px Helvetica Neue, Helvetica, Arial, sans-serif';
  pen.textBaseline = 'middle';
  pen.fillText(text, 36, 38, 950);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Lights the scene and builds cases for it. `onPicture` runs as each picture arrives, or fails (null). */
export function createCaseKit(renderer: THREE.WebGLRenderer, scene: THREE.Scene, onPicture?: (url: string, image: CanvasImageSource | null) => void) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = lamps();
  scene.environment = pmrem.fromScene(room, 0.015).texture;
  pmrem.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-1.5, 3, 4);
  scene.add(sun);

  const geometry = caseGeometry();
  const material = {
    glass: clearPlastic(),
    /** The other side of the cover, for a disc with no back cover */
    blank: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.9 }),
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  const loader = new THREE.TextureLoader();
  const pictures = new Map<string, THREE.MeshStandardMaterial>();
  const spines = new Map<string, THREE.MeshStandardMaterial>();
  const printed = (url: string, tint: string, roughness: number, spine?: THREE.MeshStandardMaterial, text = '') => {
    let paper = pictures.get(url);
    if (!paper) {
      const made = (paper = new THREE.MeshStandardMaterial({ color: tint, roughness }));
      pictures.set(url, made);
      loader.load(url, (picture) => {
        picture.colorSpace = THREE.SRGBColorSpace;
        picture.anisotropy = 8;
        made.map = picture;
        made.color.set(0xffffff);
        made.needsUpdate = true;
        if (spine) {
          spine.map?.dispose();
          spine.map = spinePaper(text, picture.image);
        }
        onPicture?.(url, picture.image);
      }, undefined, () => onPicture?.(url, null));
    }
    return paper;
  };

  return {
    make({ cover, back, tint, spine }: CaseDisc) {
      const o = new THREE.Group();
      o.add(mesh(geometry.plastic, material.glass));
      let side: THREE.MeshStandardMaterial | undefined;
      if (spine) {
        side = spines.get(spine) ?? new THREE.MeshStandardMaterial({ map: spinePaper(spine), roughness: 0.5 });
        spines.set(spine, side);
        o.add(mesh(geometry.spine, side));
      }
      if (cover) o.add(mesh(geometry.cover, printed(cover, tint, 0.5, side, spine)));
      if (back) o.add(mesh(geometry.back, printed(back, tint, 0.6)));
      else if (cover) o.add(mesh(geometry.blank, material.blank));
      return o;
    },
    dispose() {
      Object.values(geometry).forEach((g) => g.dispose());
      room.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
      [...Object.values(material), ...pictures.values(), ...spines.values()].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      scene.environment?.dispose();
    },
  };
}
