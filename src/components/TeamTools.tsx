import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, HandCoins, Lock, MicVocal, Shield, Store, User } from 'lucide-react';
import { shownName } from '../data/artists';
import { useAuth } from '../lib/auth';
import { isFirebaseEnabled } from '../lib/firebase';
import { moveIcon } from '../utils/moveIcon';
import type { MusicProject } from '../types/music';
import { routePath, type AppTab } from '../utils/routes';
import { InPlace } from './BoxParts';
import { CdCodes } from './CdCodes';
import { GlassGroup } from './GlassGroup';
import { SellersSection } from './SellersSection';
import { LAUNCH_KINDS, SALE_KINDS, TopicBox, type LaunchKind, type SaleKind, type Topic } from './TopicBox';

export interface TeamToolsProps {
  isTeam: boolean;
  /** Orders, sale in person and the artist's area have an address: the one that is open, and opening another ('account' closes) */
  tab: AppTab;
  onTab: (tab: AppTab) => void;
  /** Only for who has an artist to take care of: page, notes and music on the map */
  artistArea: React.ReactNode;
  handSale: React.ReactNode;
  sales: React.ReactNode;
  /** How many CDs of each disc can be sold */
  stock: React.ReactNode;
  /** The discs in the shop, and the ones that can go there */
  inShop: React.ReactNode;
  releases: React.ReactNode;
  newEvent: (close: () => void) => React.ReactNode;
  moderation: React.ReactNode;
  /** Each disc has its CD codes, which only the team opens */
  discs: MusicProject[];
  /** Changes with the stock, which the codes show too */
  counted: unknown;
  onTestRedeem: (code: string) => void;
  onCodesChanged: () => void;
}

interface Tile {
  /** Short, to fit in one line of the narrowest phone */
  label: string;
  Icon: typeof Shield;
  /** Opens right here, under its row */
  inside?: React.ReactNode;
  /** Opens this address in another tab instead */
  href?: string;
  tab?: AppTab;
}

const playIcon = (e: React.PointerEvent<HTMLElement>) => moveIcon(e.currentTarget);

/** With room for the box of what is launched at the right of everything else */
const WIDE = '(min-width: 64rem)';
const useWide = () =>
  useSyncExternalStore(
    (changed) => {
      const query = matchMedia(WIDE);
      query.addEventListener('change', changed);
      return () => query.removeEventListener('change', changed);
    },
    () => matchMedia(WIDE).matches
  );

/** Brings what was just opened to the top of the screen, to be read without looking for it. */
function useShowOpened<T extends HTMLElement>(open: string | null) {
  const touched = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    // After the page itself goes to the top, when it has just opened
    const frame = requestAnimationFrame(() => {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      touched.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  return touched;
}

/** The discs, each one opening its codes under it. */
const DiscCodes: React.FC<Pick<TeamToolsProps, 'discs' | 'counted' | 'onTestRedeem' | 'onCodesChanged'>> = ({ discs, counted, onTestRedeem, onCodesChanged }) => {
  const [open, setOpen] = useState<string | null>(null);
  const touched = useShowOpened<HTMLLIElement>(open);
  return (
    <GlassGroup>
      <ul>
        {discs.map((disc) => (
          <li key={disc.id} ref={open === disc.id ? touched : undefined} className="scroll-mt-[84px]">
            <button
              data-glass
              onClick={() => setOpen(open === disc.id ? null : disc.id)}
              aria-expanded={open === disc.id}
              className="w-full p-3 flex items-center gap-3 text-left"
            >
              <img src={disc.coverArt} alt="" className="w-14 h-14 rounded-2xl object-cover bg-control shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-ink truncate">{disc.title}</span>
                <span className="block text-[15px] text-muted truncate">{shownName(disc.artistName)}</span>
              </span>
              <ChevronDown className={`w-5 h-5 mr-2 shrink-0 text-muted ${open === disc.id ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {open === disc.id && (
              <div className="disc-codes px-2 pt-4 pb-6">
                <CdCodes project={disc} counted={counted} onTestRedeem={onTestRedeem} onChanged={onCodesChanged} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </GlassGroup>
  );
};

/** In the profile of the artists and of the team: one tile for each thing they run, by area, and one for their account. Each opens under its own row, never in a window. Visitors have only the account, with no tiles. */
export const TeamTools: React.FC<TeamToolsProps & { account: React.ReactNode }> = ({
  isTeam,
  tab,
  onTab,
  artistArea,
  handSale,
  sales,
  stock,
  inShop,
  releases,
  newEvent,
  moderation,
  discs,
  counted,
  onTestRedeem,
  onCodesChanged,
  account,
}) => {
  const { isAdmin } = useAuth();
  // The tile without an address that is open
  const [opened, setOpened] = useState<string | null>(null);
  const isWide = useWide();
  /** On the computer the boxes of the launches and of the sales are always open; the tiles start closed */
  const boxesOpen = isTeam && isWide;
  // The orders are in the box of the sales, which on the computer is open anyway
  const atSales = isTeam && tab === 'sales';
  const [sale, setSale] = useState<SaleKind>('orders');
  const open = atSales && !boxesOpen ? 'selling' : tab !== 'account' && !atSales ? tab : boxesOpen && opened === 'launches' ? null : opened;
  const [kind, setKind] = useState<LaunchKind>('disc');
  /** Goes up when an event is saved or given up: its form starts over */
  const [round, setRound] = useState(0);
  const touched = useShowOpened<HTMLLIElement>(open);
  const salesBox = useShowOpened<HTMLElement>(boxesOpen && atSales ? tab : null);
  const toggle = ({ label, tab: own }: Tile, isOpen: boolean) => {
    setOpened(isOpen || own ? null : label);
    const next = own && !isOpen ? own : 'account';
    if (next !== tab) onTab(next);
  };

  const addArtist = isFirebaseEnabled ? (
    <SellersSection artists={[...new Set(discs.filter((d) => d.cd).map((d) => d.artistName))]} />
  ) : (
    <p className="text-ink">Aqui é a demonstração, sem contas. Com o banco ligado, os e-mails dos artistas aparecem aqui.</p>
  );
  const closeEvent = () => {
    if (!boxesOpen) setOpened(null);
    setRound(round + 1);
  };
  const inPerson: Tile[] = handSale ? [{ label: 'Em mãos', Icon: HandCoins, tab: 'hand', inside: handSale }] : [];
  const artist = (label: string): Tile[] => (artistArea ? [{ label, Icon: MicVocal, tab: 'fans', inside: artistArea }] : []);
  const myAccount: Tile = { label: 'Minha conta', Icon: User, inside: account };
  const privacy: Tile = { label: 'Privacidade', Icon: Lock, href: routePath({ tab: 'privacy' }) };
  // Never a hole: two or three side by side. On a phone the first area has the box of the launches at its right.
  const areas: { title: string; tiles: Tile[] }[] = isTeam
    ? [
        {
          title: 'Loja e artistas',
          tiles: [
            { label: 'Na loja', Icon: Store, inside: inShop },
            ...artist('Perfis'),
            ...inPerson,
          ],
        },
        isAdmin
          ? { title: 'Conta e denúncias', tiles: [myAccount, { label: 'Denúncias', Icon: Shield, inside: moderation }] }
          : { title: 'Conta', tiles: [myAccount, privacy] },
      ]
    : [
        { title: 'Artista', tiles: [...artist('Minha área'), ...inPerson] },
        { title: 'Conta', tiles: [myAccount, privacy] },
      ];

  const launches = isTeam && (
    <TopicBox key={round} label="O que lançar" topics={LAUNCH_KINDS} current={kind} onPick={setKind} inside={{ disc: releases, profile: addArtist, event: newEvent(closeEvent) }} />
  );
  const isLaunching = open === 'launches';
  const launch = (next: LaunchKind) => {
    setKind(next);
    setOpened(isLaunching && next === kind ? null : 'launches');
    if (tab !== 'account') onTab('account');
  };
  const isSelling = open === 'selling';
  const sell = (next: SaleKind) => {
    setSale(next);
    // On the computer only what is open at the left has the address, and it stays open
    if (!boxesOpen && !atSales) onTab('sales');
  };
  const selling = isTeam && <TopicBox noBar={!isWide} label="O que ver nas vendas" topics={SALE_KINDS} current={sale} onPick={sell} inside={{ orders: sales, stock, codes: <DiscCodes discs={discs} counted={counted} onTestRedeem={onTestRedeem} onCodesChanged={onCodesChanged} /> }} />;
  /** On a phone, the topics of a box that opens under it */
  const drawPicks = <K extends string>(topics: Topic<K>[], openOne: K | null, pick: (id: K) => void) =>
    topics.map(({ id, word, label, Icon }) => (
      <button
        key={id}
        data-glass
        onClick={() => pick(id)}
        onPointerEnter={playIcon}
        aria-label={label}
        aria-expanded={openOne === id}
        className="launch-pick flex-1 font-bold text-ink"
      >
        <span data-bend className="w-full h-full flex flex-col items-center justify-center gap-3">
          <Icon className="w-9 h-9 text-athos-300" strokeWidth={1.6} aria-hidden="true" />
          {word}
        </span>
      </button>
    ));
  /** `beside`: next to the tall box, what opens comes under all of it, and that is what is shown */
  const drawTile = (tile: Tile, beside: boolean) => {
    const { label, Icon, inside } = tile;
    const isOpen = open === (tile.tab ?? label);
    const look = 'tile w-full h-[124px] font-bold text-ink whitespace-nowrap';
    const face = (
      <span data-bend className="w-full h-full flex flex-col items-center justify-center gap-3">
        <Icon className="w-9 h-9 text-athos-300" strokeWidth={1.6} aria-hidden="true" />
        {label}
      </span>
    );
    return (
      <React.Fragment key={label}>
        <li ref={isOpen && !beside ? touched : undefined} className={`scroll-mt-[84px] ${beside ? 'col-start-1' : 'only:col-span-full'}`}>
          {tile.href ? (
            <a data-glass href={tile.href} target="_blank" onPointerEnter={playIcon} className={`${look} block`}>
              {face}
            </a>
          ) : (
            <button data-glass onClick={() => toggle(tile, isOpen)} onPointerEnter={playIcon} aria-expanded={isOpen} className={look}>
              {face}
            </button>
          )}
        </li>
        {isOpen && (
          <li ref={beside ? touched : undefined} className="tile-inside col-span-full min-w-0 p-4 sm:p-5 scroll-mt-[84px]" aria-label={label}>
            <InPlace>{inside}</InPlace>
          </li>
        )}
      </React.Fragment>
    );
  };

  return (
    <GlassGroup bare className={isTeam && isWide ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,25rem)] gap-7 items-start' : ''}>
      <div className="space-y-7">
        {isTeam && isWide && (
          <section ref={salesBox} aria-label="Vendas" className="scroll-mt-[84px]">
            <h2 className="mb-3 text-lg font-bold text-ink">Vendas</h2>
            <div className="tile-inside p-5">{selling}</div>
          </section>
        )}
        {isTeam && !isWide && (
          <section aria-label="Vendas">
            <h2 className="mb-3 text-lg font-bold text-ink">Vendas</h2>
            <ul className="space-y-3">
              <li className="launch-box h-[124px] flex">{drawPicks(SALE_KINDS, isSelling ? sale : null, (id) => (isSelling && id === sale ? onTab('account') : sell(id)))}</li>
              {isSelling && (
                <li ref={touched} className="tile-inside min-w-0 p-4 sm:p-5 scroll-mt-[84px]" aria-label="Vendas">
                  {selling}
                </li>
              )}
            </ul>
          </section>
        )}
        {areas.map(({ title, tiles }, i) => {
          const beside = isTeam && !isWide && i === 0;
          return (
            <section key={title} aria-label={title}>
              <div className={beside ? 'grid grid-cols-2 gap-3' : ''}>
                <h2 className="mb-3 text-lg font-bold text-ink">{title}</h2>
                {beside && <h2 className="mb-3 text-lg font-bold text-ink">Lançamentos</h2>}
              </div>
              {/* Dense: what opens takes a whole row, and the next tile still sits beside the one that was touched */}
              <ul className={`grid grid-flow-row-dense gap-3 ${tiles.length === 3 && !beside ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {beside && (
                  <li className="launch-box col-start-2 row-start-1 flex flex-col" style={{ gridRowEnd: `span ${tiles.length}` }} aria-label="Lançamentos">
                    {drawPicks(LAUNCH_KINDS, isLaunching ? kind : null, launch)}
                  </li>
                )}
                {tiles.map((tile) => drawTile(tile, beside))}
                {beside && isLaunching && (
                  <li ref={touched} className="tile-inside col-span-full min-w-0 p-4 sm:p-5 scroll-mt-[84px]" aria-label="Lançamentos">
                    {launches}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
      {isTeam && isWide && (
        <section aria-label="Lançamentos">
          <h2 className="mb-3 text-lg font-bold text-ink">Lançamentos</h2>
          <div className="tile-inside p-5">{launches}</div>
        </section>
      )}
    </GlassGroup>
  );
};
