import React from 'react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import type { Order, Stock } from '../utils/orders';
import { OwnedDisc, type FromArtists } from './OwnedDisc';
import { SealedDisc } from './SealedDisc';

interface OpenDiscProps {
  disc: MusicProject;
  isMine: boolean;
  /** This disc's address, to share */
  path: string;
  cd?: OwnedCd;
  fromArtists: FromArtists;
  /** It was just scanned: it opens with the artist's video the first time */
  justScanned: boolean;
  /** CDs ready to sell; undefined while this disc is not on sale */
  stock?: Stock;
  /** The artist left something on the map */
  hasMusic: boolean;
  /** The person bought this disc and does not have it yet */
  order?: Order;
  onOpenOrder: (order: Order) => void;
  onBuy: () => void;
  onOpenScanner: () => void;
}

/** Everything about the disc in front, under its CD (DiscsView). It changes with whose it is: OwnedDisc or SealedDisc. */
export const OpenDisc: React.FC<OpenDiscProps> = ({
  disc, isMine, path, cd, fromArtists, justScanned, stock, hasMusic, order, onOpenOrder, onBuy, onOpenScanner,
}) =>
  isMine ? (
    <OwnedDisc disc={disc} path={path} cd={cd} fromArtists={fromArtists} justScanned={justScanned} />
  ) : (
    <SealedDisc
      disc={disc}
      path={path}
      stock={stock}
      hasMusic={hasMusic}
      order={order}
      onOpenOrder={onOpenOrder}
      onBuy={onBuy}
      onOpenScanner={onOpenScanner}
    />
  );
