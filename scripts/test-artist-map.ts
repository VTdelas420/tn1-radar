/**
 * Checks what the artists send to who has their discs against the emulators and the real security
 * rules: notes and music in places, first with the test phase closed (as when CDs are sold)
 * and then open to everyone.
 */
import { readFileSync } from 'node:fs';
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { cloudCreatePressing, cloudListOwned, cloudRedeem, cloudUndoRedeem } from '../src/lib/cdCloud';
import {
  cloudArtistsWithMusic,
  cloudDecideDrop,
  cloudListDrops,
  cloudListRedeemed,
  cloudMarkArtists,
  cloudReadDropFile,
  cloudRedeemMusic,
  cloudSaveDrop,
  cloudTakeBack,
} from '../src/lib/dropsCloud';
import { cloudConfirmPaid, cloudCreateOrder, cloudDeleteAccountData, cloudRefund, cloudRegionSales, cloudSaveStock } from '../src/lib/ordersCloud';
import { cloudListProfiles, cloudSaveProfile } from '../src/lib/artistProfilesCloud';
import type { ArtistProfile } from '../src/data/artists';
import { cloudAddSeller } from '../src/lib/sellersCloud';
import type { ArtistDrop, DiscNote, PlaceMusic } from '../src/types/artistDrops';
import { account, check, client, finish, makeAdmin, refused, run, verifyEmail } from './emulator-clients';

/** Only the emulator has this address: the real rules are not touched. */
const RULES = readFileSync('firestore.rules', 'utf8');
const testPhase = async (open: boolean) => {
  const content = RULES.replace(/(function openTest\(\) \{\s*return )\w+;/, `$1${open};`);
  const answer = await fetch('http://127.0.0.1:8080/emulator/v1/projects/tn1-app:securityRules', {
    method: 'PUT',
    body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }),
  });
  if (!answer.ok) throw new Error(`regras: ${await answer.text()}`);
};
await testPhase(false);

const [team, artist, rival, fan, rivalFan, nobody] = await Promise.all(
  ['equipe', 'artista', 'rival', 'fa', 'fadorival', 'ninguem'].map(account)
);
await makeAdmin(team.uid);
await Promise.all([artist, rival, nobody].map(verifyEmail));
const out = client('fora');
type Who = typeof artist;
// A slash in a name cannot break the address of the document
const [NAME, RIVAL] = [`Artista/${run}`, `Rival ${run}`];
const ID = NAME.replace('/', '-');
await cloudAddSeller(team.db, artist.email, NAME);
await cloudAddSeller(team.db, rival.email, RIVAL);
const pressing = (id: string, artistName: string) => cloudCreatePressing(team.db, { id: `${id}-${run}`, title: id, artistName }, 3);
const [mine, second, theirs] = await Promise.all([pressing('meu', NAME), pressing('meu2', NAME), pressing('dele', RIVAL)]);

const base = (id: string) => ({ id: `${id}-${run}`, artistName: NAME, createdAt: Date.now() });
const note = (id: string, more: Partial<DiscNote> = {}): DiscNote => ({ ...base(id), kind: 'note', status: 'live', projectId: `meu-${run}`, text: 'Obrigado', ...more });
const song = (title: string) => ({ title, durationSec: 60, type: 'audio/mpeg', parts: 1 });
const music = (id: string, more: Partial<PlaceMusic> = {}): PlaceMusic => ({
  ...base(id), kind: 'music', status: 'waiting', title: 'Projeto', hasBack: true, songs: [song('Um'), song('Dois')],
  city: 'Samambaia', state: 'DF', coordinates: { lat: -15.87, lng: -48.08 }, ...more,
});
const bytes = (size: number, step: number) => Uint8Array.from({ length: size }, (_, i) => (i * step) % 251);
const [first, last] = [bytes(2_000_000, 31), bytes(5_000, 7)];
const files = () => ({ cover: new Blob([bytes(1000, 3)], { type: 'image/jpeg' }), back: new Blob([bytes(900, 5)], { type: 'image/jpeg' }), songs: [first, last].map((b) => new Blob([b], { type: 'audio/mpeg' })) });
const dropAt = (who: { db: Who['db'] }, id: string) => doc(who.db, 'artistMap', ID, 'drops', id);
const saves = (who: Who, d: ArtistDrop) => refused(cloudSaveDrop(who.db, d, d.kind === 'music' ? files() : undefined));
const writes = <T extends { id: string }>(who: Who, d: T) => refused(setDoc(dropAt(who, d.id), d));
const all = () => cloudListDrops(artist.db, NAME, true);
const sign = async () => (await cloudArtistsWithMusic(out.db)).includes(NAME);

// Sending something
check('conta não liberada não manda nada', await saves(nobody, note('x')));
check('quem tem só o login também não', await saves(fan, note('x')));
check('um artista não manda no lugar de outro', await saves(rival, note('x')));
check('nem com o próprio nome no espaço do outro', await writes(rival, note('x', { artistName: RIVAL })));
check('a equipe não manda em nome do artista', await saves(team, note('x')));
check('a música não sai sem a equipe', await writes(artist, music('x', { status: 'live' })));
check('foto e clipe não existem mais', (await writes(artist, { ...note('x'), kind: 'photo' })) && (await writes(artist, { ...note('x'), kind: 'clip' })));
check('recado comprido demais é recusado', await writes(artist, note('x', { text: 'a'.repeat(501) })));
check('fora do DF e Entorno é recusado', await writes(artist, music('x', { coordinates: { lat: -23.5, lng: -46.6 } })));
check('projeto sem faixa é recusado', await writes(artist, music('x', { songs: [] })));
check('campo a mais é recusado', await writes(artist, { ...note('x'), extra: 1 }));
await cloudSaveDrop(artist.db, note('recado1'));
await cloudSaveDrop(artist.db, note('recado2', { text: 'Novo' }));
check('o recado novo troca o anterior', (await all()).map((d) => d.id).join() === `recado2-${run}`);
await cloudSaveDrop(artist.db, note('outrodisco', { projectId: `meu2-${run}` }));
check('mas não o de outro disco', (await all()).length === 2);
let sent = 0;
await cloudSaveDrop(artist.db, music('lugar'), files(), (n) => (sent = n));
const place = (await all()).find((d): d is PlaceMusic => d.kind === 'music')!;
check('a música vai com as duas faixas, em pedaços', sent === 2 && place.songs.map((s) => s.parts).join() === '3,1');
check('esperando a equipe, o disco ainda não promete nada', !(await sign()));

// Who sees what
const sees = (who: { db: Who['db'] }) => cloudListDrops(who.db, NAME);
const hears = (who: { db: Who['db'] }, i = 0) => cloudReadDropFile(who.db, place, { index: i, ...place.songs[i] });
check('sem conta não vê', await refused(sees(out)));
check('sem disco não vê', await refused(sees(fan)));
await cloudRedeem(rivalFan.db, rivalFan.uid, theirs[0].code);
check('disco de outro artista não serve', await refused(sees(rivalFan)));
check('outro artista não vê', await refused(sees(rival)));
await cloudRedeem(fan.db, fan.uid, mine[0].code);
check('com o disco, vê os recados, e não o que espera a equipe', (await sees(fan)).every((d) => d.kind === 'note'));
check('nem abrindo direto', await refused(getDoc(dropAt(fan, place.id))));
check('nem resgatando antes', await refused(cloudRedeemMusic(fan.db, fan.uid, place)));
check('o fã não aprova', await refused(cloudDecideDrop(fan.db, place, 'live')));
check('nem o próprio artista', await refused(updateDoc(dropAt(artist, place.id), { status: 'live' })));
check('a equipe não muda o conteúdo', await refused(updateDoc(dropAt(team, place.id), { status: 'live', title: 'x' })));
check('a equipe ouve antes de aprovar', (await hears(team)).size === first.length);
await cloudDecideDrop(team.db, place, 'live');
check('aprovada, quem tem o disco vê tudo', (await sees(fan)).length === 3);
check('e o disco promete a música', await sign());
const publicDoc = (await getDoc(doc(out.db, 'artistMap', ID))).data()!;
check('o aviso público não diz o quê nem onde', Object.keys(publicDoc).sort().join() === 'artistName,hasMusic');
check('procurar em todos os artistas é recusado', await refused(getDocs(collectionGroup(fan.db, 'drops'))));
check('o artista não troca o que já foi aprovado', await refused(updateDoc(dropAt(artist, place.id), { title: 'x' })));
check('nem a faixa que a equipe ouviu', await refused(setDoc(doc(dropAt(artist, place.id), 'parts', '0-0'), { data: 1 })));

// Getting the music in the place
check('a capa aparece antes do resgate', (await cloudReadDropFile(fan.db, place, 'cover')).size === 1000);
check('a contracapa não', await refused(cloudReadDropFile(fan.db, place, 'back')));
check('a música não', await refused(hears(fan)));
check('quem não tem o disco não resgata', await refused(cloudRedeemMusic(rivalFan.db, rivalFan.uid, place)));
check('ninguém resgata na conta de outro', await refused(cloudRedeemMusic(fan.db, nobody.uid, place)));
check('onde a pessoa estava não pode ser guardado', await refused(setDoc(doc(fan.db, 'users', fan.uid, 'redeemed', place.id), { dropId: place.id, artistName: NAME, redeemedAt: 1, lat: -15 })));
const aNote = (await sees(fan)).find((d) => d.kind === 'note')!;
check('recado não se resgata', await refused(cloudRedeemMusic(fan.db, fan.uid, aNote as never)));
await cloudRedeemMusic(fan.db, fan.uid, place);
const heard = await Promise.all([0, 1].map(async (i) => new Uint8Array(await (await hears(fan, i)).arrayBuffer())));
check('resgatada, as faixas chegam inteiras', [first, last].every((b, i) => heard[i].length === b.length && b.every((v, j) => v === heard[i][j])));
check('e a contracapa também', (await cloudReadDropFile(fan.db, place, 'back')).size === 900);
check('ninguém vê o que outra pessoa resgatou', await refused(getDocs(collection(team.db, 'users', fan.uid, 'redeemed'))));
check('quem tem o disco não tira do mapa', await refused(cloudTakeBack(fan.db, place)));

// Off the map, for ever in the library
await cloudTakeBack(artist.db, place);
check('fora do mapa, some para quem tem o disco', !(await sees(fan)).some((d) => d.kind === 'music') && !(await sign()));
check('mas quem resgatou continua com ela', (await cloudListRedeemed(fan.db, fan.uid)).length === 1 && (await hears(fan)).size === first.length);
await cloudRedeem(nobody.db, nobody.uid, mine[1].code);
check('e ninguém mais resgata', await refused(cloudRedeemMusic(nobody.db, nobody.uid, place)));
check('nem ouve', await refused(hears(nobody)));
check('nem a equipe devolve ao mapa', await refused(cloudDecideDrop(team.db, place, 'live')));
await cloudDecideDrop(team.db, place, 'hidden');
check('escondida pela equipe, some até de quem resgatou', (await cloudListRedeemed(fan.db, fan.uid)).length === 0 && (await refused(hears(fan))));
check('o artista vê que foi escondida', (await all()).some((d) => d.id === place.id && d.status === 'hidden'));

// The mark that opens it
const mark = (who: Who, artistName: string, code: string) =>
  setDoc(doc(who.db, 'users', who.uid, 'discArtists', artistName.replace('/', '-')), { artistName, code });
check('ninguém cria a marca sem código', await refused(mark(rival, NAME, 'AAAAAAAAAAAA')));
check('nem com um código ainda não usado', await refused(mark(rival, NAME, mine[2].code)));
check('nem com o código de outra pessoa', await refused(mark(rival, NAME, mine[0].code)));
check('nem com o código de outro artista', await refused(mark(rivalFan, NAME, theirs[0].code)));
check('ninguém vê de quem são os discos de outra pessoa', await refused(getDocs(collection(nobody.db, 'users', fan.uid, 'discArtists'))));
await deleteDoc(doc(fan.db, 'users', fan.uid, 'discArtists', ID));
check('conta antiga, sem a marca, ainda não vê', await refused(sees(fan)));
await cloudMarkArtists(fan.db, fan.uid, await cloudListOwned(fan.db, fan.uid));
check('e ganha a marca pelo disco que já tinha', (await sees(fan)).length === 2);
await cloudRedeem(fan.db, fan.uid, second[0].code);
await cloudUndoRedeem(team.db, second[0].code);
await cloudMarkArtists(fan.db, fan.uid, await cloudListOwned(fan.db, fan.uid));
check('desfeito um disco, o outro do mesmo artista ainda vale', (await sees(fan)).length === 2);
await cloudUndoRedeem(team.db, mine[0].code);
check('desfeitos todos, não vê mais', await refused(sees(fan)));

// The artist's page
const PHOTO = `data:image/jpeg;base64,${'A'.repeat(80_000)}`;
const profile = (more: Partial<ArtistProfile> = {}): ArtistProfile => ({ artistName: NAME, shownName: 'Nome novo', from: 'Samambaia, DF', bio: 'Oi', photo: PHOTO, links: ['https://www.instagram.com/a', 'https://b.com'], updatedAt: 1, ...more });
const profileAt = (who: { db: Who['db'] }) => doc(who.db, 'artistProfiles', ID);
const edits = (who: { db: Who['db'] }, p: object) => refused(setDoc(profileAt(who), p));
const page = async () => (await cloudListProfiles(out.db)).find((p) => p.artistName === NAME);
check('fã não muda o perfil do artista', await edits(fan, profile()));
check('quem não tem conta também não', await edits(out, profile()));
check('nem outro artista', (await edits(rival, profile())) && (await edits(rival, profile({ artistName: RIVAL }))));
await cloudSaveProfile(artist.db, profile());
check('o artista muda o próprio perfil, e todos veem na hora', (await page())?.shownName === 'Nome novo' && (await page())?.photo === PHOTO);
await cloudSaveProfile(artist.db, profile({ photo: undefined, bio: undefined, links: undefined }));
check('o que ele tira sai', (await page())?.photo === undefined && (await page())?.bio === undefined);
await cloudSaveProfile(team.db, profile({ bio: 'Corrigido' }));
check('a equipe corrige um perfil', (await page())?.bio === 'Corrigido');
check('texto comprido demais é recusado', (await edits(artist, profile({ bio: 'a'.repeat(501) }))) && (await edits(artist, profile({ shownName: 'a'.repeat(61) }))));
check('foto que não é JPEG ou é grande demais é recusada', (await edits(artist, profile({ photo: 'https://x.com/a.jpg' }))) && (await edits(artist, profile({ photo: PHOTO + 'A'.repeat(300_000) }))));
check('link que não é endereço é recusado', (await edits(artist, profile({ links: ['https://a.com', 'javascript:alert(1)'] }))) && (await edits(artist, profile({ links: Array(6).fill('https://a.com') }))));
check('campo a mais no perfil é recusado', await edits(artist, { ...profile(), seguidores: 10 }));

// Where the CDs sold in the app went
const disc = `meu-${run}`;
await cloudSaveStock(team.db, { projectId: disc, projectTitle: 'meu', artistName: NAME, priceBrl: 25, artistBrl: 20, tn1Brl: 5, available: 5, updatedAt: 1 });
const form = { buyerName: 'Ana', phone: '61999998888', delivery: 'uber', region: 'Gama, DF', place: 'Setor Sul' } as const;
const order = await cloudCreateOrder(fan.db, fan.uid, disc, form);
check('pedido sem Pix não conta', (await cloudRegionSales(artist.db, NAME)).length === 0);
const other = await cloudCreateOrder(rivalFan.db, rivalFan.uid, disc, { ...form, region: 'Ceilândia, DF' });
await cloudConfirmPaid(team.db, order);
await cloudConfirmPaid(team.db, other);
check('o artista vê para onde foram os CDs', (await cloudRegionSales(artist.db, NAME)).map((r) => `${r.region} ${r.count}`).join('; ') === 'Ceilândia, DF 1; Gama, DF 1');
check('mas não o pedido de ninguém', await refused(getDoc(doc(artist.db, 'orders', order.id))));
check('outro artista não vê', await refused(cloudRegionSales(rival.db, NAME)));
check('nem o fã', await refused(cloudRegionSales(fan.db, NAME)));
check('o artista não muda os números', await refused(setDoc(doc(artist.db, 'saleRegions', ID), { artistName: NAME, regions: { 'Gama, DF': 99 } })));
await cloudRefund(team.db, (await getDoc(doc(team.db, 'orders', order.id))).data() as never);
check('dinheiro devolvido sai da conta', (await cloudRegionSales(artist.db, NAME)).map((r) => r.region).join() === 'Ceilândia, DF');

// The test phase, open to everyone
await cloudSaveDrop(artist.db, music('aberta'), files());
const open = (await all()).find((d): d is PlaceMusic => d.id === `aberta-${run}`)!;
await cloudDecideDrop(team.db, open, 'live');
await testPhase(true);
check('no teste, quem não tem conta vê', (await sees(out)).some((d) => d.id === open.id));
check('quem não tem o disco resgata', await cloudRedeemMusic(rivalFan.db, rivalFan.uid, open).then(() => true));
check('e guarda', (await cloudListRedeemed(rivalFan.db, rivalFan.uid)).length === 1);
check('o que espera a equipe segue fechado', await refused(cloudListDrops(out.db, NAME, true)));
check('e ninguém manda nada no lugar do artista', await saves(nobody, note('x')));
await testPhase(false);
check('fechado o teste, quem resgatou não perde', (await cloudListRedeemed(rivalFan.db, rivalFan.uid)).length === 1);

// Leaving
await cloudDeleteAccountData(rivalFan.db, rivalFan.uid);
const kept = await Promise.all(['discArtists', 'redeemed'].map((c) => getDocs(collection(rivalFan.db, 'users', rivalFan.uid, c))));
check('com pedido pago, a conta espera', kept.some((s) => !s.empty));
await updateDoc(doc(team.db, 'orders', other.id), { status: 'delivered', deliveredAt: 1 });
await cloudDeleteAccountData(rivalFan.db, rivalFan.uid);
const left = await Promise.all(['discs', 'discArtists', 'redeemed'].map((c) => getDocs(collection(rivalFan.db, 'users', rivalFan.uid, c))));
check('apagar a conta apaga discos, marcas e resgates', left.every((s) => s.empty));
await cloudDeleteAccountData(artist.db, artist.uid, { email: artist.email, name: NAME });
check('o artista que apaga a conta leva tudo o que mandou', (await cloudListDrops(team.db, NAME, true)).length === 0 && !(await sign()));
const files2 = await Promise.all(['cover', 'back', '0-0'].map((p) => getDoc(doc(dropAt(team, open.id), 'parts', p))));
check('e o perfil', (await page()) === undefined);
check('e as capas e faixas vão junto', files2.every((f) => !f.exists()));

// As the file says, for whoever uses the emulators next
await testPhase(/function openTest\(\) \{\s*return true;/.test(RULES));
finish();
