/**
 * Checks "one active release per artist" against the Firebase emulators
 * (start them first with `npm run emulators`), using the app's own publish
 * transaction and the real security rules:
 *
 *   npx tsx scripts/test-active-releases.ts
 *
 * Creates two throwaway artist accounts in the emulator only.
 */
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, signOut } from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import { randomBytes } from 'node:crypto';
import { commitActiveRelease } from '../src/lib/activeRelease';
import { isOnMap, resolveActiveReleases } from '../src/utils/activeReleases';
import type { MusicProject } from '../src/types/music';

const results: { name: string; ok: boolean; detail?: string }[] = [];
const check = (name: string, ok: boolean, detail?: string) => results.push({ name, ok, detail });
const rejected = async (p: Promise<unknown>) => p.then(() => false, () => true);

function client(name: string) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'tn1-app', appId: name }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return { app, auth, db };
}

const ADMIN_API = 'http://127.0.0.1:8080/v1/projects/tn1-app/databases/(default)/documents';
// "Bearer owner" is the emulator's admin access: it only works locally
const OWNER = { Authorization: 'Bearer owner' };

/** Puts an account on the team, as done by hand in the Firebase console. */
async function addToTeam(uid: string) {
  const res = await fetch(`${ADMIN_API}/admins?documentId=${uid}`, {
    method: 'POST',
    headers: { ...OWNER, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: {} }),
  });
  if (!res.ok) throw new Error(`addToTeam: ${res.status}`);
}

async function newArtist(name: string, onTeam = true) {
  const c = client(name);
  const email = `${name}-${randomBytes(4).toString('hex')}@teste.local`;
  const cred = await createUserWithEmailAndPassword(c.auth, email, randomBytes(12).toString('base64url'));
  const uid = cred.user.uid;
  await setDoc(doc(c.db, 'users', uid), {
    uid, name, handle: `${name.toLowerCase()}_${randomBytes(2).toString('hex')}`, role: 'artist', city: 'Ceilândia', state: 'DF', createdAt: Date.now(),
  });
  if (onTeam) await addToTeam(uid);
  return { ...c, uid };
}

let seq = 0;
function release(uid: string, title: string): MusicProject & { ownerUid: string } {
  seq += 1;
  return {
    id: `test-${Date.now().toString(36)}-${seq}`,
    title, slug: title, artistName: title, artistHandle: '@t', artistBio: '', releaseDate: '2026-11-10',
    genre: 'Rap', subgenre: '', city: 'Ceilândia', state: 'DF', country: 'Brasil',
    coordinates: { lat: -15.82, lng: -48.11 }, coverArt: 'https://example.com/capa.jpg', accentColor: '#1f4fd8',
    pricingModel: 'free', priceBrl: 0, catalogNumber: 'T-1',
    description: '', linerNotes: '', tags: [], versions: [],
    tracks: [{ id: 't1', title: 'Faixa', durationSec: 120, trackNumber: 1 }],
    regionVerifiedAt: Date.now(), ownerUid: uid, createdAt: Date.now(), mapStatus: 'active',
  } as unknown as MusicProject & { ownerUid: string };
}

const status = async (db: Firestore, id: string) => (await getDoc(doc(db, 'projects', id))).data()?.mapStatus;
const pointer = async (db: Firestore, uid: string) => (await getDoc(doc(db, 'activeReleases', uid))).data()?.projectId;

async function main() {
  const A = await newArtist('artistaA');
  const B = await newArtist('artistaB');
  const C = await newArtist('artistaC', false); // artist account outside the team

  // 1. first release goes on the map
  const r1 = release(A.uid, 'Projeto A');
  await commitActiveRelease(A.db, A.uid, r1);
  check('1. primeiro lançamento aparece no mapa', (await status(A.db, r1.id)) === 'active' && (await pointer(A.db, A.uid)) === r1.id);

  // 2. second release archives the first
  const r2 = release(A.uid, 'Projeto B');
  const archived = await commitActiveRelease(A.db, A.uid, r2);
  check('2. segundo lançamento arquiva o primeiro', archived === r1.id && (await status(A.db, r1.id)) === 'archived' && (await status(A.db, r2.id)) === 'active');

  // 3. archived release keeps everything (cover, tracks, audio, place)
  const old = (await getDoc(doc(A.db, 'projects', r1.id))).data() as MusicProject;
  check('3. lançamento antigo continua completo', old.coverArt === r1.coverArt && old.tracks[0]?.title === r1.tracks[0].title && old.coordinates.lat === r1.coordinates.lat);

  // 4. another artist does not affect the first one
  const r3 = release(B.uid, 'Projeto do B');
  await commitActiveRelease(B.db, B.uid, r3);
  check('4. outro artista não interfere', (await status(A.db, r2.id)) === 'active' && (await status(B.db, r3.id)) === 'active');

  // 5. two publishes at the same time: only one stays active
  const r4 = release(A.uid, 'Simultâneo 1');
  const r5 = release(A.uid, 'Simultâneo 2');
  await Promise.allSettled([commitActiveRelease(A.db, A.uid, r4), commitActiveRelease(A.db, A.uid, r5)]);
  const mineActive = (await getDocs(query(collection(A.db, 'projects'), where('ownerUid', '==', A.uid), where('mapStatus', '==', 'active')))).docs.map((d) => d.id);
  const ptr = await pointer(A.db, A.uid);
  check('5. publicações simultâneas: só um ativo', mineActive.length === 1 && mineActive[0] === ptr, `ativos: ${mineActive.join(', ')}`);

  // 7. another account cannot touch A's releases or pointer
  check('7a. outra conta não arquiva lançamento alheio', await rejected(updateDoc(doc(B.db, 'projects', ptr), { mapStatus: 'archived' })));
  check('7b. outra conta não muda o ponteiro alheio', await rejected(setDoc(doc(B.db, 'activeReleases', A.uid), { projectId: r3.id, updatedAt: Date.now() })));
  check('7c. outra conta não publica em nome de outra', await rejected(commitActiveRelease(B.db, A.uid, { ...release(A.uid, 'Falso') })));
  check('7d. não dá para criar ativo sem passar pela troca', await rejected(setDoc(doc(A.db, 'projects', 'bypass-' + seq), { ...release(A.uid, 'Atalho') })));
  check('7e. dono não reativa lançamento antigo por fora', await rejected(updateDoc(doc(A.db, 'projects', r1.id), { mapStatus: 'active' })));

  // 8. map query: only active releases, one per artist
  const all = (await getDocs(collection(A.db, 'projects'))).docs.map((d) => d.data() as MusicProject).filter((p) => [A.uid, B.uid].includes(p.ownerUid ?? ''));
  const onMap = resolveActiveReleases(all).filter(isOnMap);
  check('8. arquivados fora do mapa', onMap.length === 2 && onMap.every((p) => p.mapStatus === 'active') && !onMap.some((p) => p.id === r1.id), `no mapa: ${onMap.map((p) => p.title).join(', ')}`);

  // 9. events still work as before
  const ev = { id: `test-ev-${Date.now().toString(36)}-${seq}`, title: 'Batalha teste', venueName: 'Praça', description: '', entry: 'free', genre: 'Rap', organizerName: 'A', city: 'Ceilândia', state: 'DF', coordinates: { lat: -15.82, lng: -48.11 }, startsAt: Date.now() + 3600e3, endsAt: Date.now() + 4 * 3600e3, ownerUid: A.uid };
  const evOk = await setDoc(doc(A.db, 'events', ev.id), ev).then(() => true, () => false);
  check('9. eventos continuam funcionando', evOk && (await getDoc(doc(B.db, 'events', ev.id))).exists());

  // 10. only the team publishes
  check('10a. artista fora da equipe não publica música', await rejected(commitActiveRelease(C.db, C.uid, release(C.uid, 'De fora'))));
  check('10b. conta fora da equipe não cadastra evento', await rejected(setDoc(doc(C.db, 'events', `${ev.id}-c`), { ...ev, id: `${ev.id}-c`, ownerUid: C.uid })));
  check('10c. ninguém se coloca na equipe sozinho', await rejected(setDoc(doc(C.db, 'admins', C.uid), { ok: true })));
  check('10d. avaliações não são mais aceitas', await rejected(setDoc(doc(A.db, 'reviews', `test-${seq}`), { ownerUid: A.uid, userId: A.uid, rating: 5, reviewText: 'x' })));

  // 11. project links
  const linked = doc(B.db, 'projects', r3.id);
  check('11a. links do projeto são aceitos', !(await rejected(updateDoc(linked, { listenUrl: 'https://open.spotify.com/album/x', links: ['https://youtu.be/x'] }))));
  check('11b. link para ouvir perigoso é recusado', await rejected(updateDoc(linked, { listenUrl: 'javascript:alert(1)' })));
  check('11c. links fora do formato são recusados', await rejected(updateDoc(linked, { links: 'https://youtu.be/x' })));

  // 6. signed out: blocked
  await signOut(A.auth);
  check('6. sem conta não publica', await rejected(commitActiveRelease(A.db, A.uid, release(A.uid, 'Sem login'))));

  await Promise.all([deleteApp(A.app), deleteApp(B.app), deleteApp(C.app)]);
  await cleanUp([A.uid, B.uid, C.uid]);
  const failed = results.filter((r) => !r.ok);
  for (const r of results.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }))) {
    console.log(`${r.ok ? 'OK  ' : 'FALHOU'} ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
  }
  console.log(failed.length ? `\n${failed.length} falha(s)` : '\nTodos os cenários passaram');
  process.exit(failed.length ? 1 : 0);
}

/**
 * Deletes everything the two test accounts created, using the emulator's
 * admin access ("Bearer owner" only works on the local emulator).
 */
async function cleanUp(uids: string[]) {
  const base = ADMIN_API;
  const headers = OWNER;
  const del = (path: string) => fetch(`${base}/${path}`, { method: 'DELETE', headers });
  for (const col of ['projects', 'events']) {
    const res = await fetch(`${base}/${col}?pageSize=500`, { headers });
    const docs = ((await res.json()).documents ?? []) as { name: string; fields: { ownerUid?: { stringValue: string } } }[];
    await Promise.all(
      docs.filter((d) => uids.includes(d.fields.ownerUid?.stringValue ?? '')).map((d) => del(`${col}/${d.name.split('/').pop()}`))
    );
  }
  await Promise.all(uids.flatMap((uid) => [del(`activeReleases/${uid}`), del(`users/${uid}`), del(`admins/${uid}`)]));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
