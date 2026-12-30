/**
 * Checks the sales in person against the emulators and the real security rules: only the artist the
 * team linked, only their own discs, always at the stock's price and division.
 */
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { cloudCreatePressing, cloudFindCode, cloudHandToArtist, cloudRedeem } from '../src/lib/cdCloud';
import {
  cloudCancelOrder,
  cloudConfirmPaid,
  cloudCreateHandSale,
  cloudDeleteAccountData,
  cloudHandOver,
  cloudListHandSales,
  cloudListMyOrders,
  cloudMarkArtistPaid,
  cloudRefund,
  cloudSaveStock,
} from '../src/lib/ordersCloud';
import { cloudAddSeller, cloudFindSeller, cloudListSellers, cloudRemoveSeller } from '../src/lib/sellersCloud';
import { buildHandSale, type Order, type Stock } from '../src/utils/orders';
import { account, check, finish, makeAdmin, refused, run, verifyEmail } from './emulator-clients';

const [team, artist, other, unverified] = await Promise.all(['equipe', 'artista', 'outro', 'semverificar'].map(account));
await makeAdmin(team.uid);
await Promise.all([artist, other].map(verifyEmail));
const make = (id: string, artistName: string): Stock => ({
  projectId: `${id}-${run}`, projectTitle: id, artistName, priceBrl: 25, artistBrl: 20, tn1Brl: 5, available: 0, updatedAt: Date.now(),
});
const mine = make('meu', 'Artista');
const theirs = make('alheio', 'Outra pessoa');
await cloudSaveStock(team.db, mine);
await cloudSaveStock(team.db, theirs);
const pressing = (s: Stock) => cloudCreatePressing(team.db, { id: s.projectId, title: s.projectTitle, artistName: s.artistName }, 4);
const [c1, c2, c3, atTn1] = await pressing(mine);
const [alien] = await pressing(theirs);
await cloudHandToArtist(team.db, [c1, c2, c3, alien], true);
const code = async (c: { code: string }) => (await cloudFindCode(team.db, c.code))!;
const now = async (id: string) => (await getDoc(doc(team.db, 'orders', id))).data() as Order;
const sell = (who: typeof artist, copy: typeof c1) => cloudCreateHandSale(who.db, who.uid, copy);
const put = (o: object, who = artist) => refused(setDoc(doc(who.db, 'orders', (o as Order).id), o));

check('antes de liberado, o artista não vende', await refused(sell(artist, c1)));
check('ninguém libera a si mesmo', await refused(cloudAddSeller(artist.db, artist.email, 'Artista')));
await cloudAddSeller(team.db, artist.email, 'Artista');
await cloudAddSeller(team.db, unverified.email, 'Artista');
check('o artista vê a própria liberação', (await cloudFindSeller(artist.db, artist.email))?.artistName === 'Artista');
check('outra pessoa não vê o e-mail do artista', await refused(cloudFindSeller(other.db, artist.email)));
check('só a equipe lista quem vende', (await refused(cloudListSellers(artist.db))) && (await cloudListSellers(team.db)).length >= 2);
check('o artista não troca o nome para vender outro disco', await refused(cloudAddSeller(artist.db, artist.email, 'Outra pessoa')));

check('não vende o disco de outro artista', await refused(sell(artist, alien)));
check('conta não liberada não vende', await refused(sell(other, c1)));
check('e-mail sem confirmação não vende', await refused(sell(unverified, c1)));
check('não vende a cópia que está com a TN1', await refused(sell(artist, atTn1)));
check('o artista não marca cópias como suas', await refused(cloudHandToArtist(artist.db, [atTn1], true)));
check('o artista não destrava a cópia por fora', await refused(updateDoc(doc(artist.db, 'cdCodes', c1.code), { withArtist: false })));
const outside = await cloudRedeem(other.db, other.uid, c1.code);
check('CD vendido por fora não abre o disco', !outside.ok && outside.reason === 'travado');
check('nem escrevendo direto no banco', await refused(updateDoc(doc(other.db, 'cdCodes', c1.code), { redeemedAt: 1, redeemedBy: other.uid })));
const good = buildHandSale(mine, artist.uid, c1);
check('não dá para trocar o número da cópia', await put({ ...good, copy: 2 }));
check('não dá para mudar o preço', await put({ ...good, priceBrl: 1 }));
check('não dá para ficar com a parte da TN1', await put({ ...good, artistBrl: 25, tn1Brl: 0 }));
check('não dá para criar já entregue', await put({ ...good, status: 'delivered' }));
check('não dá para vender em nome de outra conta', await put(good, other));
check('não guarda dado de quem comprou', await put({ ...good, buyerName: 'Fulano' }));

const lost = await sell(artist, c1);
await cloudCancelOrder(artist.db, lost);
check('o artista cancela a venda que não aconteceu', (await now(lost.id)).status === 'cancelled');

const sale = await sell(artist, c1);
check('a venda nasce dividida', sale.artistBrl === 20 && sale.tn1Brl === 5 && sale.status === 'waiting');
check('outra pessoa não vê a venda', await refused(getDoc(doc(other.db, 'orders', sale.id))));
check('outra pessoa não lista as vendas do artista', await refused(cloudListHandSales(other.db, artist.uid)));
check('o artista não confirma o próprio Pix', await refused(updateDoc(doc(artist.db, 'orders', sale.id), { status: 'delivered', paidAt: 1, deliveredAt: 1 })));
check('a venda aberta ainda não destrava o código', (await cloudRedeem(other.db, other.uid, c1.code)).ok === false);
check('dizer que entregou sem destravar o código é recusado', await refused(updateDoc(doc(artist.db, 'orders', sale.id), { informedAt: 1 })));
check('destravar sem dizer que entregou é recusado', await refused(updateDoc(doc(artist.db, 'cdCodes', c1.code), { saleId: sale.id })));
const twin = await sell(artist, c1);
check('a venda de uma cópia não destrava outra', await refused(updateDoc(doc(artist.db, 'cdCodes', c2.code), { saleId: sale.id })));
await cloudHandOver(artist.db, sale);
check('a mesma cópia não é vendida duas vezes', (await refused(cloudHandOver(artist.db, twin))) && (await refused(sell(artist, c1))));
check('vendido no app, o código abre na hora', (await cloudRedeem(other.db, other.uid, c1.code)).ok);
check('depois de entregue, o artista não cancela', await refused(cloudCancelOrder(artist.db, { ...sale, informedAt: 1 })));
await Promise.allSettled([cloudConfirmPaid(team.db, sale), cloudConfirmPaid(team.db, sale)]);
check('a equipe confirma, e a venda fica entregue', (await now(sale.id)).status === 'delivered');
check('o artista não marca o próprio repasse', await refused(updateDoc(doc(artist.db, 'orders', sale.id), { artistPaidAt: 1 })));
await cloudMarkArtistPaid(team.db, [await now(sale.id)]);
check('a equipe marca o repasse', Boolean((await now(sale.id)).artistPaidAt));
check('o artista vê as próprias vendas', (await cloudListHandSales(artist.db, artist.uid)).length === 3);
const fake = await sell(artist, c2);
await cloudHandOver(artist.db, fake);
await cloudCancelOrder(team.db, await now(fake.id));
check('Pix que não caiu: a equipe cancela e o código trava de novo', (await now(fake.id)).status === 'cancelled' && !(await code(c2)).saleId && !(await cloudRedeem(artist.db, artist.uid, c2.code)).ok);
const back = await sell(artist, c3);
await cloudHandOver(artist.db, back);
await cloudConfirmPaid(team.db, back);
await cloudRefund(team.db, await now(back.id));
check('CD devolvido volta travado para o artista', (await now(back.id)).status === 'refunded' && !(await code(c3)).saleId);
await cloudHandToArtist(team.db, [c3], false);
check('cópia de volta à TN1 abre normalmente', (await cloudRedeem(artist.db, artist.uid, c3.code)).ok);
check('venda em mãos não aparece em Meus pedidos', (await cloudListMyOrders(artist.db, artist.uid)).length === 0);

await cloudRemoveSeller(team.db, artist.email);
check('tirado da lista, não vende mais', await refused(sell(artist, c2)));
await cloudAddSeller(team.db, other.email, 'Artista');
check('apagar a conta apaga a liberação', (await cloudDeleteAccountData(other.db, other.uid, { email: other.email, name: 'Artista' })) === 'ok' && (await cloudFindSeller(team.db, other.email)) === null);
finish();
