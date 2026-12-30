import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { MAX_ORDERS_PER_DISC, buildHandSale, buildOrder, isClosed, isHandSale, orderId, regionSales, type Order, type OrderForm, type RegionSales, type SoldCopy, type Stock } from '../utils/orders';
import { artistId } from '../types/artistDrops';
import { cloudDeleteProfile } from './artistProfilesCloud';
import type { CdCopyCode } from './cdStore';
import { cloudDeleteDrop, cloudListDrops } from './dropsCloud';

/**
 * Orders and stock in the real database. There is no server: firestore.rules checks the price,
 * the division and each step. Only the buyer and the team read an order; only the team says
 * that the money arrived.
 */
const orderRef = (db: Firestore, id: string) => doc(db, 'orders', id);
const stockRef = (db: Firestore, projectId: string) => doc(db, 'stock', projectId);
const codeRef = (db: Firestore, code: string) => doc(db, 'cdCodes', code);
const regionsRef = (db: Firestore, artistName: string) => doc(db, 'saleRegions', artistId(artistName));
/** One CD more (or less) in the sum of its region. The artist reads only this sum, never the order. */
const regionChange = ({ artistName, region }: Order, by: 1 | -1) => ({ artistName, regions: { [region!]: increment(by) } });
const newestFirst = (a: Order, b: Order) => b.createdAt - a.createdAt;

export async function cloudListStock(db: Firestore): Promise<Stock[]> {
  return (await getDocs(collection(db, 'stock'))).docs.map((d) => d.data() as Stock);
}

export async function cloudSaveStock(db: Firestore, stock: Stock): Promise<void> {
  await setDoc(stockRef(db, stock.projectId), stock);
}

/** Makes the order, or gives back the one of this disc still waiting for the Pix. */
export async function cloudCreateOrder(db: Firestore, uid: string, projectId: string, form: OrderForm): Promise<Order> {
  return runTransaction(db, async (tx) => {
    const stock = (await tx.get(stockRef(db, projectId))).data() as Stock | undefined;
    for (let n = 1; n <= MAX_ORDERS_PER_DISC; n++) {
      const found = (await tx.get(orderRef(db, orderId(projectId, uid, n)))).data() as Order | undefined;
      if (found?.status === 'waiting') return found;
      if (found) continue;
      if (!stock || stock.available < 1) throw new Error('sold-out');
      const order = buildOrder(stock, uid, n, form);
      tx.set(orderRef(db, order.id), order);
      return order;
    }
    throw new Error('too-many');
  });
}

/** One copy sold in person: the rules check that this account sells it and that the team handed it over. */
export async function cloudCreateHandSale(db: Firestore, uid: string, copy: Pick<SoldCopy, 'code' | 'copy' | 'projectId'>): Promise<Order> {
  const stock = (await getDoc(stockRef(db, copy.projectId))).data() as Stock;
  const sale = buildHandSale(stock, uid, copy);
  await setDoc(orderRef(db, sale.id), sale);
  return sale;
}

/** The artist saw the receipt: the sale unlocks the QR code of that copy, both or neither. */
export async function cloudHandOver(db: Firestore, sale: Order): Promise<void> {
  const write = writeBatch(db);
  write.update(orderRef(db, sale.id), { informedAt: Date.now() });
  write.update(codeRef(db, sale.code!), { saleId: sale.id });
  await write.commit();
}

/** The team undoes a sale in person: the copy is locked again, unless someone already opened the disc with it. */
async function undoHandSale(db: Firestore, sale: Order, status: 'cancelled' | 'refunded'): Promise<void> {
  await runTransaction(db, async (tx) => {
    const copy = (await tx.get(codeRef(db, sale.code!))).data() as CdCopyCode | undefined;
    tx.update(orderRef(db, sale.id), { status, closedAt: Date.now() });
    if (copy?.saleId === sale.id && !copy.redeemedAt) tx.update(codeRef(db, sale.code!), { saleId: deleteField() });
  });
}

export async function cloudListHandSales(db: Firestore, uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db, 'orders'), where('sellerUid', '==', uid)));
  return snap.docs.map((d) => d.data() as Order).sort(newestFirst);
}

/** Follows an order while its page is open. `null`: it does not exist or is someone else's. */
export function cloudWatchOrder(db: Firestore, id: string, onChange: (order: Order | null) => void): () => void {
  return onSnapshot(
    orderRef(db, id),
    (snap) => onChange((snap.data() as Order | undefined) ?? null),
    () => onChange(null)
  );
}

export async function cloudListMyOrders(db: Firestore, uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db, 'orders'), where('buyerUid', '==', uid)));
  return snap.docs.map((d) => d.data() as Order).sort(newestFirst);
}

export async function cloudListAllOrders(db: Firestore): Promise<Order[]> {
  return (await getDocs(collection(db, 'orders'))).docs.map((d) => d.data() as Order).sort(newestFirst);
}

export async function cloudInformPaid(db: Firestore, id: string): Promise<void> {
  await updateDoc(orderRef(db, id), { informedAt: Date.now() });
}

export async function cloudCancelOrder(db: Firestore, order: Order): Promise<void> {
  if (isHandSale(order) && order.informedAt) return undoHandSale(db, order, 'cancelled');
  await updateDoc(orderRef(db, order.id), { status: 'cancelled', closedAt: Date.now() });
}

/** The team saw the money: the CD leaves the stock in the same write. One sold in person was never in it. */
export async function cloudConfirmPaid(db: Firestore, order: Order): Promise<void> {
  await runTransaction(db, async (tx) => {
    const now = (await tx.get(orderRef(db, order.id))).data() as Order;
    // Two people of the team tapping together take only one CD out
    if (now.status !== 'waiting') return;
    const at = Date.now();
    if (isHandSale(now)) {
      tx.update(orderRef(db, order.id), { status: 'delivered', paidAt: at, deliveredAt: at });
      return;
    }
    const stock = (await tx.get(stockRef(db, order.projectId))).data() as Stock;
    if (stock.available < 1) throw new Error('sold-out');
    tx.update(orderRef(db, order.id), { status: 'paid', paidAt: at });
    tx.update(stockRef(db, order.projectId), { available: stock.available - 1, updatedAt: at });
    if (now.region) tx.set(regionsRef(db, now.artistName), regionChange(now, 1), { merge: true });
  });
}

export async function cloudMarkDelivered(db: Firestore, order: Order): Promise<void> {
  await updateDoc(orderRef(db, order.id), { status: 'delivered', deliveredAt: Date.now() });
}

/** The money went back. A CD that had not been handed over returns to the stock. */
export async function cloudRefund(db: Firestore, order: Order): Promise<void> {
  if (isHandSale(order)) return undoHandSale(db, order, 'refunded');
  const write = writeBatch(db);
  write.update(orderRef(db, order.id), { status: 'refunded', closedAt: Date.now() });
  if (order.status === 'paid') write.update(stockRef(db, order.projectId), { available: increment(1), updatedAt: Date.now() });
  if (order.region) write.set(regionsRef(db, order.artistName), regionChange(order, -1), { merge: true });
  await write.commit();
}

export async function cloudRegionSales(db: Firestore, artistName: string): Promise<RegionSales[]> {
  return regionSales(((await getDoc(regionsRef(db, artistName))).data()?.regions as Record<string, number> | undefined) ?? {});
}

export async function cloudMarkArtistPaid(db: Firestore, orders: Order[]): Promise<void> {
  const write = writeBatch(db);
  orders.forEach((o) => write.update(orderRef(db, o.id), { artistPaidAt: Date.now() }));
  await write.commit();
}

/**
 * Deletes what an account keeps. Closed orders lose the name, the phone and the place, and stay
 * only as a sale. Refused while a CD is paid for and not delivered. An artist also takes along
 * everything they sent and their profile.
 */
export async function cloudDeleteAccountData(db: Firestore, uid: string, artist?: { email: string; name: string }): Promise<'ok' | 'open-order'> {
  const orders = await cloudListMyOrders(db, uid);
  if (orders.some((o) => o.status === 'paid' || (o.status === 'waiting' && o.informedAt))) return 'open-order';
  for (const o of orders) {
    if (!isClosed(o.status)) await cloudCancelOrder(db, o);
    await updateDoc(orderRef(db, o.id), { buyerName: '', phone: '', place: '' });
  }
  if (artist) {
    for (const drop of await cloudListDrops(db, artist.name, true)) await cloudDeleteDrop(db, drop);
    await cloudDeleteProfile(db, artist.name);
  }
  const kept = await Promise.all(['discs', 'discArtists', 'redeemed'].map((name) => getDocs(collection(db, 'users', uid, name))));
  const profile = await getDoc(doc(db, 'users', uid));
  const write = writeBatch(db);
  kept.forEach((list) => list.docs.forEach((d) => write.delete(d.ref)));
  if (profile.exists()) write.delete(profile.ref);
  await write.commit();
  if (artist) await deleteDoc(doc(db, 'sellers', artist.email));
  return 'ok';
}
