// Real discs by the collective. Facts only: anything we were not told stays empty,
// and the screens hide empty fields.
import cover from '../assets/discos/braxilia/capa.jpg';
import backCover from '../assets/discos/braxilia/contracapa.jpg';
import photo from '../assets/discos/braxilia/foto.jpg';
import logo from '../assets/discos/braxilia/logo-bxb.webp';
import arrow from '../assets/discos/braxilia/seta.png';
import type { MusicProject } from '../types/music';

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
    priceBrl: 0,
    catalogNumber: 'BXB',
    description: '',
    linerNotes: '',
    tags: ['BXB'],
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
      logo,
      arrow,
      backCover,
      photos: [{ src: photo, alt: 'Pessoa de boina espiando entre colunas de concreto' }],
    },
  },
];
