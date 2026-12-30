import assert from 'node:assert/strict';
import test from 'node:test';
import { isSellerComplete, SELLER } from '../config/sales';
import { whyNotForSale, artistPayouts, buildHandSale, buildOrder, cleanPhone, formError, newOrderNumber, regionSales, statusText, type Order, type Stock } from './orders';
import { buildPixPayload } from './pix';

const stock: Stock = {
  projectId: 'd', projectTitle: 'Disco', artistName: 'Ana', priceBrl: 25, artistBrl: 20, tn1Brl: 5, available: 3, updatedAt: 1,
};
const form = { buyerName: 'Bia', phone: '61999998888', delivery: 'uber', region: 'Ceilândia, DF', place: 'QNM 1' } as const;
const order = (more: Partial<Order> = {}): Order => ({ ...buildOrder(stock, 'u', 1, form), ...more });

test('an order keeps the price and its division, and waits for the Pix', () => {
  const o = order();
  assert.equal(o.id, 'd_u_1');
  assert.deepEqual([o.priceBrl, o.artistBrl, o.tn1Brl, o.status], [25, 20, 5, 'waiting']);
});

test('the order number fits inside the Pix', () => {
  const number = newOrderNumber();
  assert.match(number, /^[2-9A-HJKMNP-Z]{8}$/);
  assert.ok(buildPixPayload({ key: 'k@x.com', name: 'TN1', city: 'Brasilia', amount: 25, txid: `TN1${number}` }).includes(`0511TN1${number}`));
});

test('phones are kept as digits with area code', () => {
  assert.equal(cleanPhone('(61) 99999-8888'), '61999998888');
  assert.equal(cleanPhone('+55 61 99999-8888'), '61999998888');
  assert.equal(cleanPhone('55 99999-8888'), '55999998888'); // area code 55 is in Rio Grande do Sul
  assert.equal(cleanPhone('99999-8888'), null);
});

test('the form says what is missing', () => {
  assert.equal(formError(form), null);
  assert.match(formError({ ...form, phone: '123' })!, /WhatsApp/);
  assert.match(formError({ ...form, region: '' })!, /cidade/);
  assert.match(formError({ ...form, place: ' ' })!, /onde/);
});

test('the artist sees where the CDs went, most first, without what was given back', () => {
  assert.deepEqual(regionSales({ 'Gama, DF': 1, 'Ceilândia, DF': 3, 'Guará, DF': 0 }), [
    { region: 'Ceilândia, DF', count: 3 },
    { region: 'Gama, DF', count: 1 },
  ]);
});

test('artists are paid for CDs handed over, once', () => {
  const due = artistPayouts([
    order({ status: 'delivered' }),
    order({ status: 'delivered' }),
    order({ status: 'delivered', artistPaidAt: 1 }),
    order({ status: 'paid' }),
    order({ status: 'refunded' }),
    order({ status: 'delivered', artistName: 'Caio' }),
  ]);
  assert.deepEqual(due.map((d) => [d.artistName, d.totalBrl]), [['Ana', 40], ['Caio', 20]]);
});

test('the buyer sees that the Pix is being checked', () => {
  assert.equal(statusText({ status: 'waiting' }), 'Esperando o Pix');
  assert.equal(statusText({ status: 'waiting', informedAt: 1 }), 'Conferindo o Pix');
});

const copy = { code: 'ABCDEFGHJKMN', copy: 12, projectId: stock.projectId, withArtist: true };

test('only a copy the team handed to this artist, not sold yet, can be sold in person', () => {
  const mine = [stock.projectId];
  assert.equal(whyNotForSale(copy, stock, mine), null);
  assert.equal(whyNotForSale(null, stock, mine), 'nao_existe');
  assert.equal(whyNotForSale(copy, stock, ['outro']), 'outro_artista');
  assert.equal(whyNotForSale({ ...copy, withArtist: undefined }, stock, mine), 'nao_liberado');
  assert.equal(whyNotForSale({ ...copy, saleId: 'x' }, stock, mine), 'vendido');
  assert.equal(whyNotForSale({ ...copy, redeemedAt: 1 }, stock, mine), 'vendido');
  assert.equal(whyNotForSale(copy, undefined, mine), 'sem_preco');
});

test('a sale in person is divided the same way and keeps nothing about the buyer', () => {
  const sale = buildHandSale(stock, 'artista', copy);
  assert.deepEqual([sale.artistBrl, sale.tn1Brl, sale.buyerUid, sale.buyerName, sale.phone], [20, 5, '', '', '']);
  assert.equal(statusText({ ...sale, informedAt: 1 }), 'Entregue, conferindo o Pix');
});

test('sales need every detail of the seller', () => {
  const full = { ...SELLER, pixKey: 'k', pixName: 'n', pixCity: 'c', legalName: 'l', document: 'd', address: 'a', email: 'e', whatsapp: 'w', deliveryDays: 7 };
  assert.equal(isSellerComplete(full), true);
  assert.equal(isSellerComplete({ ...full, document: '' }), false);
  assert.equal(isSellerComplete({ ...full, deliveryDays: 0 }), false);
});
