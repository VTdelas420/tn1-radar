// Real discs by the collective. Facts only: anything we were not told stays empty,
// and the screens hide empty fields.
import cover from '../assets/discos/braxilia/capa.jpg';
import backCover from '../assets/discos/braxilia/contracapa.jpg';
import photo from '../assets/discos/braxilia/foto.jpg';
import arrow from '../assets/discos/braxilia/seta.png';
import braxiliaVideo from '../assets/discos/braxilia/video.mp4';
import savitaCover from '../assets/discos/1999mxtp/capa.jpg';
import savitaBack from '../assets/discos/1999mxtp/contracapa.jpg';
import subterraneoCover from '../assets/discos/subterraneo/capa.jpg';
import subterraneoBack from '../assets/discos/subterraneo/contracapa.jpg';
import piramideCover from '../assets/discos/piramide/capa.jpg';
import piramideBack from '../assets/discos/piramide/contracapa.webp';
import { OPEN_TEST } from '../config/phase';
import type { MusicProject } from '../types/music';
import { START_PRICE_BRL } from '../types/releases';
import { DISC_NAMES } from './discNames';

/**
 * The songs live in `material/musicas`, out of Git because the repository is public. In the test
 * phase they go to the site with it (vite.config.ts), open to anyone; after it, they come from
 * the database, only for who has the CD (src/lib/songs.ts).
 */
const song = (file: string): string | undefined => (OPEN_TEST && import.meta.env.VITE_SONGS ? `/musicas/${file}` : undefined);
/** Discs whose artist sent the WAV. The songs without compression are never on the site, which is open: here on the dev server, and later only in the database */
const WITHOUT_COMPRESSION = import.meta.env.DEV && import.meta.env.VITE_SONGS ? (import.meta.env.VITE_FULL_SONGS ?? '').split(',') : [];
/** The display's bars of each song (`npm run songs`) */
const bars = import.meta.glob<string>('../assets/discos/*/barras/*.bin', { query: '?url', import: 'default', eager: true });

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

/** Titles and order as printed on the back cover. */
const SAVITA_1999_TRACKS: [title: string, durationSec: number][] = [
  ['Quanto Vale?', 119],
  ['AGL Freestyle', 124],
  ['Festac ’77', 100],
  ['Subversão Brasileira', 208],
  ['Nós', 229],
  ['Tá Paz Meu Véi', 123],
];

/** Titles and order as printed on the back cover. */
const SUBTERRANEO_TRACKS: [title: string, durationSec: number][] = [
  ['Subconsciente', 50],
  ['Subversivo', 109],
  ['Subsolo', 185],
  ['3711137', 154],
  ['Sublime', 100],
];

const tracksOf = (folder: string, tracks: [title: string, durationSec: number][]) =>
  tracks.map(([title, durationSec], i) => ({
    id: `${folder}-${i + 1}`,
    title,
    durationSec,
    trackNumber: i + 1,
    audio: song(`${folder}/${i + 1}.m4a`),
    full: WITHOUT_COMPRESSION.includes(folder) ? song(`${folder}/${i + 1}.flac`) : undefined,
    bars: bars[`../assets/discos/${folder}/barras/${i + 1}.bin`],
  }));

export const TN1_DISCS: MusicProject[] = [
  {
    // Still missing: links, credits, and whether its CDs already exist
    id: 'tn1-subterraneo',
    ...DISC_NAMES.subterraneo,
    artistHandle: '',
    releaseDate: '2026-11-15',
    createdAt: Date.parse('2026-12-30T21:00:00Z'),
    genre: '',
    subgenre: '',
    // Guará II; the map knows the region as "Guará"
    city: 'Guará',
    state: 'DF',
    country: 'Brasil',
    // Another end of the neighbourhood than Braxília, so that the two cases do not touch
    coordinates: { lat: -15.8425, lng: -47.9715 },
    coverArt: subterraneoCover,
    accentColor: '#8a5a24',
    pricingModel: 'free',
    priceBrl: START_PRICE_BRL,
    catalogNumber: '',
    description: '',
    linerNotes: '',
    tags: [],
    tracks: tracksOf('subterraneo', SUBTERRANEO_TRACKS),
    player: true,
    cd: { status: 'have', copies: 0 },
    artwork: { backCover: subterraneoBack },
  },
  {
    // Still missing: links, and whether its CDs already exist
    id: 'tn1-1999mxtp',
    ...DISC_NAMES.savita1999,
    artistHandle: '',
    releaseDate: '2027-02-02',
    createdAt: Date.parse('2026-12-30'),
    genre: '',
    subgenre: '',
    city: 'Águas Lindas de Goiás',
    state: 'GO',
    country: 'Brasil',
    coordinates: { lat: -15.7617, lng: -48.2817 },
    coverArt: savitaCover,
    accentColor: '#6b3f48',
    pricingModel: 'free',
    priceBrl: START_PRICE_BRL,
    catalogNumber: '',
    description: '',
    linerNotes: '',
    credits: [
      ['Letras e vozes', 'savita'],
      ['Produção', 'Guilean (1 e 2), DB (3), savita (4), Desanta (5), DJ Flexin’ (6)'],
      ['Captação de áudio', 'savita'],
      ['Mixagem e masterização', 'Noze The Boy'],
      ['Arte', 'Torvic'],
    ],
    tags: [],
    tracks: tracksOf('1999mxtp', SAVITA_1999_TRACKS),
    player: true,
    cd: { status: 'have', copies: 0 },
    artwork: { backCover: savitaBack },
  },
  {
    id: 'tn1-braxilia',
    ...DISC_NAMES.braxilia,
    artistHandle: '',
    releaseDate: '2026',
    createdAt: Date.parse('2026-12-22'),
    genre: '',
    subgenre: '',
    // Released in Guará II; the map knows the region as "Guará"
    city: 'Guará',
    state: 'DF',
    country: 'Brasil',
    coordinates: { lat: -15.8315, lng: -47.9845 },
    coverArt: cover,
    accentColor: '#1a2fcb',
    pricingModel: 'free',
    priceBrl: START_PRICE_BRL,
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
    ...DISC_NAMES.piramide,
    artistHandle: '',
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
    priceBrl: START_PRICE_BRL,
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

/** Test phase only: these discs are in everyone's library without a code, so anyone can see how it works. */
export const LIBRARY_SAMPLE_IDS = OPEN_TEST ? ['tn1-subterraneo', 'tn1-1999mxtp', 'tn1-braxilia', 'tn1-piramide'] : [];
