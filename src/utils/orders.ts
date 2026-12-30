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
} as const;
export type NotForSale = keyof typeof NOT_FOR_SALE;

export type SoldCopy = Pick<CdCopyCode, 'code' | 'copy' | 'projectId' | 'withArtist' | 'saleId' | 'redeemedAt'>;

/** Why this copy cannot be sold in person by who sells `projectIds`; null when it can. */
export function whyNotForSale(copy: SoldCopy | null, stock: Stock | undefined, projectIds: string[]): NotForSale | null {
  if (!copy) return 'nao_existe';
  if (!projectIds.includes(copy.projectId)) return 'outro_artista';
  if (copy.redeemedAt || copy.saleId) return 'vendido';
  if (!copy.withArtist) return 'nao_liberado';
  return stock ? null : 'sem_preco';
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

export const deliveryLabel = (id: Order['delivery']): string => DELIVERY.find((d) => d.id === id)?.label ?? 'Em mãos';

/** "(61) 99999-9999", "+55 61…" → "61999999999"; null when it is not a Brazilian number with area code. */
export function cleanPhone(text: string): string | null {
  const digits = text.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return /^[1-9]\d{9,10}$/.test(digits) ? digits : null;
}

export const formatPhone = (digits: string): string => digits.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');

/** What is wrong with the form, or null. */
export function formError({ buyerName, phone, region, place }: OrderForm): string | null {
  if (buyerName.trim().length < 2) return 'Escreva seu nome.';
  if (!cleanPhone(phone)) return 'Confira o WhatsApp, com o DDD.';
  if (!region) return 'Escolha sua cidade.';
  if (place.trim().length < 2) return 'Diga onde fica bom para você receber.';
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
