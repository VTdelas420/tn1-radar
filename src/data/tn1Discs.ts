// Real discs by the collective. Facts only: anything we were not told stays empty,
// and the screens hide empty fields.
import cover from '../assets/discos/braxilia/capa.jpg';
import backCover from '../assets/discos/braxilia/contracapa.jpg';
import photo from '../assets/discos/braxilia/foto.jpg';
import arrow from '../assets/discos/braxilia/seta.png';
import piramideCover from '../assets/discos/piramide/capa.jpg';
import piramideBack from '../assets/discos/piramide/contracapa.webp';
import type { MusicProject } from '../types/music';

/** Placeholder so the shop looks like one; the real price is still to be decided. */
const TEST_PRICE_BRL = 20;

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

export const TN1_DISCS: MusicProject[] = [
  {
    id: 'tn1-braxilia',
    title: 'Braxília',
    slug: 'braxilia',
    artistName: 'Arbage',
    artistHandle: '',
    artistBio: '',
    releaseDate: '',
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
    tracks: BRAXILIA_TRACKS.map(([title, durationSec], i) => ({
      id: `braxilia-${i + 1}`,
      title,
      durationSec,
      trackNumber: i + 1,
    })),
    // listenUrl: the Spotify link goes here; links: ['…'] takes YouTube and the others.
    // Without them the buttons stay hidden and the cover in "Meus discos" opens nothing
    cd: { status: 'have', copies: 0 },
    artwork: {
      arrow,
      backCover,
      photos: [{ src: photo, alt: 'Pessoa de boina espiando entre colunas de concreto' }],
    },
  },
  {
    // Still missing: links, credits, price and whether its CDs already exist.
    // No track list: the owner said it is not needed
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
    tracks: [],
    cd: { status: 'have', copies: 0 },
    artwork: { backCover: piramideBack },
  },
];

/**
 * Test only: the site shows this disc in everyone's library without a code, to try
 * how the library looks. Remove before the first CDs are sold.
 */
export const LIBRARY_SAMPLE_ID = 'tn1-braxilia';
