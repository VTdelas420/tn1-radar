import type { CdCopyCode } from '../lib/cdStore';
import { DELIVERY, type DeliveryId } from '../config/sales';

export type OrderStatus = 'waiting' | 'paid' | 'delivered' | 'cancelled' | 'refunded';

/** One CD bought by one person. The price and its division are copied from the stock when it is made. */
export interface Order {
  /** `<disc>_<account>_<n>`: the database only takes the next one once the one before is closed */
  id: string;
  n: number;
  /** Short code the person and the team talk about; it also goes inside the Pix */
  number: string;
  /** Empty in a sale made in person: nothing is kept about who bought it */
  buyerUid: string;
  /** The account that sold it in person */
  sellerUid?: string;
  /** The copy sold in person: the sale unlocks its QR code */
  code?: string;
  copy?: number;
  projectId: string;
  projectTitle: string;
  artistName: string;
  priceBrl: number;
  artistBrl: number;
  tn1Brl: number;
  buyerName: string;
  /** With area code, only digits */
  phone: string;
  delivery: DeliveryId | 'maos';
  /** "Ceilândia, DF": also counted, without the person, for the artist to know where the CDs go. Not asked in person. */
  region?: string;
  /** The address of the delivery, or the pickup point */
  place: string;
  status: OrderStatus;
  createdAt: number;
  /** The person said they paid; the team still has to see the money in the account */
  informedAt?: number;
  paidAt?: number;
  deliveredAt?: number;
  /** Cancelled or refunded */
  closedAt?: number;
  /** The team passed the artist's part on */
  artistPaidAt?: number;
}

/** CDs of a disc ready to sell. Only the team changes it. */
export interface Stock {
  projectId: string;
  projectTitle: string;
  artistName: string;
  priceBrl: number;
  artistBrl: number;
  tn1Brl: number;
  /** Below zero: that many were paid for and are still to be made (only when nobody checks the Pix) */
  available: number;
  updatedAt: number;
}

/** What the person fills in */
export type OrderForm = Pick<Order, 'buyerName' | 'phone' | 'place'> & { delivery: DeliveryId; region: string };

/** Orders of the same disc by the same account, at most */
export const MAX_ORDERS_PER_DISC = 9;

export const orderId = (projectId: string, uid: string, n: number): string => `${projectId}_${uid}_${n}`;

/** No 0, 1, I, L or O, as in the CD codes */
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const newOrderNumber = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(8)), (v) => LETTERS[v % LETTERS.length]).join('');

export function buildOrder(stock: Stock, uid: string, n: number, form: OrderForm): Order {
  const { projectId, projectTitle, artistName, priceBrl, artistBrl, tn1Brl } = stock;
  return {
    id: orderId(projectId, uid, n),
    n,
    number: newOrderNumber(),
    buyerUid: uid,
    projectId,
    projectTitle,
    artistName,
    priceBrl,
    artistBrl,
    tn1Brl,
    ...form,
    status: 'waiting',
    createdAt: Date.now(),
  };
}

/** What the seller reads when a scanned copy cannot be sold. */
export const NOT_FOR_SALE = {
  formato: 'Esse código não está completo. São 12 letras e números.',
  nao_existe: 'Não encontramos esse código. Confira se é o do CD.',
  outro_artista: 'Este CD não é dos seus discos.',
  nao_liberado: 'Este CD não está na sua lista para vender. Fale com a equipe da TN1.',
  vendido: 'Este CD já foi vendido pelo app.',
  sem_preco: 'A equipe ainda não pôs o preço deste disco.',
  fora_estoque: 'Este disco está com zero no estoque. Confira a contagem em Estoque.',
} as const;
export type NotForSale = keyof typeof NOT_FOR_SALE;

export type SoldCopy = Pick<CdCopyCode, 'code' | 'copy' | 'projectId' | 'withArtist' | 'saleId' | 'redeemedAt'>;

/** Why this copy cannot be sold in person by who sells `projectIds`; null when it can. `fromShop`: the ones TN1 holds may be sold too, while the stock has any. */
export function whyNotForSale(copy: SoldCopy | null, stock: Stock | undefined, projectIds: string[], fromShop = false): NotForSale | null {
  if (!copy) return 'nao_existe';
  if (!projectIds.includes(copy.projectId)) return 'outro_artista';
  if (copy.redeemedAt || copy.saleId) return 'vendido';
  if (!copy.withArtist && !fromShop) return 'nao_liberado';
  if (!stock) return 'sem_preco';
  return copy.withArtist || stock.available > 0 ? null : 'fora_estoque';
}

/** One copy sold in person by the artist. */
export function buildHandSale(stock: Stock, sellerUid: string, { code, copy }: Pick<SoldCopy, 'code' | 'copy'>): Order {
  const { projectId, projectTitle, artistName, priceBrl, artistBrl, tn1Brl } = stock;
  const number = newOrderNumber();
  return {
    id: `mao_${sellerUid}_${number}`,
    n: 0,
    number,
    buyerUid: '',
    sellerUid,
    code,
    copy,
    projectId,
    projectTitle,
    artistName,
    priceBrl,
    artistBrl,
    tn1Brl,
    buyerName: '',
    phone: '',
    delivery: 'maos',
    place: '',
    status: 'waiting',
    createdAt: Date.now(),
  };
}

export const isHandSale = (o: Pick<Order, 'delivery'>): boolean => o.delivery === 'maos';

export const isClosed = (status: OrderStatus): boolean => status === 'delivered' || status === 'cancelled' || status === 'refunded';

export const STATUS_TEXT: Record<OrderStatus, string> = {
  waiting: 'Esperando o Pix',
  paid: 'Pago, falta entregar',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
  refunded: 'Dinheiro devolvido',
};

/** Where an order is, in the words everyone sees. */
export function statusText(o: Pick<Order, 'status' | 'informedAt'> & { delivery?: Order['delivery'] }): string {
  if (o.status !== 'waiting' || !o.informedAt) return STATUS_TEXT[o.status];
  return o.delivery === 'maos' ? 'Entregue, conferindo o Pix' : 'Conferindo o Pix';
}

/** The person's order of this disc that still leads to a CD to open: from the Pix to the CD already in their hands. */
export const boughtOrder = (orders: Order[], projectId: string): Order | undefined =>
  orders
    .filter((o) => o.projectId === projectId && !isHandSale(o) && o.status !== 'cancelled' && o.status !== 'refunded')
    .sort((a, b) => b.createdAt - a.createdAt)[0];

/** Orders of a CD through the app that TN1 still has to deliver. */
const isOpenOrder = (o: Order): boolean => !isHandSale(o) && !isClosed(o.status);

export interface DiscCount {
  /** Finished CDs in TN1's hands, the paid ones that were not delivered among them */
  here: number;
  /** Paid and not delivered */
  paid: number;
  /** With the artist, not sold yet */
  withArtist: number;
  ordered: number;
  /** Ordered beyond the finished ones */
  toMake: number;
}

/** Where the CDs of a disc are. The stock is only what nobody paid for yet. */
export function discCount(projectId: string, stock: Stock | undefined, orders: Order[], copies: Pick<CdCopyCode, 'projectId' | 'withArtist' | 'saleId' | 'redeemedAt'>[]): DiscCount {
  const open = orders.filter((o) => o.projectId === projectId && isOpenOrder(o));
  const paid = open.filter((o) => o.status === 'paid').length;
  const free = stock?.available ?? 0;
  return {
    here: free + paid,
    paid,
    withArtist: copies.filter((c) => c.projectId === projectId && c.withArtist && !c.saleId && !c.redeemedAt).length,
    ordered: open.length,
    toMake: Math.max(0, open.length - paid - free),
  };
}

export interface FreeCodes {
  /** Not used, not sold in person and not with the artist */
  free: number;
  /** Of these, the ones with a finished CD at TN1 */
  here: number;
  /** Went to who bought in the app, who did not use the code yet */
  delivered: number;
  /** No CD made for them yet */
  noCd: number;
  /** CDs at TN1 with no code left for them */
  noCode: number;
}

/** What the free codes of a disc are, against the CDs TN1 counts. Nobody notes which code goes in which CD, so only the totals are known. */
export function freeCodes(projectId: string, here: number, orders: Order[], codes: Pick<CdCopyCode, 'withArtist' | 'saleId' | 'redeemedAt'>[]): FreeCodes {
  const free = codes.filter((c) => !c.withArtist && !c.saleId && !c.redeemedAt).length;
  const usedByBuyers = codes.filter((c) => c.redeemedAt && !c.saleId).length;
  const sent = orders.filter((o) => o.projectId === projectId && o.status === 'delivered' && !isHandSale(o)).length;
  const withCd = Math.min(free, Math.max(0, here));
  const delivered = Math.min(free - withCd, Math.max(0, sent - usedByBuyers));
  return { free, here: withCd, delivered, noCd: free - withCd - delivered, noCode: Math.max(0, here - free) };
}

/** The open orders that already have a finished CD: the paid ones, then who says they paid, then who asked first. */
export function readyOrders(orders: Order[], stock: Stock[]): Set<string> {
  const free = new Map(stock.map((s) => [s.projectId, s.available]));
  const ready = new Set<string>();
  const waiting = orders.filter((o) => isOpenOrder(o) && o.status === 'waiting');
  const paid = orders.filter((o) => isOpenOrder(o) && o.status === 'paid').sort((a, b) => a.createdAt - b.createdAt);
  for (const id of new Set(paid.map((o) => o.projectId))) {
    const ofDisc = paid.filter((o) => o.projectId === id);
    ofDisc.slice(0, ofDisc.length + Math.min(0, free.get(id) ?? 0)).forEach((o) => ready.add(o.id));
  }
  for (const o of waiting.sort((a, b) => Number(!a.informedAt) - Number(!b.informedAt) || a.createdAt - b.createdAt)) {
    const left = free.get(o.projectId) ?? 0;
    if (left < 1) continue;
    ready.add(o.id);
    free.set(o.projectId, left - 1);
  }
  return ready;
}

export const deliveryLabel = (id: Order['delivery']): string => DELIVERY.find((d) => d.id === id)?.label ?? 'Em mãos';

/** "(61) 99999-9999", "+55 61…" → "61999999999"; null when it is not a Brazilian number with area code. */
export function cleanPhone(text: string): string | null {
  const digits = text.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return /^[1-9]\d{9,10}$/.test(digits) ? digits : null;
}

export const formatPhone = (digits: string): string => digits.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');

/** What is wrong with the form, or null. */
export function formError({ buyerName, phone, delivery, region, place }: OrderForm): string | null {
  if (buyerName.trim().length < 2) return 'Escreva seu nome.';
  if (!cleanPhone(phone)) return 'Confira o WhatsApp, com o DDD.';
  if (!region) return 'Escolha sua cidade.';
  if (place.trim().length < 2) return delivery === 'retirada' ? 'Escolha o ponto de retirada.' : 'Escreva o endereço de entrega.';
  return null;
}

export interface RegionSales {
  region: string;
  count: number;
}

/** Where the CDs went, most first: only for the artist, to choose where to play. */
export const regionSales = (counts: Record<string, number>): RegionSales[] =>
  Object.entries(counts)
    .map(([region, count]) => ({ region, count }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region));

/** Artists' parts still to pass on: only of CDs already handed over. */
export function artistPayouts(orders: Order[]): { artistName: string; totalBrl: number; orders: Order[] }[] {
  const due = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.status !== 'delivered' || o.artistPaidAt) continue;
    due.set(o.artistName, [...(due.get(o.artistName) ?? []), o]);
  }
  return [...due].map(([artistName, list]) => ({
    artistName,
    totalBrl: list.reduce((sum, o) => sum + Math.round(o.artistBrl * 100), 0) / 100,
    orders: list,
  }));
}
