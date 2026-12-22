/**
 * Checks the CD codes against the Firebase emulators and the real security rules
 * (start them first with `npm run emulators`), using throwaway accounts.
 */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, initializeFirestore, setDoc, updateDoc } from 'firebase/firestore';
import { randomBytes } from 'node:crypto';
import { cloudCreatePressing, cloudDeletePressing, cloudListCodes, cloudListOwned, cloudRedeem, cloudUndoRedeem } from '../src/lib/cdCloud';

let failed = 0;
const check = (name: string, ok: boolean) => {
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FALHOU'} ${name}`);
};
const refused = (p: Promise<unknown>) => p.then(() => false, (e) => e?.code === 'permission-denied');
const run = randomBytes(4).toString('hex');
const password = randomBytes(12).toString('base64url');

function client(name: string) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'tn1-app', appId: name }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return { auth, db };
}
async function account(name: string) {
  const c = client(name);
  const email = `${name}-${run}@teste.local`;
  const { user } = await createUserWithEmailAndPassword(c.auth, email, password);
  return { ...c, uid: user.uid, email };
}

const [team, ana, bia] = await Promise.all(['equipe', 'ana', 'bia'].map(account));
await fetch(`http://127.0.0.1:8080/v1/projects/tn1-app/databases/(default)/documents/admins?documentId=${team.uid}`, {
  method: 'POST',
  // The emulator's admin access: it only works locally
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: '{"fields":{}}',
});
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

console.log(failed ? `\n${failed} falha(s)` : '\nTodos os cenários passaram');
process.exit(failed ? 1 : 0);
