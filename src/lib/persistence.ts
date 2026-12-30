import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { cloudDecideDrop } from './dropsCloud';
import { db, ensureSignedIn, isFirebaseEnabled } from './firebase';
import { isEventVisible, nextStart, type CityEvent } from '../types/events';

const REPORTS = 'reports';
const ADMINS = 'admins';
const EVENTS = 'events';

// ---------- Events ----------

/** Puts an event on the map, or saves its changes. Who posted it is not kept: the map is the collective's. */
export async function saveEvent(event: CityEvent): Promise<CityEvent> {
  const stored: CityEvent = { ...event, createdAt: event.createdAt ?? Date.now() };
  if (isFirebaseEnabled) await setDoc(doc(db!, EVENTS, event.id), stored);
  return stored;
}

/** Saved events that have not ended yet, soonest first. */
export async function loadEvents(): Promise<CityEvent[]> {
  const now = Date.now();
  if (!isFirebaseEnabled) return [];
  await ensureSignedIn();
  const snap = await getDocs(collection(db!, EVENTS));
  const saved = snap.docs
    .map((d) => d.data() as CityEvent & { hidden?: boolean })
    .filter((e) => !e.hidden);
  return saved
    .filter((e) => isEventVisible(e, now))
    .sort((a, b) => nextStart(a, now) - nextStart(b, now));
}

export async function deleteEvent(eventId: string): Promise<void> {
  if (!isFirebaseEnabled) return;
  await deleteDoc(doc(db!, EVENTS, eventId));
}

// ---------- Moderation ----------

export type ReportTarget = 'project' | 'event' | 'drop';

export interface ContentReport {
  id: string;
  targetType: ReportTarget;
  targetId: string;
  targetTitle: string;
  reason: string;
  reporterUid: string;
  createdAt: number;
}

/** Any signed-in account can report a release or an event. */
export async function reportContent(
  targetType: ReportTarget,
  targetId: string,
  targetTitle: string,
  reason: string
): Promise<void> {
  if (!isFirebaseEnabled) return;
  const uid = await ensureSignedIn();
  if (!uid) throw new Error('Entre na sua conta para denunciar.');
  await addDoc(collection(db!, REPORTS), {
    targetType,
    targetId,
    targetTitle: targetTitle.slice(0, 200),
    reason: reason.trim().slice(0, 1000),
    reporterUid: uid,
    createdAt: Date.now(),
  });
}

/** Admins are listed in the `admins` collection (document id = user id), set by hand in the console. */
export async function isCurrentUserAdmin(): Promise<boolean> {
  if (!isFirebaseEnabled) return false;
  const uid = await ensureSignedIn();
  if (!uid) return false;
  try {
    return (await getDoc(doc(db!, ADMINS, uid))).exists();
  } catch {
    return false;
  }
}

export async function listReports(): Promise<ContentReport[]> {
  const snap = await getDocs(collection(db!, REPORTS));
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<ContentReport, 'id'>) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Hides the reported event, or what an artist sent, and closes the report. The discs come with the app: they are not hidden from here. */
export async function hideReportedContent(report: ContentReport): Promise<void> {
  if (report.targetType === 'drop') {
    // "id/artist's name", as DropSheet.tsx sends it
    const [id, ...name] = report.targetId.split('/');
    await cloudDecideDrop(db!, { id, artistName: name.join('/') }, 'hidden');
  } else await updateDoc(doc(db!, EVENTS, report.targetId), { hidden: true, hiddenAt: Date.now() });
  await deleteDoc(doc(db!, REPORTS, report.id));
}

export async function dismissReport(report: ContentReport): Promise<void> {
  await deleteDoc(doc(db!, REPORTS, report.id));
}
