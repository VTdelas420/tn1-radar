import React, { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { artistInfo, shownName } from '../data/artists';
import { withSongs } from '../lib/songs';
import { musicPromise } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { songsBeforeBuying } from '../utils/discExtras';
import { discFacts } from '../utils/discFacts';
import { listenLink } from '../utils/listen';
import { spotifyDay } from '../utils/openSongs';
import { shortBrl } from '../utils/monetization';
import { statusText, type Order, type Stock } from '../utils/orders';
import { DiscFoot, quietLink } from './DiscFoot';
import { DiscPlayer, SongList, TrackList } from './DiscPlayer';

interface SealedDiscProps {
  disc: MusicProject;
  /** This disc's address, to share */
  path: string;
  /** CDs ready to sell; undefined while this disc is not on sale */
  stock?: Stock;
  /** The person already bought it, and the CD is on its way or in their hands */
  order?: Order;
  onOpenOrder: (order: Order) => void;
  /** The artist already has music in the city, so the disc can promise it */
  hasMusic: boolean;
  onBuy: () => void;
  /** Whoever already has the CD goes to the scanner */
  onOpenScanner: () => void;
}

/** Under a disc the person does not have: one button that already says the price, in the place of the bar, and the songs. The open ones play; the others wait for the CD. The bars step back for the button. */
export const SealedDisc: React.FC<SealedDiscProps> = ({
  disc, path, stock, order, onOpenOrder, hasMusic, onBuy, onOpenScanner,
}) => {
  const [askedToBuy, setAskedToBuy] = useState(false);
  /** How many times a song that waits for the CD was touched: at each one the button answers */
  const [called, setCalled] = useState(0);
  const button = useRef<HTMLDivElement>(null);
  const { open, locked } = songsBeforeBuying(withSongs(disc, false));
  const spotify = disc.opening && locked.length > 0 ? spotifyDay(disc.opening) : null;
  const waiting = {
    tracks: locked,
    spotifyDay: spotify,
    onTouch: () => {
      setCalled((n) => n + 1);
      button.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
  };
  const listen = listenLink(disc);
  const price = stock?.priceBrl ?? disc.priceBrl;
  const story = [disc.description, disc.linerNotes].filter(Boolean).join('\n\n');

  const [label, press] = order
    ? order.status === 'delivered'
      ? ['Escanear o meu CD', onOpenScanner]
      : [`Seu pedido · ${statusText(order)}`, () => onOpenOrder(order)]
    : [`Comprar · ${shortBrl(price)}`, () => (stock ? onBuy() : setAskedToBuy(true))];
  const frame = (songs: React.ReactNode) => (
    <div className="disc-rest quiet">
      <div ref={button} className="mt-3 mb-3 scroll-mt-[88px]">
        {!order && (!disc.cd || price <= 0) ? null : !order && (stock?.available ?? 1) < 1 ? (
          <p className="min-h-[52px] text-muted font-bold flex items-center justify-center">Esgotado</p>
        ) : !order && askedToBuy && !stock ? (
          <p role="status" className="min-h-[52px] flex items-center justify-center text-center text-ink">
            As vendas ainda não abriram. Em breve você compra este CD por aqui.
          </p>
        ) : (
          <button onClick={press} className="glass-button shop-buy block">
            {label}
            {called > 0 && <span key={called} aria-hidden="true" className="shop-buy__call" />}
          </button>
        )}
      </div>
      {songs}
      <p className="mt-4 text-center lg:text-left text-[15px] text-muted">{/* The day is already said among the songs */}
        {discFacts(spotify ? { ...disc, releaseDate: disc.releaseDate.slice(0, 4) } : disc)}</p>
      {hasMusic && (
        <p className="mt-4 text-center lg:text-left text-muted leading-relaxed">
          {musicPromise(shownName(disc.artistName), artistInfo(disc.artistName)?.article)}
        </p>
      )}
      {story && <p className="mt-6 text-ink leading-relaxed whitespace-pre-line">{story}</p>}
      <DiscFoot disc={disc} path={path}>
        {listen && (
          <a href={listen.url} target="_blank" rel="noreferrer" className={quietLink}>
            {listen.label} <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
        {disc.cd && order?.status !== 'delivered' && (
          <button onClick={onOpenScanner} className={quietLink}>
            Já tenho este CD
          </button>
        )}
      </DiscFoot>
    </div>
  );

  return (
    <>
      {open.length > 0 ? (
        <DiscPlayer project={disc} tracks={open} locked={waiting} frame={frame} />
      ) : (
        frame(
          // The music of some discs is not in the app: then there is nothing to unlock
          locked.length > 0 ? <SongList tracks={[]} locked={waiting} /> : disc.tracks.length > 0 && <TrackList tracks={disc.tracks} />
        )
      )}
    </>
  );
};
