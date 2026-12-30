/**
 * Checks orders, stock and account deletion against the emulators and the real security rules
 * (start them first with `npm run emulators`), using throwaway accounts.
 */
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import {
  cloudCancelOrder,
  cloudConfirmPaid,
  cloudCreateOrder,
  cloudDeleteAccountData,
  cloudInformPaid,
  cloudListAllOrders,
  cloudListMyOrders,
  cloudListStock,
  cloudMarkArtistPaid,
  cloudMarkDelivered,
  cloudRefund,
  cloudSaveStock,
} from '../src/lib/ordersCloud';
import { buildOrder, type Order, type Stock } from '../src/utils/orders';
import { account, check, client, finish, makeAdmin, refused, run } from './emulator-clients';

const [team, ana, bia] = await Promise.all(['equipe', 'ana', 'bia'].map(account));
await makeAdmin(team.uid);
const out = client('fora');
const disc = `disco-${run}`;
const stock: Stock = {
  projectId: disc, projectTitle: 'Teste', artistName: 'Artista', priceBrl: 25, artistBrl: 20, tn1Brl: 5, available: 2, updatedAt: Date.now(),
};
const form = { buyerName: 'Ana', phone: '61999998888', delivery: 'uber', region: 'Ceilândia, DF', place: 'QNM 1' } as const;
const available = async () => (await getDoc(doc(out.db, 'stock', disc))).data()?.available;
const now = async (id: string) => (await getDoc(doc(team.db, 'orders', id))).data() as Order;

check('visitante não mexe no estoque', await refused(cloudSaveStock(ana.db, stock)));
check('sem estoque não há pedido', await cloudCreateOrder(ana.db, ana.uid, disc, form).then(() => false, (e) => e.message === 'sold-out'));
await cloudSaveStock(team.db, stock);
check('a Loja mostra o estoque a quem não entrou', (await cloudListStock(out.db)).some((s) => s.projectId === disc));

const good = buildOrder(stock, ana.uid, 1, form);
const put = (o: object, who = ana) => refused(setDoc(doc(who.db, 'orders', (o as Order).id), o));
check('sem conta não faz pedido', await put(good, out as typeof ana));
check('não dá para mudar o preço', await put({ ...good, priceBrl: 1 }));
check('não dá para mudar a parte do artista', await put({ ...good, artistBrl: 0, tn1Brl: 25 }));
check('não dá para trocar o nome do artista', await put({ ...good, artistName: 'Outra pessoa' }));
check('não dá para criar um pedido já pago', await put({ ...good, status: 'paid' }));
check('não dá para pedir em nome de outra pessoa', await put(good, bia));
check('não dá para pular a ordem dos pedidos', await put({ ...good, n: 2, id: `${disc}_${ana.uid}_2` }));
check('campos a mais são recusados', await put({ ...good, extra: 'x' }));
check('telefone errado é recusado', await put({ ...good, phone: 'abc' }));

const order = await cloudCreateOrder(ana.db, ana.uid, disc, form);
check('o pedido nasce esperando o Pix, com a divisão', order.status === 'waiting' && order.artistBrl === 20 && order.tn1Brl === 5);
check('comprar de novo volta ao mesmo pedido', (await cloudCreateOrder(ana.db, ana.uid, disc, form)).id === order.id);
check('um segundo pedido aberto é recusado', await put({ ...good, n: 2, id: `${disc}_${ana.uid}_2` }));
check('quem comprou vê o pedido', (await cloudListMyOrders(ana.db, ana.uid)).length === 1);
check('outra pessoa não abre o pedido', await refused(getDoc(doc(bia.db, 'orders', order.id))));
check('outra pessoa não lista os pedidos de alguém', await refused(cloudListMyOrders(bia.db, ana.uid)));
check('visitante não lista todos os pedidos', await refused(cloudListAllOrders(bia.db)));
check('sem conta não lista pedidos', await refused(getDocs(collection(out.db, 'orders'))));
check('ninguém confirma o próprio Pix', await refused(updateDoc(doc(ana.db, 'orders', order.id), { status: 'paid', paidAt: 1 })));
check('quem comprou não muda o preço depois', await refused(updateDoc(doc(ana.db, 'orders', order.id), { priceBrl: 1 })));
check('outra pessoa não cancela o pedido', await refused(cloudCancelOrder(bia.db, order)));

await cloudInformPaid(ana.db, order.id);
check('depois do "já paguei" não dá para cancelar sozinho', await refused(cloudCancelOrder(ana.db, order)));
check('conta com Pix em conferência não é apagada', (await cloudDeleteAccountData(ana.db, ana.uid)) === 'open-order');
// Two people of the team tapping at the same time: the database refuses the second
await Promise.allSettled([cloudConfirmPaid(team.db, order), cloudConfirmPaid(team.db, order)]);
check('a equipe confirma, e só um CD sai do estoque', (await now(order.id)).status === 'paid' && (await available()) === 1);
check('a equipe não muda o preço de um pedido', await refused(updateDoc(doc(team.db, 'orders', order.id), { priceBrl: 1 })));
await cloudMarkDelivered(team.db, await now(order.id));
await cloudMarkArtistPaid(team.db, [await now(order.id)]);
check('entregue e repassado ao artista', (await now(order.id)).status === 'delivered' && Boolean((await now(order.id)).artistPaidAt));
check('pedido entregue não volta para pago', await refused(updateDoc(doc(team.db, 'orders', order.id), { status: 'paid' })));

const second = await cloudCreateOrder(ana.db, ana.uid, disc, form);
check('depois de fechado, dá para comprar outra cópia', second.n === 2);
await cloudConfirmPaid(team.db, second);
const biaOrder = await cloudCreateOrder(bia.db, bia.uid, disc, form).then(() => false, (e) => e.message === 'sold-out');
check('acabou o estoque, não há novo pedido', biaOrder && (await available()) === 0);
check('nem escrevendo direto no banco', await put(buildOrder(stock, bia.uid, 1, form), bia));
await cloudRefund(team.db, await now(second.id));
check('devolver antes da entrega devolve o CD ao estoque', (await now(second.id)).status === 'refunded' && (await available()) === 1);

const third = await cloudCreateOrder(ana.db, ana.uid, disc, form);
check('a conta é apagada', (await cloudDeleteAccountData(ana.db, ana.uid)) === 'ok');
const left = await Promise.all([order, second, third].map((o) => now(o.id)));
check('nome, telefone e lugar somem dos pedidos', left.every((o) => o.buyerName === '' && o.phone === '' && o.place === ''));
check('a venda continua na conta da TN1', left[0].priceBrl === 25 && left[0].status === 'delivered' && left[2].status === 'cancelled');
check('ninguém apaga um pedido', await refused(deleteDoc(doc(team.db, 'orders', order.id))));
finish();
