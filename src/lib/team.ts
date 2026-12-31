import { isDemoMode, isFirebaseEnabled } from './firebase';
import { useAuth } from './auth';

/**
 * Only the TN1 team publishes releases and events. With the database on, the
 * team is the `admins` collection (and firestore.rules enforces it). In the
 * demo everything stays in this browser, so opening the app once with
 * `?equipe=1` shows the publishing tools here (`?equipe=0` hides them again).
 */
const KEY = 'tn1.equipe';

function readLocalTeam(): boolean {
  try {
    const flag = new URLSearchParams(location.search).get('equipe');
    if (flag !== null) localStorage.setItem(KEY, flag === '0' ? '0' : '1');
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

const localTeam = isDemoMode && readLocalTeam();

export function useIsTeam(): boolean {
  const { isAdmin } = useAuth();
  return isFirebaseEnabled ? isAdmin : localTeam;
}
