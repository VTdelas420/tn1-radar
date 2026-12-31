/**
 * Checks who reaches what in the database (songs, accounts, events, reports, the team's data)
 * against the emulators and the real security rules (start them first with `npm run emulators`).
 */
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { cloudCreatePressing, cloudRedeem } from '../src/lib/cdCloud';
import { cloudDeleteRelease, cloudLoadShop, cloudSaveRelease, cloudSetOut } from '../src/lib/releasesCloud';
import { cloudListOpenings, cloudSaveOpening } from '../src/lib/discOpeningsCloud';
import type { SavedOpening } from '../src/lib/discOpenings';
import { cloudAddSeller } from '../src/lib/sellersCloud';
import { cloudListSongs, cloudReadSong, cloudSaveSong } from '../src/lib/songsCloud';
import { account, check, client, finish, makeAdmin, refused, run, verifyEmail } from './emulator-clients';

const [team, mate, ana, bia] = await Promise.all(['equipe', 'colega', 'ana', 'bia'].map(account));
await Promise.all([team, mate].map((a) => makeAdmin(a.uid)));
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
check('sem conta não ouve', await refused(cloudReadSong(out.db, disc.id, 1, song)));

// What the artist leaves open: song 1 closed, 2 open, 3 the bonus
const small = file.slice(0, 1000);
for (const n of [2, 3]) await cloudSaveSong(team.db, disc.id, n, small);
const songs = await cloudListSongs(out.db, disc.id);
check('sem conta vê quantos pedaços há, sem áudio', Object.keys(songs).length === 3);
const hears = async (who: { db: typeof ana.db }, n: number) => !(await refused(cloudReadSong(who.db, disc.id, n, songs[n])));
const heardBy = async (who: { db: typeof ana.db }) => (await Promise.all([1, 2, 3].map((n) => hears(who, n)))).map(Number).join('');
const opening = (more: Partial<SavedOpening> = {}): SavedOpening => ({ projectId: disc.id, artistName: disc.artistName, open: [2], updatedAt: 1, ...more });
const [artist, other] = await Promise.all(['artista', 'outro'].map(account));
await Promise.all([artist, other].map(verifyEmail));
await cloudAddSeller(team.db, artist.email, disc.artistName);
await cloudAddSeller(team.db, other.email, 'Outro artista');
check('antes da escolha nada abre', (await heardBy(out)) === '000');
check('disco que a equipe ainda não pôs no app, o artista não abre', await refused(cloudSaveOpening(artist.db, opening())));
await setDoc(doc(team.db, 'stock', disc.id), { projectId: disc.id, projectTitle: disc.title, artistName: disc.artistName, priceBrl: 25, artistBrl: 20, tn1Brl: 5, available: 1, updatedAt: 1 });
check('visitante não escolhe', await refused(cloudSaveOpening(bia.db, opening())));
check('outro artista não mexe no disco', await refused(cloudSaveOpening(other.db, opening())));
check('nem dizendo que o disco é dele', await refused(cloudSaveOpening(other.db, opening({ artistName: 'Outro artista' }))));
await cloudSaveOpening(artist.db, opening({ bonus: 3 }));
check('todo mundo vê o que está aberto', (await cloudListOpenings(out.db)).some((o) => o.projectId === disc.id && o.open.join() === '2'));
check('sem conta, ouve só a aberta', (await heardBy(out)) === '010');
check('com conta e sem o CD, também', (await heardBy(bia)) === '010');
check('com o disco, ouve todas', (await heardBy(ana)) === '111');
check('outro artista não mexe depois', await refused(cloudSaveOpening(other.db, opening({ artistName: 'Outro artista' }))));
await cloudSaveOpening(artist.db, opening({ bonus: 3, opensAt: Date.now() + 3_600_000 }));
check('antes da data continua fechado', (await heardBy(out)) === '010');
await cloudSaveOpening(artist.db, opening({ open: [2, 3], bonus: 3, opensAt: Date.now() - 60_000 }));
check('no dia do Spotify abre tudo, menos o bônus', (await heardBy(out)) === '110');
await cloudSaveOpening(artist.db, opening({ open: [] }));
check('o artista pode fechar tudo', (await heardBy(out)) === '000');

// Without compression: only for who has the CD, even the songs the artist opened
await cloudSaveOpening(artist.db, opening({ open: [2] }));
await cloudSaveSong(team.db, disc.id, 2, file, 'full');
const whole = (await cloudListSongs(ana.db, disc.id, 'full'))['2'];
const best = await cloudReadSong(ana.db, disc.id, 2, whole, 'full');
check('com o disco, ouve sem compressão', best.size === file.length && best.type === 'audio/flac');
check('a versão leve continua lá', (await cloudListSongs(out.db, disc.id))['2'].parts === 1);
check('sem conta, a faixa aberta toca só na versão leve', (await heardBy(out)) === '010' && (await refused(cloudReadSong(out.db, disc.id, 2, whole, 'full'))));
check('com conta e sem o CD, também', await refused(cloudReadSong(bia.db, disc.id, 2, whole, 'full')));
check('faixa que não é número é recusada', await refused(cloudSaveOpening(artist.db, opening({ open: ['2'] as unknown as number[] }))));
check('campo a mais é recusado', await refused(setDoc(doc(artist.db, 'discOpen', disc.id), { ...opening(), extra: 1 })));
check('o artista não apaga a escolha', await refused(deleteDoc(doc(artist.db, 'discOpen', disc.id))));

// Accounts have no public page
const page = { uid: ana.uid, name: 'Ana' };
check('visitante não cria página', await refused(setDoc(doc(ana.db, 'users', ana.uid), page)));
check('nem a equipe', await refused(setDoc(doc(team.db, 'users', team.uid), { ...page, uid: team.uid })));
check('ninguém vê a conta de outra pessoa', await refused(getDoc(doc(bia.db, 'users', ana.uid))));
check('ninguém lista as contas', await refused(getDocs(collection(out.db, 'users'))));

// Events: the collective's guide, with nobody's name
const hour = 3_600_000;
const event = {
  id: `evt-${run}`, title: 'Show', venueName: 'Praça', startsAt: Date.now() + hour, endsAt: Date.now() + 2 * hour,
  state: 'DF', city: 'Gama', coordinates: { lat: -16, lng: -48 }, link: 'https://example.com/show',
};
const events = (who: { db: typeof ana.db }, more = {}) => setDoc(doc(who.db, 'events', event.id), { ...event, ...more });
check('visitante não publica evento', await refused(events(ana)));
check('link que não é da internet é recusado', await refused(events(team, { link: 'javascript:alert(1)' })));
check('evento não guarda quem publicou', await refused(events(team, { ownerUid: team.uid })));
await events(team);
check('a equipe publica evento', (await getDoc(doc(out.db, 'events', event.id))).exists());
check('visitante não esconde evento', await refused(updateDoc(doc(ana.db, 'events', event.id), { hidden: true })));
check('visitante não apaga evento', await refused(deleteDoc(doc(ana.db, 'events', event.id))));

await events(mate, { title: 'Show novo' });
check('outra pessoa da equipe edita o evento', (await getDoc(doc(out.db, 'events', event.id))).data()?.title === 'Show novo');
await updateDoc(doc(mate.db, 'events', event.id), { hidden: true, hiddenAt: 1 });
check('editar não traz de volta um evento escondido', await refused(events(team)));

// The shop
const release = { id: `novo-${run}`, title: 'Novo', artistName: 'Artista', cover: 'data:image/jpeg;base64,AAAA', releaseDate: '2027-03-01', cdReady: false, published: false, createdAt: 1 };
const sees = async (who: { db: typeof ana.db }, isTeam = false) => (await cloudLoadShop(who.db, isTeam)).releases.some((r) => r.id === release.id);
check('visitante não cria lançamento', await refused(cloudSaveRelease(ana.db, release)));
await cloudSaveRelease(team.db, release);
check('lançamento guardado só a equipe vê', (await sees(team, true)) && !(await sees(out)) && (await refused(getDoc(doc(ana.db, 'releases', release.id)))));
check('visitante não põe disco na Loja', await refused(cloudSetOut(ana.db, [], release.id)));
await cloudSetOut(team.db, [], release.id);
check('na Loja, todo mundo vê', await sees(out));
check('o que já esteve na Loja não se apaga nem se esconde de quem tem', (await refused(cloudDeleteRelease(team.db, release.id))) && (await refused(cloudSaveRelease(team.db, release))));
await cloudSetOut(team.db, [release.id]);
check('a equipe tira da Loja', (await cloudLoadShop(out.db, false)).out.includes(release.id));

// Reports
const report = { targetType: 'event', targetId: event.id, targetTitle: 'Show', reason: 'teste', reporterUid: ana.uid, createdAt: 1 };
await addDoc(collection(ana.db, 'reports'), report);
check('sem conta não denuncia', await refused(addDoc(collection(out.db, 'reports'), report)));
check('denúncia com campo a mais é recusada', await refused(addDoc(collection(ana.db, 'reports'), { ...report, extra: 1 })));
check('data de denúncia que não é número é recusada', await refused(addDoc(collection(ana.db, 'reports'), { ...report, createdAt: 'x'.repeat(5000) })));
check('visitante não lê denúncias', await refused(getDocs(collection(ana.db, 'reports'))));
check('a equipe lê denúncias', (await getDocs(collection(team.db, 'reports'))).size > 0);

// Nobody joins the team alone, and discs are not published in the database anymore
check('ninguém vira da equipe sozinho', await refused(setDoc(doc(ana.db, 'admins', ana.uid), {})));
check('ninguém publica disco no banco', await refused(setDoc(doc(team.db, 'projects', 'x'), { title: 'x' })));
check('lugar desconhecido fica fechado', await refused(getDocs(collection(ana.db, 'outra'))));

await deleteDoc(doc(ana.db, 'users', ana.uid, 'discs', disc.id));
check('disco apagado da conta não volta com o código usado', !(await cloudRedeem(ana.db, ana.uid, code.code)).ok);
finish();
