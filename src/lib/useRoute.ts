import { useCallback, useEffect, useState } from 'react';
import { isRoute, parsePath, routePath, type Route } from '../utils/routes';

/** What each entry of the browser's history keeps */
interface Entry {
  route: Route;
  /** The app opened this one, so going back stays in the app */
  inside: boolean;
}

const entry = () => history.state as Entry | null;
const here = () => {
  const route = entry()?.route;
  return isRoute(route) ? route : parsePath(location.pathname);
};
/** The test addresses (/?estante=30) go on while the app is being developed */
const query = () => (import.meta.env.DEV && location.pathname !== '/resgatar' ? location.search : '');

/** The current screen, kept in the browser's history: the phone's back button returns one screen. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(here);

  useEffect(() => {
    history.replaceState({ route, inside: entry()?.inside ?? false } satisfies Entry, '', routePath(route) + query());
    const onBack = () => setRoute(here());
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  /** `instead`: the new screen takes this one's place, so going back skips it */
  const go = useCallback((next: Route, instead = false) => {
    const current = entry()?.route;
    const same = current !== undefined && routePath(current) === routePath(next);
    const state: Entry = { route: next, inside: same || instead ? (entry()?.inside ?? false) : true };
    if (same || instead) history.replaceState(state, '', routePath(next) + query());
    else history.pushState(state, '', routePath(next) + query());
    setRoute(next);
  }, []);

  /** Back to where the person was; who came straight from a link goes to `otherwise`. */
  const back = useCallback((otherwise: Route) => {
    if (entry()?.inside) history.back();
    else {
      history.replaceState({ route: otherwise, inside: false } satisfies Entry, '', routePath(otherwise) + query());
      setRoute(otherwise);
    }
  }, []);

  return { route, go, back };
}
