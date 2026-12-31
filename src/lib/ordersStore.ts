import { MAX_ORDERS_PER_DISC, buildHandSale, buildOrder, isHandSale, regionSales, whyNotForSale, type NotForSale, type Order, type OrderForm, type RegionSales, type Stock } from '../utils/orders';
import { parseCode } from '../utils/cdCodes';
import { findCode, handToArtist, listOwned, redeemCode, setLocalSale, undoRedeem, type CdCopyCode, type RedeemResult } from './cdStore';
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

/** More CDs came from the factory: the stock grows, and the paid orders that waited for them can be delivered. */
export async function addMade(projectId: string, count: number): Promise<void> {
  const saved = (await listStock()).find((s) => s.projectId === projectId);
  if (!saved) throw new Error('no-stock');
  await saveStock({ ...saved, available: saved.available + count, updatedAt: Date.now() });
}

/** Copies that go to the artist leave the stock, and the ones that come back return to it: Códigos and Estoque never disagree. Beyond what TN1 has free, they went from the factory straight to the artist (`direct`), and what is paid for stays for who paid. */
export async function moveCopies(projectId: string, copies: CdCopyCode[], toArtist: boolean): Promise<{ moved: number; direct: number }> {
  const moving = copies.filter((c) => !c.redeemedAt && !c.saleId && Boolean(c.withArtist) !== toArtist);
  const saved = (await listStock()).find((s) => s.projectId === projectId);
  const left = toArtist ? Math.min(moving.length, Math.max(0, saved?.available ?? 0)) : 0;
  const by = toArtist ? -left : moving.length;
  await handToArtist(moving, toArtist);
  try {
    if (saved && by) await saveStock({ ...saved, available: saved.available + by, updatedAt: Date.now() });
  } catch (err) {
    await handToArtist(moving, !toArtist);
    throw err;
  }
  return { moved: moving.length, direct: toArtist ? moving.length - left : 0 };
}

export async function createOrder(projectId: string, form: OrderForm): Promise<Order> {
  if (cloud) {
    const uid = await ensureSignedIn();
    if (!uid) throw new Error('signed-out');
    return cloudCreateOrder(cloud, uid, projectId, form);
  }
  const mine = read<Order>(ORDERS).filter((o) => o.projectId === projectId && o.buyerUid === LOCAL_UID);
  const waiting = mine.find((o) => o.status === 'waiting');
  if (waiting) return waiting;
  const stock = read<Stock>(STOCK).find((s) => s.projectId === projectId);
  if (!stock || stock.available < 1) throw new Error('sold-out');
  if (mine.length >= MAX_ORDERS_PER_DISC) throw new Error('too-many');
  const order = buildOrder(stock, LOCAL_UID, mine.length + 1, form);
  write(ORDERS, [order, ...read<Order>(ORDERS)]);
  return order;
}

/** Sells the copy of this code, if this person may sell it. `fromShop`: the team also sells the ones TN1 holds (only the demo, for now). */
export async function createHandSale(scanned: string, projectIds: string[], fromShop = false): Promise<Order | NotForSale> {
  const code = parseCode(scanned);
  if (!code) return 'formato';
  const copy = await findCode(code);
  const stock = (await listStock()).find((s) => s.projectId === copy?.projectId);
  const no = whyNotForSale(copy, stock, projectIds, fromShop && !cloud);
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

/**
 * The code someone typed to have the disc. A copy that was already paid for opens at once; any other is
 * looked for in the stock and gives back the sale to pay, and its Pix is what opens the disc.
 * Only the demo sells here: with the database on, it is the same redeem as before.
 */
export async function activateCode(input: string): Promise<RedeemResult | { sale: Order }> {
  const code = parseCode(input);
  const copy = !cloud && code ? await findCode(code) : null;
  if (!copy || copy.saleId || copy.redeemedAt || (await listOwned()).some((cd) => cd.projectId === copy.projectId)) return redeemCode(input);
  const orders = read<Order>(ORDERS).filter((o) => o.buyerUid === LOCAL_UID && o.projectId === copy.projectId);
  // Bought in the shop by this account: it came with this code, and nobody pays twice
  const bought = orders.find((o) => !isHandSale(o) && !o.code && (o.status === 'paid' || o.status === 'delivered'));
  if (bought && !copy.withArtist) {
    const opened = await redeemCode(input);
    // Whoever types the code has the CD: the order is delivered, even if nobody marked it
    if (opened.ok) change(bought.id, { code: copy.code, copy: copy.copy, ...(bought.status === 'paid' ? { status: 'delivered' as const, deliveredAt: Date.now() } : {}) });
    return opened;
  }
  const waiting = orders.find((o) => o.code === copy.code && o.status === 'waiting');
  if (waiting) return { sale: waiting };
  const stock = read<Stock>(STOCK).find((s) => s.projectId === copy.projectId);
  const no = whyNotForSale(copy, stock, [copy.projectId], true);
  if (no) return { ok: false, reason: no === 'sem_preco' || no === 'fora_estoque' ? no : 'falha' };
  const { sellerUid: _nobody, ...sale } = buildHandSale(stock!, LOCAL_UID, copy);
  const mine: Order = { ...sale, buyerUid: LOCAL_UID };
  write(ORDERS, [mine, ...read<Order>(ORDERS)]);
  return { sale: mine };
}

/** Only the demo: pretends that the bank told the app about the Pix. The part of the artist goes at the same moment. */
export async function pretendPixArrived(order: Order): Promise<void> {
  if (cloud) throw new Error('demo-only');
  const at = Date.now();
  const copy = isHandSale(order) ? await findCode(order.code!) : null;
  if (copy?.saleId || copy?.redeemedAt) throw new Error('taken');
  if (copy) await setLocalSale(copy.code, order.id);
  change(order.id, {
    informedAt: at,
    paidAt: at,
    artistPaidAt: at,
    ...(isHandSale(order) ? { status: 'delivered', deliveredAt: at } : { status: 'paid' }),
  });
  // The ones with the artist already left the stock
  if (!copy?.withArtist) addToStock(order.projectId, -1);
}

/** The artist saw the receipt and gave the CD: its QR code opens from now on. */
export async function handOver(sale: Order): Promise<void> {
  if (cloud) return cloudHandOver(cloud, sale);
  await setLocalSale(sale.code!, sale.id);
  change(sale.id, { informedAt: Date.now() });
}

/** What this account sold in person. */
export async function listHandSales(): Promise<Order[]> {
  if (!cloud) return read<Order>(ORDERS).filter((o) => o.sellerUid === LOCAL_UID);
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
  if (!cloud) return read<Order>(ORDERS).filter((o) => o.buyerUid === LOCAL_UID);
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

/** The money goes back before the delivery or, after it, only when the CD came back as it went. */
export async function refund(order: Order): Promise<void> {
  if (cloud) return cloudRefund(cloud, order);
  const copy = order.code ? await findCode(order.code) : null;
  if (copy) {
    // The code is free again for who gets this CD next, and the disc leaves the library
    if (copy.redeemedAt) await undoRedeem(copy.code);
    await setLocalSale(copy.code, undefined);
  }
  change(order.id, { status: 'refunded', closedAt: Date.now() });
  // The artist's copy goes back to the artist by the code; any other, to the stock
  if (!copy?.withArtist) addToStock(order.projectId, 1);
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
