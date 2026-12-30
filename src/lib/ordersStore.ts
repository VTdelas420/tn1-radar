import { MAX_ORDERS_PER_DISC, buildHandSale, buildOrder, isHandSale, regionSales, whyNotForSale, type NotForSale, type Order, type OrderForm, type RegionSales, type Stock } from '../utils/orders';
import { parseCode } from '../utils/cdCodes';
import { findCode, setLocalSale } from './cdStore';
import { db as cloud, ensureSignedIn } from './firebase';
import {
  cloudCancelOrder,
  cloudConfirmPaid,
  cloudCreateHandSale,
  cloudCreateOrder,
  cloudHandOver,
  cloudInformPaid,
  cloudListAllOrders,
  cloudListHandSales,
  cloudListMyOrders,
  cloudListStock,
  cloudMarkArtistPaid,
  cloudMarkDelivered,
  cloudRefund,
  cloudRegionSales,
  cloudSaveStock,
  cloudWatchOrder,
} from './ordersCloud';

/**
 * Orders and stock. With the database on, everything goes there (ordersCloud.ts). Without it
 * (demo), it stays in this browser, only to try the screens: nobody receives those orders.
 */
const ORDERS = 'tn1.pedidos';
const STOCK = 'tn1.estoque';
const LOCAL_UID = 'demo';

const read = <T>(key: string): T[] => JSON.parse(localStorage.getItem(key) ?? '[]') as T[];
const write = (key: string, list: unknown[]) => localStorage.setItem(key, JSON.stringify(list));
const change = (id: string, fields: Partial<Order>) =>
  write(ORDERS, read<Order>(ORDERS).map((o) => (o.id === id ? { ...o, ...fields } : o)));
const addToStock = (projectId: string, by: number) =>
  write(STOCK, read<Stock>(STOCK).map((s) => (s.projectId === projectId ? { ...s, available: s.available + by } : s)));

export async function listStock(): Promise<Stock[]> {
  return cloud ? cloudListStock(cloud) : read<Stock>(STOCK);
}

export async function saveStock(stock: Stock): Promise<void> {
  if (cloud) return cloudSaveStock(cloud, stock);
  write(STOCK, [...read<Stock>(STOCK).filter((s) => s.projectId !== stock.projectId), stock]);
}

export async function createOrder(projectId: string, form: OrderForm): Promise<Order> {
  if (cloud) {
    const uid = await ensureSignedIn();
    if (!uid) throw new Error('signed-out');
    return cloudCreateOrder(cloud, uid, projectId, form);
  }
  const mine = read<Order>(ORDERS).filter((o) => o.projectId === projectId && !isHandSale(o));
  const waiting = mine.find((o) => o.status === 'waiting');
  if (waiting) return waiting;
  const stock = read<Stock>(STOCK).find((s) => s.projectId === projectId);
  if (!stock || stock.available < 1) throw new Error('sold-out');
  if (mine.length >= MAX_ORDERS_PER_DISC) throw new Error('too-many');
  const order = buildOrder(stock, LOCAL_UID, mine.length + 1, form);
  write(ORDERS, [order, ...read<Order>(ORDERS)]);
  return order;
}

/** Sells the copy that was scanned (its code or QR link), if this person may sell it. */
export async function createHandSale(scanned: string, projectIds: string[]): Promise<Order | NotForSale> {
  const code = parseCode(scanned);
  if (!code) return 'formato';
  const copy = await findCode(code);
  const stock = (await listStock()).find((s) => s.projectId === copy?.projectId);
  const no = whyNotForSale(copy, stock, projectIds);
  if (no) return no;
  if (cloud) {
    const uid = await ensureSignedIn();
    if (!uid) throw new Error('signed-out');
    return cloudCreateHandSale(cloud, uid, copy!);
  }
  const sale = buildHandSale(stock!, LOCAL_UID, copy!);
  write(ORDERS, [sale, ...read<Order>(ORDERS)]);
  return sale;
}

/** The artist saw the receipt and gave the CD: its QR code opens from now on. */
export async function handOver(sale: Order): Promise<void> {
  if (cloud) return cloudHandOver(cloud, sale);
  await setLocalSale(sale.code!, sale.id);
  change(sale.id, { informedAt: Date.now() });
}

/** What this account sold in person. */
export async function listHandSales(): Promise<Order[]> {
  if (!cloud) return read<Order>(ORDERS).filter(isHandSale);
  const uid = await ensureSignedIn();
  return uid ? cloudListHandSales(cloud, uid) : [];
}

/** The person's order of this disc still waiting for the Pix, if any. */
export async function findWaitingOrder(projectId: string): Promise<Order | undefined> {
  return (await listMyOrders()).find((o) => o.projectId === projectId && o.status === 'waiting');
}

export function watchOrder(id: string, onChange: (order: Order | null) => void): () => void {
  if (cloud) return cloudWatchOrder(cloud, id, onChange);
  onChange(read<Order>(ORDERS).find((o) => o.id === id) ?? null);
  return () => {};
}

export async function listMyOrders(): Promise<Order[]> {
  if (!cloud) return read<Order>(ORDERS).filter((o) => !isHandSale(o));
  const uid = await ensureSignedIn();
  return uid ? cloudListMyOrders(cloud, uid) : [];
}

export async function listAllOrders(): Promise<Order[]> {
  return cloud ? cloudListAllOrders(cloud) : read<Order>(ORDERS);
}

export async function informPaid(order: Order): Promise<void> {
  if (cloud) return cloudInformPaid(cloud, order.id);
  change(order.id, { informedAt: Date.now() });
}

export async function cancelOrder(order: Order): Promise<void> {
  if (cloud) return cloudCancelOrder(cloud, order);
  if (order.code) await setLocalSale(order.code, undefined);
  change(order.id, { status: 'cancelled', closedAt: Date.now() });
}

export async function confirmPaid(order: Order): Promise<void> {
  if (cloud) return cloudConfirmPaid(cloud, order);
  const at = Date.now();
  if (isHandSale(order)) return change(order.id, { status: 'delivered', paidAt: at, deliveredAt: at });
  if (!read<Stock>(STOCK).some((s) => s.projectId === order.projectId && s.available > 0)) throw new Error('sold-out');
  change(order.id, { status: 'paid', paidAt: at });
  addToStock(order.projectId, -1);
}

export async function markDelivered(order: Order): Promise<void> {
  if (cloud) return cloudMarkDelivered(cloud, order);
  change(order.id, { status: 'delivered', deliveredAt: Date.now() });
}

export async function refund(order: Order): Promise<void> {
  if (cloud) return cloudRefund(cloud, order);
  if (order.code) await setLocalSale(order.code, undefined);
  change(order.id, { status: 'refunded', closedAt: Date.now() });
  if (order.status === 'paid') addToStock(order.projectId, 1);
}

/** CDs of this artist sold in the app, by region. What is sold in person keeps nothing about who bought it. */
export async function listRegionSales(artistName: string): Promise<RegionSales[]> {
  if (cloud) return cloudRegionSales(cloud, artistName);
  const counts: Record<string, number> = {};
  for (const o of read<Order>(ORDERS))
    if (o.artistName === artistName && o.region && (o.status === 'paid' || o.status === 'delivered')) counts[o.region] = (counts[o.region] ?? 0) + 1;
  return regionSales(counts);
}

export async function markArtistPaid(orders: Order[]): Promise<void> {
  if (cloud) return cloudMarkArtistPaid(cloud, orders);
  orders.forEach((o) => change(o.id, { artistPaidAt: Date.now() }));
}
