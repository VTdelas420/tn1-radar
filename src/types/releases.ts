import { REGION_LOCATIONS } from '../config/region';
import type { MusicProject } from './music';
import { slugify } from '../utils/activeReleases';

/** A release the team added in the app. The first discs come with it instead (src/data/tn1Discs.ts). */
export interface Release {
  id: string;
  title: string;
  /** As on the disc: it links the disc to the artist's page, orders and music */
  artistName: string;
  /** A square JPEG, as text (data:image/jpeg) */
  cover: string;
  /** The back of the case, the same way as the cover */
  back?: string;
  /** The day it comes out: 2027-02-02 */
  releaseDate: string;
  /** Place in the region, "Guará|DF". Without it the disc is not on the map */
  place?: string;
  /** The CDs are made, or still to be made */
  cdReady: boolean;
  /** It has been in the shop: from then on everyone can read it, for who bought it keeps it */
  published: boolean;
  createdAt: number;
}

/** What the team decides about the shop. */
export interface ShopState {
  /** Discs taken out of the shop, by id. Who has them keeps them. */
  out: string[];
  /** The team also gets the ones that were never in the shop */
  releases: Release[];
}

/** Starting price of a CD (tn1/decisoes.md, 28/12); what is charged is what the team saves in "Pedidos". */
export const START_PRICE_BRL = 25;

export function releaseDisc(r: Release): MusicProject {
  const place = REGION_LOCATIONS.find((c) => `${c.n}|${c.uf}` === r.place);
  return {
    id: r.id,
    title: r.title,
    slug: slugify(r.title),
    artistName: r.artistName,
    artistHandle: '',
    releaseDate: r.releaseDate,
    createdAt: r.createdAt,
    genre: '',
    subgenre: '',
    city: place?.n ?? '',
    state: place?.uf ?? '',
    country: 'Brasil',
    coordinates: { lat: place?.lat ?? 0, lng: place?.lng ?? 0 },
    coverArt: r.cover,
    ...(r.back && { artwork: { backCover: r.back } }),
    accentColor: '#1b1d22',
    pricingModel: 'free',
    priceBrl: START_PRICE_BRL,
    catalogNumber: '',
    description: '',
    linerNotes: '',
    tags: [],
    tracks: [],
    cd: { status: r.cdReady ? 'have' : 'want', copies: 0 },
  };
}

/** In the shop now: it was published, and nobody took it out. */
export const isInShop = (id: string, { out, releases }: ShopState): boolean =>
  !out.includes(id) && (releases.find((r) => r.id === id)?.published ?? true);
