import { artistKey } from './activeReleases';

export type AppTab = 'discs' | 'cd' | 'map' | 'account' | 'sales' | 'hand' | 'fans' | 'privacy' | 'terms';

/** Where the person is: one of the main screens, with a disc, an artist or an event open on top of it. */
export interface Route {
  tab: AppTab;
  /** The disc's address (discSlug) */
  disc?: string;
  /** The artist's key (artistKey) */
  artist?: string;
  /** The event's id */
  event?: string;
  /** Music an artist left in a place */
  drop?: string;
  /** Buying this disc (discSlug) */
  buy?: string;
  /** The order's id */
  order?: string;
}

const TAB_PATHS: Record<AppTab, string> = {
  // The app opens on the map
  map: '/',
  discs: '/discos',
  cd: '/escanear',
  account: '/perfil',
  sales: '/vendas',
  hand: '/vender',
  fans: '/para-os-fas',
  privacy: '/privacidade',
  terms: '/termos',
};

/** An entry of the browser's history may be from an older version of the app, with screens that are gone */
export const isRoute = (route: Route | undefined): route is Route => route !== undefined && route.tab in TAB_PATHS;

export function routePath({ tab, disc, artist, event, drop, buy, order }: Route): string {
  if (order) return `/pedido/${encodeURIComponent(order)}`;
  if (buy) return `/comprar/${encodeURIComponent(buy)}`;
  if (event) return `/evento/${encodeURIComponent(event)}`;
  if (drop) return `/musica/${encodeURIComponent(drop)}`;
  if (disc) return `/disco/${encodeURIComponent(disc)}`;
  if (artist) return `/artista/${encodeURIComponent(artist)}`;
  return TAB_PATHS[tab];
}

/** The screen an address opens; an unknown one opens the map, the main one. /meus-discos and /mapa are from older versions of the app. */
export function parsePath(pathname: string): Route {
  const [, kind, raw] = pathname.split('/');
  let id = '';
  try {
    id = decodeURIComponent(raw ?? '');
  } catch {
    /* a broken address opens the main screen */
  }
  if (id && kind === 'disco') return { tab: 'discs', disc: id };
  if (id && kind === 'artista') return { tab: 'discs', artist: artistKey(id) };
  if (id && kind === 'evento') return { tab: 'map', event: id };
  if (id && kind === 'musica') return { tab: 'map', drop: id };
  if (id && kind === 'comprar') return { tab: 'discs', buy: id };
  if (id && kind === 'pedido') return { tab: 'account', order: id };
  // The QR code of each CD opens /resgatar?codigo=…
  if (kind === 'resgatar' || kind === 'escanear') return { tab: 'cd' };
  if (['discos', 'meus-discos', 'disco', 'artista', 'comprar'].includes(kind)) return { tab: 'discs' };
  if (kind === 'perfil') return { tab: 'account' };
  if (kind === 'vendas') return { tab: 'sales' };
  if (kind === 'vender') return { tab: 'hand' };
  if (kind === 'para-os-fas') return { tab: 'fans' };
  if (kind === 'privacidade') return { tab: 'privacy' };
  if (kind === 'termos') return { tab: 'terms' };
  return { tab: 'map' };
}

/** A disc's address: its slug, or its id when another disc has the same one. */
export function discSlug<T extends { id: string; slug: string }>(disc: T, all: T[]): string {
  const free = disc.slug && !all.some((d) => d.id !== disc.id && (d.slug === disc.slug || d.id === disc.slug));
  return free ? disc.slug : disc.id;
}

export function findDisc<T extends { id: string; slug: string }>(address: string, all: T[]): T | undefined {
  return all.find((d) => discSlug(d, all) === address) ?? all.find((d) => d.id === address);
}
