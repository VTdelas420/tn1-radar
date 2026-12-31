import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { isFirebaseEnabled, isUsingEmulators } from './lib/firebase';
import { deleteEvent, loadEvents, saveEvent } from './lib/persistence';
import { ArtistPageView } from './components/ArtistPageView';
import { bringToFront } from './components/CaseStage';
import { useAuth } from './lib/auth';
import { AccountModals } from './components/AccountModals';
import type { MusicProject } from './types/music';
import { LIBRARY_SAMPLE_IDS, TN1_DISCS } from './data/tn1Discs';
import { artistKey, resolveActiveReleases } from './utils/activeReleases';
import { discSlug, findDisc, routePath, type AppTab } from './utils/routes';
import { useRoute } from './lib/useRoute';
import { AreaDock } from './components/AreaDock';
import { MiniPlayer } from './components/MiniPlayer';
import { LibraryView } from './components/LibraryView';
import { TopNav } from './components/TopNav';
import { ProjectDetailView } from './components/ProjectDetailView';
import type { MapSection } from './components/RegionalMapSearch';
import { ShopView } from './components/ShopView';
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
import { listStock } from './lib/ordersStore';
import { autoPix, salesReady } from './lib/sales';
import { loadArtistProfiles, useArtistProfiles } from './lib/artistProfiles';
import { loadShop, useShopState } from './lib/releasesStore';
import { isInShop, releaseDisc } from './types/releases';
import { NO_DROPS, loadDrops, placeDiscId, redeemMusic, type DropsView } from './lib/dropsStore';
import { keepSeen, readSeen } from './lib/seenDrops';
import type { Stock } from './utils/orders';

// What not everyone opens comes only when it is opened: the shop starts sooner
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
  }, []);
  // Once the first screen is there, the map and the scanner come too, so that they open at once
  useEffect(() => {
    const t = setTimeout(() => void loadScanner().then(loadMap).catch(() => {}), 4000);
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
  const projects = useMemo(() => resolveActiveReleases([...TN1_DISCS, ...shop.releases.filter((r) => r.published).map(releaseDisc)]), [shop.releases]);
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
  const selectedProject = (route.disc && findDisc(route.disc, projects)) || null;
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
  // A disc opened right after scanning it, or music just got in a place: it comes to the front of "Meus discos"
  const [scannedDiscId, setScannedDiscId] = useState<string | undefined>(undefined);
  const openScannedDisc = (project: MusicProject) => {
    setScannedDiscId(project.id);
    go({ tab: 'profile' });
  };

  // CDs: the ones this person has, the code that came in a QR link, and the codes screen of a release
  const [ownedCds, setOwnedCds] = useState<OwnedCd[]>([]);
  const [initialCdCode, setInitialCdCode] = useState<string | undefined>(() =>
    opensRedeemLink() ? new URLSearchParams(location.search).get('codigo') ?? undefined : undefined
  );
  const ownedCdByProject = Object.fromEntries(ownedCds.map((c) => [c.projectId, c]));
  /** From the artist's page: to the disc the person has, or to where it is sold */
  const openFromArtist = (disc: MusicProject) => {
    const has = ownedCdByProject[disc.id] !== undefined;
    if (!has && !isInShop(disc.id, shop)) return go({ tab: route.tab, disc: discSlug(disc, projects) });
    bringToFront(has ? 'library' : 'shop', disc.id);
    go({ tab: has ? 'profile' : 'shop' });
  };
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
      return { name, city: discs[0].city, state: discs[0].state, discs: discs.map(({ id, title }) => ({ id, title })), mine: !isFirebaseEnabled || name === account.sellsFor };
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
  // Opening the map or "Meus discos" reads it again: an artist may have sent something
  const showsDrops = activeTab === 'map' || activeTab === 'profile';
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
  const owned = ownedCds.flatMap((cd) => projects.find((p) => p.id === cd.projectId) ?? []);
  const library = [...owned, ...projects.filter((p) => LIBRARY_SAMPLE_IDS.includes(p.id) && !owned.includes(p))];
  const redeemedIds = dropsView.redeemed.map((d) => d.id);
  const placeMusic = dropsView.drops.filter(isPlaceMusic);
  // The dot on the profile goes out as things are seen; what was new when the app opened stays marked in this visit
  const [seenBefore] = useState(readSeen);
  const [seen, setSeen] = useState(seenBefore);
  const markSeen = (ids: string[]) => setSeen((all) => (ids.every((id) => all.includes(id)) ? all : [...new Set([...all, ...ids])]));
  useEffect(() => keepSeen(seen), [seen]);
  const hasNews = unseenDrops(dropsView.drops, library, redeemedIds, seen).length > 0;

  const openMusic = (music: PlaceMusic) => go({ tab: 'map', drop: music.id });
  const closeMusic = () => back({ ...route, drop: undefined });
  const selectedMusic = (route.drop && [...placeMusic, ...dropsView.redeemed].find((d) => d.id === route.drop)) || null;
  const listenToMusic = (music: PlaceMusic) => {
    setScannedDiscId(placeDiscId(music.id));
    go({ tab: 'profile' });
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

  // Every screen opens from the top
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [area, route.disc, route.artist, route.buy, route.order]);

  // Modals
  // The map shows the artists or the events, and remembers which one
  const [mapSection, setMapSection] = useState<MapSection>('artists');
  const [focusedMapProjectId, setFocusedMapProjectId] = useState<string | null>(null);

  // These screens bring their own bar with the back button
  const isInnerPage = Boolean(
    route.order || buyingProject || selectedProject || selectedArtist || ['privacy', 'terms'].includes(activeTab)
  );

  /** An area from the top or from the dock, always on its first screen */
  const openArea = (tab: AppTab) => {
    go({ tab });
    setInitialCdCode(undefined);
    setScannedDiscId(undefined);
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
    bringToFront('library', discId);
    openArea('profile');
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-dvh bg-page text-ink flex flex-col font-sans selection:bg-action selection:text-white">
      {!isInnerPage && <TopNav activeTab={activeTab} setActiveTab={openArea} isTeam={isTeam} />}

      {/* Main Container */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto ${
          activeTab === 'map' && !isInnerPage ? '' : 'px-6 pb-[calc(8rem+var(--mini))]'
        }`}
      >
        <Suspense fallback={<p className="py-20 text-center text-muted">Carregando…</p>}>
        {route.order ? (
          <OrderView id={route.order} onBack={() => back({ tab: 'account' })} />
        ) : buyingProject ? (
          <CheckoutView
            project={buyingProject}
            stock={onSale.find((s) => s.projectId === buyingProject.id)}
            onBack={() => back({ tab: 'shop' })}
            onOrdered={(order) => go({ tab: route.tab, order: order.id }, true)}
          />
        ) : selectedProject ? (
          <ProjectDetailView
            project={selectedProject}
            path={routePath({ tab: activeTab, disc: discSlug(selectedProject, projects) })}
            onBack={() => back({ tab: activeTab })}
            onOpenArtist={() => openArtist(selectedProject.artistName)}
            ownedCd={ownedCdByProject[selectedProject.id]}
            stock={onSale.find((s) => s.projectId === selectedProject.id)}
            hasMusic={dropsView.withMusic.includes(selectedProject.artistName)}
            onBuy={() => openCheckout(selectedProject)}
            onOpenScanner={() => openScanner()}
          />
        ) : selectedArtist ? (
          <ArtistPageView
            name={selectedArtist}
            path={routePath({ tab: activeTab, artist: route.artist })}
            projects={projects}
            onBack={() => back({ tab: activeTab })}
            onOpenDisc={openFromArtist}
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
          /* ESCANEAR CD: the code of each CD puts the release in the person's profile */
          <CdScanView
            projects={projects}
            initialCode={initialCdCode}
            onRedeemed={(cd) => setOwnedCds((prev) => [cd, ...prev.filter((c) => c.projectId !== cd.projectId)])}
            onInitialCodeUsed={() => setInitialCdCode(undefined)}
            onSold={() => void refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err))}
            onOpenLibrary={() => go({ tab: 'profile' })}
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
        ) : activeTab === 'profile' ? (
          <LibraryView
            projects={projects}
            ownedCds={ownedCds}
            library={library}
            placeMusic={dropsView.redeemed}
            fromArtists={{
              drops: dropsView.drops,
              redeemed: redeemedIds,
              isNew: (id) => !seenBefore.includes(id),
              onSeen: markSeen,
              onOpenMusic: openMusic,
              onOpenArtist: openArtist,
            }}
            onOpenScanner={() => openScanner()}
            justScanned={scannedDiscId}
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
        ) : (
          /* HOME: the TN1 discs */
          <ShopView
            projects={inShop}
            ownedCds={ownedCdByProject}
            stock={onSale}
            onMap={dropsView.withMusic}
            onBuy={openCheckout}
            onOpenArtist={(proj) => openArtist(proj.artistName)}
            onOpenScanner={() => openScanner()}
          />
        )}
        </Suspense>
      </main>

      {/* A disc or an artist stays in the area it was opened from */}
      <div className="foot quiet">
        <MiniPlayer onOpen={openPlaying} />
        <AreaDock current={activeTab} onPick={openArea} hasNews={hasNews} isTeam={isTeam} />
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
