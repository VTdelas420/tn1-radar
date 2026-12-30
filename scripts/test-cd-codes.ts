/**
 * Checks the CD codes against the Firebase emulators and the real security rules
 * (start them first with `npm run emulators`), using throwaway accounts.
 */
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { cloudCreatePressing, cloudDeletePressing, cloudListCodes, cloudListOwned, cloudRedeem, cloudUndoRedeem } from '../src/lib/cdCloud';
import { account, check, client, finish, makeAdmin, password, refused, run } from './emulator-clients';

const [team, ana, bia] = await Promise.all(['equipe', 'ana', 'bia'].map(account));
await makeAdmin(team.uid);
const disc = { id: `disco-${run}`, title: 'Teste', artistName: 'Artista' };
const other = { ...disc, id: `outro-${run}` };

const codes = await cloudCreatePressing(team.db, disc, 600);
const [spare] = await cloudCreatePressing(team.db, other, 1);
check('a equipe gera 600 códigos', (await cloudListCodes(team.db, disc.id)).length === 600);
check('visitante não gera códigos', await refused(cloudCreatePressing(ana.db, disc, 1)));
check('visitante não lista os códigos', await refused(getDocs(collection(ana.db, 'cdCodes'))));
check('sem conta não resgata', await cloudRedeem(client('fora').db, 'x', codes[0].code).then(() => false, () => true));

const first = await cloudRedeem(ana.db, ana.uid, codes[0].code);
check('o código coloca o disco na conta', first.ok);
const again = client('outro-celular');
await signInWithEmailAndPassword(again.auth, ana.email, password);
check('o disco aparece ao entrar em outro celular', (await cloudListOwned(again.db, ana.uid))[0]?.projectId === disc.id);
const used = await cloudRedeem(bia.db, bia.uid, codes[0].code);
check('código usado não vale para outra pessoa', !used.ok && used.reason === 'usado');
const twice = await cloudRedeem(ana.db, ana.uid, codes[1].code);
check('quem já tem o disco não gasta outro código', !twice.ok && twice.reason === 'ja_tem');
const race = await Promise.allSettled([cloudRedeem(bia.db, bia.uid, codes[1].code), cloudRedeem(team.db, team.uid, codes[1].code)]);
check('dois celulares ao mesmo tempo: só um consegue', race.filter((r) => r.status === 'fulfilled' && r.value.ok).length === 1);

check('ninguém vê os discos de outra pessoa', await refused(cloudListOwned(bia.db, ana.uid)));
const { createdAt: _c, ...stolen } = { ...spare, redeemedAt: Date.now() };
check('não dá para pôr um disco sem gastar o código', await refused(setDoc(doc(ana.db, 'users', ana.uid, 'discs', other.id), stolen)));
check('não dá para gastar um código sem pegar o disco', await refused(updateDoc(doc(ana.db, 'cdCodes', spare.code), { redeemedAt: 1, redeemedBy: ana.uid })));
check('não dá para trocar o disco de um código', await refused(updateDoc(doc(ana.db, 'cdCodes', spare.code), { projectId: disc.id })));
check('visitante não libera um código usado', await refused(cloudUndoRedeem(ana.db, codes[0].code)));
check('visitante não apaga códigos', await refused(deleteDoc(doc(ana.db, 'cdCodes', spare.code))));
check('tiragem com código usado não é apagada', !(await cloudDeletePressing(team.db, disc.id, 1)));

await cloudUndoRedeem(team.db, codes[0].code);
check('a equipe libera o código de novo', (await cloudListOwned(ana.db, ana.uid)).length === 0 && (await cloudRedeem(ana.db, ana.uid, codes[0].code)).ok);
check('a equipe apaga tiragem sem uso', await cloudDeletePressing(team.db, other.id, 1));

finish();
