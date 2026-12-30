/** Throwaway accounts on the Firebase emulators, for the checks of the real security rules. */
import { randomBytes } from 'node:crypto';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore';

export const run = randomBytes(4).toString('hex');
export const password = randomBytes(12).toString('base64url');

let failed = 0;
export const check = (name: string, ok: boolean) => {
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FALHOU'} ${name}`);
};
export const refused = (p: Promise<unknown>) => p.then(() => false, (e) => e?.code === 'permission-denied');
export function finish(): never {
  console.log(failed ? `\n${failed} falha(s)` : '\nTodos os cenários passaram');
  process.exit(failed ? 1 : 0);
}

export function client(name: string) {
  const app = initializeApp({ apiKey: 'demo-key', projectId: 'tn1-app', appId: name }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  return { auth, db };
}

export async function account(name: string) {
  const c = client(name);
  const email = `${name}-${run}@teste.local`;
  const { user } = await createUserWithEmailAndPassword(c.auth, email, password);
  return { ...c, uid: user.uid, email };
}

export async function makeAdmin(uid: string) {
  await fetch(`http://127.0.0.1:8080/v1/projects/tn1-app/databases/(default)/documents/admins?documentId=${uid}`, {
    method: 'POST',
    // The emulator's admin access: it only works locally
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: '{"fields":{}}',
  });
}

/** Google accounts arrive with the e-mail verified; here the emulator is told so. */
export async function verifyEmail(a: Awaited<ReturnType<typeof account>>) {
  await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/tn1-app/accounts:update', {
    method: 'POST',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: a.uid, emailVerified: true }),
  });
  await a.auth.currentUser!.getIdToken(true);
}
