/**
 * Checks who reaches what in the database (songs, profiles, events, reports, the team's data)
 * against the emulators and the real security rules (start them first with `npm run emulators`).
 */
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { cloudCreatePressing, cloudRedeem } from '../src/lib/cdCloud';
import { cloudListSongs, cloudReadSong, cloudSaveSong } from '../src/lib/songsCloud';
import { account, check, client, finish, makeAdmin, refused, run } from './emulator-clients';

const [team, ana, bia] = await Promise.all(['equipe', 'ana', 'bia'].map(account));
await makeAdmin(team.uid);
const out = client('fora');
const disc = { id: `disco-${run}`, title: 'Teste', artistName: 'Artista' };

// Songs: a file of 2 MB goes in 3 pieces and comes back the same
const file = Uint8Array.from({ length: 2_000_000 }, (_, i) => (i * 31) % 251);
check('visitante não envia música', await refused(cloudSaveSong(ana.db, disc.id, 1, file.slice(0, 10))));
await cloudSaveSong(team.db, disc.id, 1, file);
const [code] = await cloudCreatePressing(team.db, disc, 1);
await cloudRedeem(ana.db, ana.uid, code.code);
const song = (await cloudListSongs(ana.db, disc.id))['1'];
const heard = new Uint8Array(await (await cloudReadSong(ana.db, disc.id, 1, song)).arrayBuffer());
check('quem tem o CD ouve a música inteira', song.parts === 3 && heard.length === file.length && heard.every((b, i) => b === file[i]));
check('quem não tem o CD não ouve', await refused(cloudReadSong(bia.db, disc.id, 1, song)));
check('quem não tem o CD nem vê a lista', await refused(cloudListSongs(bia.db, disc.id)));
check('sem conta não ouve', await refused(cloudReadSong(out.db, disc.id, 1, song)));

// Profiles
const profile = { uid: ana.uid, name: 'Ana', handle: 'ana', role: 'artist', city: 'Gama', state: 'DF', bio: '', links: {}, createdAt: 1 };
const teamProfile = { ...profile, uid: team.uid, name: 'Equipe', handle: 'equipe' };
check('visitante não cria página de artista', await refused(setDoc(doc(ana.db, 'users', ana.uid), profile)));
await setDoc(doc(team.db, 'users', team.uid), teamProfile);
check('a equipe cria a página dela', (await getDoc(doc(out.db, 'users', team.uid))).data()?.name === 'Equipe');
check('chave Pix não entra mais no perfil', await refused(setDoc(doc(team.db, 'users', team.uid), { ...teamProfile, pixKey: 'x' })));
check('ninguém lista as contas', await refused(getDocs(collection(out.db, 'users'))));

// Events, with the flyer inside
const hour = 3_600_000;
const event = {
  id: `evt-${run}`, title: 'Show', venueName: 'Praça', description: '', entry: 'free', startsAt: Date.now() + hour, endsAt: Date.now() + 2 * hour,
  state: 'DF', city: 'Gama', coordinates: { lat: -16, lng: -48 }, organizerName: 'TN1',
};
const events = (who: { db: typeof ana.db; uid: string }, more = {}) =>
  setDoc(doc(who.db, 'events', event.id), { ...event, ownerUid: who.uid, ...more });
check('visitante não publica evento', await refused(events(ana)));
check('flyer que não é imagem é recusado', await refused(events(team, { flyerUrl: 'data:text/html;base64,AAAA' })));
await events(team, { flyerUrl: `data:image/jpeg;base64,${'A'.repeat(300_000)}` });
check('a equipe publica evento com flyer', (await getDoc(doc(out.db, 'events', event.id))).exists());
check('visitante não esconde evento', await refused(updateDoc(doc(ana.db, 'events', event.id), { hidden: true })));
check('visitante não apaga evento', await refused(deleteDoc(doc(ana.db, 'events', event.id))));

// Reports
const report = { targetType: 'event', targetId: event.id, targetTitle: 'Show', reason: 'teste', reporterUid: ana.uid, createdAt: 1 };
await addDoc(collection(ana.db, 'reports'), report);
check('sem conta não denuncia', await refused(addDoc(collection(out.db, 'reports'), report)));
check('denúncia com campo a mais é recusada', await refused(addDoc(collection(ana.db, 'reports'), { ...report, extra: 1 })));
check('visitante não lê denúncias', await refused(getDocs(collection(ana.db, 'reports'))));
check('a equipe lê denúncias', (await getDocs(collection(team.db, 'reports'))).size > 0);

// Nobody joins the team alone, and discs are not published in the database anymore
check('ninguém vira da equipe sozinho', await refused(setDoc(doc(ana.db, 'admins', ana.uid), {})));
check('ninguém publica disco no banco', await refused(setDoc(doc(team.db, 'projects', 'x'), { title: 'x' })));
check('lugar desconhecido fica fechado', await refused(getDocs(collection(ana.db, 'outra'))));

await deleteDoc(doc(ana.db, 'users', ana.uid, 'discs', disc.id));
check('disco apagado da conta não volta com o código usado', !(await cloudRedeem(ana.db, ana.uid, code.code)).ok);
finish();
