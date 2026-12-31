import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isFirebaseEnabled, isUsingEmulators } from './lib/firebase';
import { deleteEvent, loadEvents, saveEvent } from './lib/persistence';
import { ArtistPageView } from './components/ArtistPageView';
import { bringToFront } from './components/CaseStage';
import { useAuth } from './lib/auth';
import { AccountModals } from './components/AccountModals';
import type { MusicProject } from './types/music';
import { TN1_DISCS } from './data/tn1Discs';
import { artistKey, resolveActiveReleases } from './utils/activeReleases';
import { discSlug, findDisc, routePath, type AppTab, type Route } from './utils/routes';
import { useRoute } from './lib/useRoute';
import { sampleIds, useDiscList } from './lib/discList';
import { AreaDock } from './components/AreaDock';
import { MiniPlayer } from './components/MiniPlayer';
import { DiscsView } from './components/DiscsView';
import type { FreshDisc } from './components/NewDisc';
import { OpenDisc } from './components/OpenDisc';
import { TopNav } from './components/TopNav';
import type { MapSection } from './components/RegionalMapSearch';
import { UserProfileView } from './components/UserProfileView';
import { CheckoutView } from './components/CheckoutView';
import { DropSheet } from './components/DropSheet';
import { StockControl } from './components/StockControl';
import { InShop, Releases } from './components/ShopTools';
import { EventDetailModal } from './components/EventDetailModal';
import { isPlaceMusic, unseenDrops, type PlaceMusic } from './types/artistDrops';
import type { CityEvent } from './types/events';
import { useIsTeam } from './lib/team';
import { listOwned, type OwnedCd } from './lib/cdStore';
import { listMyOrders, listStock } from './lib/ordersStore';
import { autoPix, salesReady } from './lib/sales';
import { loadArtistProfiles, useArtistProfiles } from './lib/artistProfiles';
import { loadDiscOpenings, useDiscOpenings, withOpening } from './lib/discOpenings';
import { loadShop, useShopState } from './lib/releasesStore';
import { isInShop, releaseDisc } from './types/releases';
import { NO_DROPS, loadDrops, placeDisc, placeDiscId, redeemMusic, usePlaceCovers, type DropsView } from './lib/dropsStore';
import { keepSeen, readSeen } from './lib/seenDrops';
import { boughtOrder, type Order, type Stock } from './utils/orders';

// Each screen comes when it is opened, and the main ones a little before (below)
const loadMap = () => import('./components/RegionalMapSearch');
const loadScanner = () => import('./components/CdScanView');
const RegionalMapSearch = lazy(() => loadMap().then((m) => ({ default: m.RegionalMapSearch })));
const CdScanView = lazy(() => loadScanner().then((m) => ({ default: m.CdScanView })));
const ForFansView = lazy(() => import('./components/ForFansView').then((m) => ({ default: m.ForFansView })));
const OrderView = lazy(() => import('./components/OrderView').then((m) => ({ default: m.OrderView })));
const HandSaleView = lazy(() => import('./components/HandSaleView').then((m) => ({ default: m.HandSaleView })));
const SalesView = lazy(() => import('./components/SalesView').then((m) => ({ default: m.SalesView })));
const PrivacyView = lazy(() => import('./components/PrivacyView').then((m) => ({ default: m.PrivacyView })));
const TermsView = lazy(() => import('./components/TermsView').then((m) => ({ default: m.TermsView })));
const NewEventModal = lazy(() => import('./components/NewEventModal').then((m) => ({ default: m.NewEventModal })));
const ModerationPanel = lazy(() => import('./components/ModerationPanel').then((m) => ({ default: m.ModerationPanel })));

/** The QR code of each CD opens …/resgatar?codigo=…, which goes straight to "Escanear CD". */
const opensRedeemLink = () => location.pathname === '/resgatar';

export default function App() {
  const account = useAuth();
  // Names and photos the artists chose: a change here draws every screen again
  useArtistProfiles();
  useEffect(() => {
    loadArtistProfiles().catch((err) => console.error('Falha ao ler os perfis dos artistas:', err));
    loadDiscOpenings().catch((err) => console.error('Falha ao ler as faixas abertas:', err));
  }, []);
  // Once the first screen is there, the others come too, so that they open at once
  useEffect(() => {
    const t = setTimeout(() => void loadMap().then(() => import('./lib/caseScene')).then(loadScanner).catch(() => {}), 4000);
    return () => clearTimeout(t);
  }, []);
  // The screen, the disc, the artist and the event that are open, all in the address
  const { route, go, back } = useRoute();
  const activeTab = route.tab;
  // These open inside the profile, under their tile (TeamTools), with an address of their own
  const area = activeTab === 'sales' || activeTab === 'hand' || activeTab === 'fans' ? 'account' : activeTab;
  // Only the TN1 team posts events, sees the orders and makes CD codes
  const isTeam = useIsTeam();
  // The discs that come with the app and the ones the team put in the shop. One taken out of it stays for who has it.
  const shop = useShopState();
  const openings = useDiscOpenings();
  const projects = useMemo(
    () => resolveActiveReleases([...TN1_DISCS, ...shop.releases.filter((r) => r.published).map(releaseDisc)]).map((d) => withOpening(d, openings)),
    [shop.releases, openings]
  );
  const inShop = useMemo(() => projects.filter((p) => isInShop(p.id, shop)), [projects, shop]);
  /** Whose discs are in the app: they can send things to who has them */
  const discArtists = useMemo(() => [...new Set(projects.filter((p) => p.cd).map((p) => p.artistName))], [projects]);
  useEffect(() => {
    if (!account.loading) loadShop(isTeam).catch((err) => console.error('Falha ao ler a Loja:', err));
  }, [isTeam, account.loading]);
  // Events in the city (triangles on the map), posted by the team
  const [events, setEvents] = useState<CityEvent[]>([]);
  const [editingEvent, setEditingEvent] = useState<CityEvent | null>(null);
  const openArtist = (name: string) => go({ tab: route.tab, artist: artistKey(name) });
  const openEvent = (ev: CityEvent) => go({ ...route, event: ev.id });
  const selectedEvent = (route.event && events.find((e) => e.id === route.event)) || null;
  const selectedArtist = route.artist && projects.find((p) => artistKey(p.artistName) === route.artist)?.artistName;
  const buyingProject = (route.buy && findDisc(route.buy, projects)) || null;
  const openCheckout = (p: MusicProject) => go({ tab: route.tab, buy: discSlug(p, projects) });
  const removeEvent = (ev: CityEvent) => {
    setEvents((prev) => prev.filter((e) => e.id !== ev.id));
    if (isFirebaseEnabled) {
      deleteEvent(ev.id)
        .then(() => setSyncStatus({ kind: 'saved', message: 'Evento apagado.' }))
        .catch((err) => {
          console.error('Falha ao apagar evento:', err);
          setEvents((prev) => [ev, ...prev]);
          setSyncStatus({ kind: 'error', message: 'Não deu para apagar o evento. Tente de novo.' });
        });
    }
  };
  const [focusedEventId, setFocusedEventId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadEvents()
      .then((list) => {
        if (cancelled) return;
        setEvents((prev) => {
          const ids = new Set(list.map((e) => e.id));
          return [...prev.filter((e) => !ids.has(e.id)), ...list];
        });
      })
      .catch((err) => console.error('Falha ao carregar eventos:', err));
    return () => {
      cancelled = true;
    };
  }, []);
  // CDs: the ones this person has, the code that came in a QR link, and the codes screen of a release
  const [ownedCds, setOwnedCds] = useState<OwnedCd[]>([]);
  const [initialCdCode, setInitialCdCode] = useState<string | undefined>(() =>
    opensRedeemLink() ? new URLSearchParams(location.search).get('codigo') ?? undefined : undefined
  );
  const ownedCdByProject = Object.fromEntries(ownedCds.map((c) => [c.projectId, c]));
  const [isSearching, setIsSearching] = useState(false);
  // The phone's back button leaves the list: the search does not wait there
  useEffect(() => setIsSearching(false), [route]);
  /** At once, still inside the tap: iPhones only open the keyboard then */
  const openSearch = () => flushSync(() => setIsSearching(true));
  const refreshOwnedCds = () =>
    listOwned()
      .then(setOwnedCds)
      .catch((err) => console.error('Falha ao ler os discos da pessoa:', err));

  // Signing in brings the person's discs; signing out takes them off the screen
  const signedInUid = account.user?.uid;
  // Another account came in: nothing the team had open comes back for it
  useEffect(() => setEditingEvent(null), [signedInUid]);
  useEffect(() => {
    setOwnedCds([]);
    if (!account.loading) refreshOwnedCds();
  }, [signedInUid, account.loading]);

  const [codeToSell, setCodeToSell] = useState<string>();
  // The discs this account may sell in person: the artist's own, or all of them for the team
  const sellable = projects.filter((p) => p.cd && (isTeam || p.artistName === account.sellsFor));
  const canSell = sellable.length > 0;
  // The artist of this account has an area of their own, where the team also corrects any profile. Without the database there are no accounts: the team tries it all.
  const fansOf = discArtists
    .filter((name) => isTeam || name === account.sellsFor)
    .map((name) => {
      const discs = projects.filter((p) => p.cd && p.artistName === name);
      return { name, city: discs[0].city, state: discs[0].state, discs, mine: !isFirebaseEnabled || name === account.sellsFor };
    });
  const hasFans = fansOf.length > 0;
  /** The artist whose profile the area opens on, when someone comes from their page */
  const [editingArtist, setEditingArtist] = useState<string>();
  // What the artists sent, for who has a disc by them
  const [dropsView, setDropsView] = useState<DropsView>(NO_DROPS);
  const [dropsRead, setDropsRead] = useState(0);
  const refreshDrops = () => setDropsRead((n) => n + 1);
  // Another account: nothing from the one before stays on the screen
  useEffect(() => setDropsView((view) => ({ ...NO_DROPS, withMusic: view.withMusic })), [signedInUid]);
  // Opening the map or the discs reads it again: an artist may have sent something
  const showsDrops = activeTab === 'map' || activeTab === 'discs' ? activeTab : '';
  useEffect(() => {
    if (account.loading) return;
    let current = true;
    loadDrops({ artists: discArtists, owned: ownedCds, artist: account.sellsFor ?? undefined, isTeam })
      .then((view) => current && setDropsView(view))
      .catch((err) => console.error('Falha ao ler o que os artistas mandaram:', err));
    return () => {
      current = false;
    };
  }, [ownedCds, account.sellsFor, account.loading, signedInUid, isTeam, dropsRead, showsDrops, discArtists]);
  // The person's discs: the CDs in the account, everyone's in the test phase, and the music got in places of the city
  const covers = usePlaceCovers(dropsView.redeemed, true);
  const library = useMemo(() => {
    const owned = ownedCds.flatMap((cd) => projects.find((p) => p.id === cd.projectId) ?? []);
    const samples = projects.filter((p) => sampleIds.includes(p.id) && !owned.includes(p));
    return [...owned, ...samples, ...dropsView.redeemed.flatMap((m) => (covers[m.id] ? placeDisc(m, covers[m.id]) : []))];
  }, [ownedCds, projects, dropsView.redeemed, covers]);
  const list = useDiscList(library, inShop, route.disc !== undefined);
  const { discs } = list;
  /** A disc may be open without being on the list: the team took it out of the shop */
  const allDiscs = [...discs, ...projects.filter((p) => discs.every((d) => d.id !== p.id))];
  const selectedDisc = (route.disc && findDisc(route.disc, allDiscs)) || null;
  /** The discs are on the screen: from their area, or one of them opened from somewhere else */
  const onDiscs = !route.order && !buyingProject && (selectedDisc !== null || (activeTab === 'discs' && !selectedArtist));
  /** One the team took out of the shop is alone on its screen */
  const isListed = selectedDisc === null || discs.includes(selectedDisc);
  const discRoute = (disc: MusicProject): Route => ({ tab: route.tab, disc: discSlug(disc, allDiscs) });
  // The disc in the address comes to the front
  useEffect(() => {
    if (selectedDisc) bringToFront('discs', selectedDisc.id);
  }, [selectedDisc?.id]);
  /** Takes a disc from wherever it is */
  const openDisc = (disc: MusicProject) => (onDiscs && isListed ? bringToFront('discs', disc.id) : go(discRoute(disc)));
  /** The person passed to another: if the address has a disc it follows, and there is still one way back */
  const passToDisc = (disc: MusicProject) => go(discRoute(disc), true);
  // A code has just opened this disc: first its plastic comes off, then the artist's video, then the songs. Who asks for less movement finds it open
  const [fresh, setFresh] = useState<FreshDisc | undefined>(() => {
    // Only on this computer: /disco/braxilia?plastico=1 opens it in its plastic again
    const again = import.meta.env.DEV && new URLSearchParams(location.search).has('plastico') && selectedDisc;
    return again ? { id: again.id, step: 'wrapped' } : undefined;
  });
  const openScannedDisc = (disc: MusicProject) => {
    setFresh({ id: disc.id, step: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'mine' : 'wrapped' });
    go({ tab: 'discs', disc: discSlug(disc, allDiscs) }, true);
  };
  // Discs from before the example catalogue was removed are not real CDs
  const missing = ownedCds.filter((cd) => !cd.projectTitle.startsWith('[DEMO]') && projects.every((p) => p.id !== cd.projectId));
  const redeemedIds = dropsView.redeemed.map((d) => d.id);
  const placeMusic = dropsView.drops.filter(isPlaceMusic);
  // The dot on the discs goes out as things are seen; what was new when the app opened stays marked in this visit
  const [seenBefore] = useState(readSeen);
  const [seen, setSeen] = useState(seenBefore);
  const markSeen = (ids: string[]) => setSeen((all) => (ids.every((id) => all.includes(id)) ? all : [...new Set([...all, ...ids])]));
  useEffect(() => keepSeen(seen), [seen]);
  const hasNew = (disc: MusicProject) => list.isMine(disc) && unseenDrops(dropsView.drops, [disc], redeemedIds, seen).length > 0;
  const discWithNews = library.find(hasNew);

  const openMusic = (music: PlaceMusic) => go({ tab: 'map', drop: music.id });
  const closeMusic = () => back({ ...route, drop: undefined });
  const selectedMusic = (route.drop && [...placeMusic, ...dropsView.redeemed].find((d) => d.id === route.drop)) || null;
  const listenToMusic = (music: PlaceMusic) => {
    // Its cover may still be on the way: the disc opens as soon as it comes
    go({ tab: 'discs', disc: placeDiscId(music.id) });
  };
  /** The person is in the place. Without an account it asks for one first: that is where the music stays. */
  const redeem = (music: PlaceMusic) =>
    new Promise<void>((done) => {
      account.requireAccount('place', () => {
        redeemMusic(music)
          .then(() => {
            setDropsView((view) => ({ ...view, redeemed: [music, ...view.redeemed.filter((d) => d.id !== music.id)] }));
            refreshDrops();
            listenToMusic(music);
          })
          .catch((err) => {
            console.error('Falha ao guardar a música:', err);
            setSyncStatus({ kind: 'error', message: 'Não deu para guardar a música. Veja a internet e tente de novo.' });
          })
          .finally(done);
      });
      // The login window took over, and may be closed without an answer
      if (account.enabled && !account.user) done();
    });
  // CDs on sale; empty while sales are closed, except for the team, who prepares them
  const [stock, setStock] = useState<Stock[]>([]);
  /** Goes up when the team moves copies: the stock is counted again */
  const [codesRound, setCodesRound] = useState(0);
  const refreshStock = () => listStock().then(setStock);
  useEffect(() => {
    if (salesReady || isTeam) refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err));
  }, [isTeam]);
  // Whoever comes back from an order may have taken the last CD
  useEffect(() => {
    if (autoPix && !route.order) refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err));
  }, [route.order]);
  const onSale = salesReady ? stock.filter((s) => isInShop(s.projectId, shop)) : [];

  /** For the sticker on the plastic; none on a disc that cannot be bought */
  const priceOf = (disc: MusicProject) => {
    if (!disc.cd) return 0;
    const sold = onSale.find((s) => s.projectId === disc.id);
    return sold && sold.available < 1 ? 0 : sold?.priceBrl ?? disc.priceBrl;
  };

  // What the person bought: a disc on its way says so, instead of being sold again
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  useEffect(() => setMyOrders([]), [signedInUid]);
  useEffect(() => {
    if (!salesReady || account.loading || route.order) return;
    let current = true;
    listMyOrders()
      .then((orders) => current && setMyOrders(orders))
      .catch((err) => console.error('Falha ao ler os pedidos:', err));
    return () => {
      current = false;
    };
  }, [signedInUid, account.loading, route.order, onDiscs]);

  // Cloud sync status shown in a small toast (only when Firebase is configured)
  const [syncStatus, setSyncStatus] = useState<
    { kind: 'saving' | 'saved' | 'error'; message: string } | null
  >(null);

  useEffect(() => {
    if (syncStatus?.kind !== 'saved') return;
    const t = setTimeout(() => setSyncStatus(null), 3500);
    return () => clearTimeout(t);
  }, [syncStatus]);

  const openScanner = (code?: string) => {
    setInitialCdCode(code);
    go({ tab: 'cd' });
    window.scrollTo({ top: 0 });
  };

  // Every screen opens from the top. Passing from one open disc to the next is the same screen
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [area, onDiscs, route.artist, route.buy, route.order]);

  // Modals
  // The map shows the artists or the events, and remembers which one
  const [mapSection, setMapSection] = useState<MapSection>('artists');
  const [focusedMapProjectId, setFocusedMapProjectId] = useState<string | null>(null);

  // These screens bring their own bar with the back button
  const isInnerPage = Boolean(
    route.order || buyingProject || (selectedArtist && !selectedDisc) || ['privacy', 'terms'].includes(activeTab)
  );

  /** An area from the top or from the dock, always on its first screen */
  const openArea = (tab: AppTab) => {
    // The dot in the dock says there is something new: the list shows on which disc
    if (tab === 'discs' && discWithNews) bringToFront('discs', discWithNews.id);
    go({ tab });
    setInitialCdCode(undefined);
    setFresh(undefined);
    setEditingArtist(undefined);
  };

  /** A new event goes to the map; an edited one changes where it is */
  const keepEvent = (ev: CityEvent) => {
    if (editingEvent) {
      // Edit: replace in place and save, staying on the current page
      setEditingEvent(null);
      setEvents((prev) => prev.map((e) => (e.id === ev.id ? ev : e)));
      if (isFirebaseEnabled) {
        setSyncStatus({ kind: 'saving', message: 'Salvando o evento…' });
        saveEvent(ev)
          .then((stored) => {
            setEvents((prev) => prev.map((e) => (e.id === stored.id ? stored : e)));
            setSyncStatus({ kind: 'saved', message: 'Evento atualizado.' });
          })
          .catch((err) => {
            console.error('Falha ao atualizar evento:', err);
            setSyncStatus({ kind: 'error', message: 'Não deu para salvar as alterações. Tente de novo.' });
          });
      }
      return;
    }
    setEvents((prev) => [ev, ...prev]);
    go({ tab: 'map' });
    setFocusedEventId(ev.id);
    if (isFirebaseEnabled) {
      setSyncStatus({ kind: 'saving', message: 'Salvando o evento…' });
      saveEvent(ev)
        .then((stored) => {
          setEvents((prev) => prev.map((e) => (e.id === stored.id ? stored : e)));
          setSyncStatus({
            kind: 'saved',
            message: isUsingEmulators ? 'Evento salvo (modo teste local).' : 'Evento publicado no mapa.',
          });
        })
        .catch((err) => {
          console.error('Falha ao publicar evento:', err);
          setSyncStatus({ kind: 'error', message: 'O evento aparece só neste navegador: falhou o envio.' });
        });
    }
  };

  /** From the small player to the disc that is playing */
  const openPlaying = (discId: string) => {
    const disc = discs.find((d) => d.id === discId);
    // One that is not on the list is alone on its screen: the other cannot come beside it
    if (disc && selectedDisc && !discs.includes(selectedDisc)) passToDisc(disc);
    else if (disc && onDiscs) openDisc(disc);
    // It is the discs' area, whatever screen the person comes from
    else if (disc) go({ ...discRoute(disc), tab: 'discs' });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-dvh bg-page text-ink flex flex-col font-sans selection:bg-action selection:text-white">
      {!isInnerPage && (
        <TopNav
          activeTab={activeTab}
          setActiveTab={openArea}
          isTeam={isTeam}
          onSearch={onDiscs ? openSearch : undefined}
          onBack={selectedDisc && (activeTab !== 'discs' || !isListed) ? () => back({ tab: activeTab }) : undefined}
        />
      )}

      {/* Main Container */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto ${
          activeTab === 'map' && !isInnerPage && !selectedDisc ? '' : 'px-6 pb-[calc(8rem+var(--mini))]'
        }`}
      >
        <Suspense fallback={<p className="py-20 text-center text-muted">Carregando…</p>}>
        {route.order ? (
          <OrderView id={route.order} onBack={() => back({ tab: 'account' })} />
        ) : buyingProject ? (
          <CheckoutView
            project={buyingProject}
            stock={onSale.find((s) => s.projectId === buyingProject.id)}
            onBack={() => back({ tab: 'discs', disc: route.buy })}
            onOrdered={(order) => go({ tab: route.tab, order: order.id }, true)}
          />
        ) : onDiscs ? (
          /* The TN1 discs */
          <DiscsView
            key={isListed ? 'list' : selectedDisc.id}
            list={isListed ? list : { ...list, discs: [selectedDisc], places: [[0]] }}
            startId={selectedDisc?.id}
            onFront={(disc) => selectedDisc && passToDisc(disc)}
            priceOf={priceOf}
            cdOf={(disc) => ownedCdByProject[disc.id]}
            fresh={fresh}
            onFresh={(step) => setFresh((was) => was && { ...was, step })}
            missing={missing}
            onOpenArtist={openArtist}
            isSearching={isSearching}
            onCloseSearch={() => setIsSearching(false)}
            page={(disc) => (
              <OpenDisc
                disc={disc}
                isMine={list.isMine(disc)}
                path={routePath(discRoute(disc))}
                cd={ownedCdByProject[disc.id]}
                fromArtists={{
                  drops: dropsView.drops,
                  redeemed: redeemedIds,
                  isNew: (id) => !seenBefore.includes(id),
                  onSeen: markSeen,
                  onOpenMusic: openMusic,
                }}
                justScanned={fresh?.id === disc.id}
                stock={onSale.find((s) => s.projectId === disc.id)}
                hasMusic={dropsView.withMusic.includes(disc.artistName)}
                order={boughtOrder(myOrders, disc.id)}
                onOpenOrder={(order) => go({ tab: route.tab, order: order.id })}
                onBuy={() => openCheckout(disc)}
                onOpenScanner={() => openScanner()}
              />
            )}
          />
        ) : selectedArtist ? (
          <ArtistPageView
            name={selectedArtist}
            path={routePath({ tab: activeTab, artist: route.artist })}
            projects={projects}
            onBack={() => back({ tab: activeTab })}
            onOpenDisc={openDisc}
            onEdit={
              fansOf.some((a) => a.name === selectedArtist)
                ? () => {
                    setEditingArtist(selectedArtist);
                    go({ tab: 'fans' });
                  }
                : undefined
            }
          />
        ) : activeTab === 'map' ? (
          /* The collective's guide to the local scene */
          <RegionalMapSearch
            projects={projects}
            section={mapSection}
            onSection={setMapSection}
            onOpenArtist={(p) => {
              // Coming back, the map opens on this artist again
              setFocusedMapProjectId(p.id);
              openArtist(p.artistName);
            }}
            focusedProjectId={focusedMapProjectId}
            onClearFocusedProject={() => setFocusedMapProjectId(null)}
            events={events}
            onOpenEvent={openEvent}
            music={placeMusic}
            onOpenMusic={openMusic}
            focusedEventId={focusedEventId}
            onClearFocusedEvent={() => setFocusedEventId(null)}
          />
        ) : activeTab === 'cd' ? (
          /* ESCANEAR CD: the code of each CD makes the disc the person's */
          <CdScanView
            projects={projects}
            initialCode={initialCdCode}
            onRedeemed={(cd) => setOwnedCds((prev) => [cd, ...prev.filter((c) => c.projectId !== cd.projectId)])}
            onInitialCodeUsed={() => setInitialCdCode(undefined)}
            onSold={() => void refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err))}
            onOpenLibrary={() => go({ tab: 'discs' })}
            onSell={
              canSell
                ? (code) => {
                    setCodeToSell(code);
                    go({ tab: 'hand' });
                  }
                : undefined
            }
            onOpenDisc={openScannedDisc}
          />
        ) : (activeTab === 'sales' && !isTeam) || (activeTab === 'hand' && !canSell) || (activeTab === 'fans' && !hasFans) ? (
          <p className="py-20 text-center text-muted">
            {account.loading
              ? 'Carregando…'
              : activeTab === 'sales'
                ? 'Esta tela é só da equipe.'
                : 'Esta tela é só para artistas com disco lançado pela TN1.'}
          </p>
        ) : area === 'account' ? (
          <UserProfileView
            tools={{
              isTeam,
              tab: activeTab,
              // One takes the place of the other, so going back closes it
              onTab: (tab) => go({ tab }, activeTab !== 'account'),
              artistArea: hasFans && (
                <ForFansView
                  artists={fansOf}
                  editing={editingArtist}
                  onOpenPage={openArtist}
                  onSellInPerson={isTeam ? undefined : () => go({ tab: 'hand' }, true)}
                  onChanged={refreshDrops}
                />
              ),
              handSale: canSell && (
                <HandSaleView
                  discs={sellable}
                  fromShop={isTeam}
                  onSold={() => void refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err))}
                  initialCode={codeToSell} onInitialCodeUsed={() => setCodeToSell(undefined)} />
              ),
              sales: <SalesView projects={projects} stock={stock} onStockChanged={async () => {
                // A CD given back leaves the library too
                refreshOwnedCds();
                await refreshStock();
              }} onDropsChanged={refreshDrops} />,
              stock: <StockControl projects={projects.filter((p) => p.cd)} stock={stock} round={codesRound} onSaved={refreshStock} />,
              inShop: <InShop discs={projects} />,
              releases: <Releases discs={projects} />,
              newEvent: (close) => <NewEventModal inline onClose={close} onSaveEvent={keepEvent} />,
              moderation: <ModerationPanel />,
              discs: projects,
              counted: stock,
              onTestRedeem: openScanner,
              onCodesChanged: () => {
                refreshOwnedCds();
                setCodesRound((round) => round + 1);
                refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err));
              },
            }}
            onOpenOrder={(order) => go({ tab: 'account', order: order.id })}
          />
        ) : activeTab === 'privacy' ? (
          <PrivacyView onBack={() => back({ tab: 'account' })} />
        ) : activeTab === 'terms' ? (
          <TermsView onBack={() => back({ tab: 'account' })} />
        ) : null}
        </Suspense>
      </main>

      {/* A disc or an artist stays in the area it was opened from */}
      <div className="foot quiet">
        <MiniPlayer onOpen={openPlaying} />
        <AreaDock current={onDiscs ? 'discs' : activeTab} onPick={openArea} hasNews={discWithNews !== undefined} isTeam={isTeam} />
      </div>

      {syncStatus && (
        <div
          role="status"
          className={`fixed bottom-[calc(env(safe-area-inset-bottom,0px)+6rem+var(--mini))] left-1/2 -translate-x-1/2 z-[60] w-max max-w-[calc(100%-2rem)] px-5 py-3 rounded-2xl text-white text-[15px] flex items-center gap-3 ${
            syncStatus.kind === 'error'
              ? 'bg-red-700'
              : 'bg-action'
          }`}
        >
          <span>{syncStatus.message}</span>
          {syncStatus.kind === 'error' && (
            <button
              onClick={() => setSyncStatus(null)}
              className="min-w-[44px] min-h-[44px] -my-3 -mr-3"
              aria-label="Fechar aviso"
            >
              ×
            </button>
          )}
        </div>
      )}

      <AccountModals />
      <Suspense fallback={null}>
      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => back({ ...route, event: undefined })}
          onEdit={isTeam ? () => setEditingEvent(selectedEvent) : undefined}
          onDelete={
            isTeam
              ? () => {
                  back({ ...route, event: undefined });
                  removeEvent(selectedEvent);
                }
              : undefined
          }
        />
      )}

      {selectedMusic && (
        <DropSheet
          key={selectedMusic.id}
          drop={selectedMusic}
          redeemed={redeemedIds.includes(selectedMusic.id)}
          isTeam={isTeam}
          canReport={selectedMusic.artistName !== account.sellsFor}
          onRedeem={() => redeem(selectedMusic)}
          onListen={() => listenToMusic(selectedMusic)}
          onHidden={() => {
            closeMusic();
            refreshDrops();
          }}
          onClose={closeMusic}
        />
      )}

      {isTeam && editingEvent && (
        <NewEventModal initial={editingEvent} onClose={() => setEditingEvent(null)} onSaveEvent={keepEvent} />
      )}
      </Suspense>
    </div>
  );
}
