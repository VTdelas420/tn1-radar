export type PricingModel = 'free' | 'paid' | 'name_your_price';

export interface Track {
  id: string;
  title: string;
  durationSec: number;
  trackNumber: number;
  /** The song's file, only for people who have the CD */
  audio?: string;
  /** File with the display's bars for this song (src/utils/songBars.ts) */
  bars?: string;
}

export interface MusicProject {
  id: string;
  title: string;
  slug: string;
  artistName: string;
  artistHandle: string;
  artistBio: string;
  releaseDate: string;
  genre: string;
  subgenre: string;
  city: string;
  state: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  coverArt: string;
  accentColor: string;
  pricingModel: PricingModel;
  priceBrl: number; // 0 if free, e.g. 15.00 if paid
  minPriceBrl?: number; // for name_your_price
  catalogNumber: string;
  description: string;
  linerNotes: string;
  tags: string[];
  tracks: Track[];
  /** Where anyone can listen (Spotify) */
  listenUrl?: string;
  /** Other places the project is on (YouTube, Bandcamp…), shown to who has the CD */
  links?: string[];
  /** When the device location check passed (DF + Entorno launch phase). */
  regionVerifiedAt?: number;
  /** Account that published it (saved releases) */
  ownerUid?: string;
  /** When it was published (ms) */
  createdAt?: number;
  /** One active release per artist on the map; older ones are archived on the artist page */
  mapStatus?: 'active' | 'archived';
  archivedAt?: number;
  /**
   * Physical CD: the artist already has the CDs ('have') or wants to make them ('want').
   * Each copy gets a one-time code (src/lib/cdStore.ts) that puts the release in the
   * listener's library.
   */
  cd?: ReleaseCd;
  /** The artist's personal video, the first thing the CD's code opens */
  artistVideo?: string;
  /** The artist chose to have the music in the app, for people who have the CD */
  player?: boolean;
  /** The disc's own art, shown on its page */
  artwork?: ReleaseArtwork;
}

export interface ReleaseArtwork {
  backCover?: string;
  /** Light arrow from the project's identity, on the listen button */
  arrow?: string;
  photos?: { src: string; alt: string }[];
}

export interface ReleaseCd {
  status: 'have' | 'want';
  /** Copies in the first pressing */
  copies: number;
}
