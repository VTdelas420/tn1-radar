/**
 * The CD app: every CD has a one-time code printed in the booklet. Redeeming it
 * puts the album on the listener's shelf (estante), with booklet, lyrics and credits.
 */

export interface CdTrack {
  id: string;
  /** Position on the disc, starting at 1. The album always plays in this order. */
  number: number;
  title: string;
  durationSec: number;
  /** Key of the audio file in the blob store. */
  audioBlobId?: string;
  audioFileName?: string;
  lyrics: string;
  credits: string;
}

export interface CdAlbum {
  id: string;
  title: string;
  artistName: string;
  city: string;
  year: string;
  /** Optional catalogue number printed on the disc, e.g. "TN1-001". */
  catalogNumber: string;
  coverBlobId?: string;
  /** Scanned booklet pages / photos, in reading order. */
  bookletBlobIds: string[];
  /** How the album was made, in the artist's words. */
  story: string;
  credits: string;
  tracks: CdTrack[];
  createdAt: number;
  updatedAt: number;
}

/** One physical copy. A code is valid once. */
export interface CopyCode {
  /** Normalized code, 12 characters, no dashes. */
  code: string;
  albumId: string;
  /** Pressing number: 1 for the first run of CDs, 2 for the second… */
  batch: number;
  /** Copy number inside the pressing, starting at 1. */
  copy: number;
  /** Total copies in the pressing. */
  of: number;
  createdAt: number;
  redeemedAt?: number;
}

/** An album on the listener's shelf. */
export interface ShelfItem {
  albumId: string;
  code: string;
  batch: number;
  copy: number;
  of: number;
  redeemedAt: number;
}

export type RedeemResult =
  | { ok: true; album: CdAlbum; item: ShelfItem }
  | { ok: false; reason: 'formato' | 'nao_existe' | 'usado' | 'ja_tem'; album?: CdAlbum };
