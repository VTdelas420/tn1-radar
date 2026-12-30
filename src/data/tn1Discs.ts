// Real discs by the collective. Facts only: anything we were not told stays empty,
// and the screens hide empty fields.
import cover from '../assets/discos/braxilia/capa.jpg';
import backCover from '../assets/discos/braxilia/contracapa.jpg';
import photo from '../assets/discos/braxilia/foto.jpg';
import arrow from '../assets/discos/braxilia/seta.png';
import braxiliaVideo from '../assets/discos/braxilia/video.mp4';
import piramideCover from '../assets/discos/piramide/capa.jpg';
import piramideBack from '../assets/discos/piramide/contracapa.webp';
import type { MusicProject } from '../types/music';

/** Placeholder so the shop looks like one; the real price is still to be decided. */
const TEST_PRICE_BRL = 25;

/**
 * Test only: songs of the private `material/` folder, served by the dev server on this
 * computer (vite.config.ts). A published build has none of them, so there is no player there.
 */
const material = (file: string): string | undefined => (import.meta.env.DEV ? `/material/${file}` : undefined);

/** Titles and order as printed on the back cover. */
const BRAXILIA_TRACKS: [title: string, durationSec: number][] = [
  ['intrus', 45],
  ['não-coisas', 154],
  ['stilus khandhangus', 103],
  ['speros logus pego', 163],
  ['brax', 133],
  ['ciborgues', 185],
  ['sapohas', 197],
];

/** Order and names of the artist's own files; the back cover prints none. */
const PIRAMIDE_TRACKS: [title: string, durationSec: number][] = [
  ['Ascensão', 229],
  ['Equilíbrio', 286],
  ['ideias e sonhos', 121],
  ['i.a', 165],
  ['Lavagem cerebral', 199],
  ['Robôs', 378],
];

const tracksOf = (folder: string, tracks: [title: string, durationSec: number][]) =>
  tracks.map(([title, durationSec], i) => ({
    id: `${folder}-${i + 1}`,
    title,
    durationSec,
    trackNumber: i + 1,
    audio: material(`${folder}/${i + 1}.m4a`),
  }));

export const TN1_DISCS: MusicProject[] = [
  {
    id: 'tn1-braxilia',
    title: 'Braxília',
    slug: 'braxilia',
    artistName: 'Arbage',
    artistHandle: '',
    artistBio: '',
    releaseDate: '2026',
    createdAt: Date.parse('2026-12-22'),
    genre: '',
    subgenre: '',
    city: 'Brasília',
    state: 'DF',
    country: 'Brasil',
    coordinates: { lat: -15.7801, lng: -47.9292 },
    coverArt: cover,
    accentColor: '#1a2fcb',
    pricingModel: 'free',
    priceBrl: TEST_PRICE_BRL,
    catalogNumber: '',
    description: '',
    linerNotes: '',
    tags: [],
    tracks: tracksOf('braxilia', BRAXILIA_TRACKS),
    player: true,
    artistVideo: braxiliaVideo,
    listenUrl: 'https://open.spotify.com/album/5q1lif1zVJ5ulC0ojZHZT7',
    links: [
      'https://music.youtube.com/playlist?list=OLAK5uy_kYLiWCZ1aK0LqhtV7Co-8sjsNzcdR4l0U',
      'https://www.youtube.com/playlist?list=OLAK5uy_lYPpHnMHkXJVxGGnIXPJG6P-AXgcs-4uk',
    ],
    cd: { status: 'have', copies: 0 },
    artwork: {
      arrow,
      backCover,
      photos: [{ src: photo, alt: 'Pessoa de boina espiando entre colunas de concreto' }],
    },
  },
  {
    // Still missing: links, credits, price and whether its CDs already exist
    id: 'tn1-piramide',
    title: 'Pirâmide',
    slug: 'piramide',
    artistName: 'Malcher',
    artistHandle: '',
    artistBio: '',
    releaseDate: '2025',
    genre: '',
    subgenre: '',
    city: 'Samambaia',
    state: 'DF',
    country: 'Brasil',
    coordinates: { lat: -15.8767, lng: -48.0853 },
    coverArt: piramideCover,
    accentColor: '#0a1cf0',
    pricingModel: 'free',
    priceBrl: TEST_PRICE_BRL,
    catalogNumber: '',
    description: '',
    linerNotes: '',
    tags: [],
    tracks: tracksOf('piramide', PIRAMIDE_TRACKS),
    player: true,
    cd: { status: 'have', copies: 0 },
    artwork: { backCover: piramideBack },
  },
];

/**
 * Test only: the site shows this disc in everyone's library without a code, to try
 * how the library looks. Remove before the first CDs are sold.
 */
export const LIBRARY_SAMPLE_ID = 'tn1-braxilia';
