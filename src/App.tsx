import React, { useEffect, useState } from 'react';
import { isFirebaseEnabled, isUsingEmulators } from './lib/firebase';
import { deleteEvent, loadEvents, publishEvent, updateEvent } from './lib/persistence';
import { ArtistPageView, type ArtistRef } from './components/ArtistPageView';
import { useAuth } from './lib/auth';
import { AccountModals } from './components/AccountModals';
import { ModerationPanel } from './components/ModerationPanel';
import type { MusicProject } from './types/music';
import { TN1_DISCS } from './data/tn1Discs';
import { artistKey, resolveActiveReleases } from './utils/activeReleases';
import { discSlug, findDisc, routePath, type AppTab } from './utils/routes';
import { useRoute } from './lib/useRoute';
import { TopNav } from './components/TopNav';
import { ProjectDetailView } from './components/ProjectDetailView';
import { RegionalMapSearch } from './components/RegionalMapSearch';
import { ShopView } from './components/ShopView';
import { UserProfileView } from './components/UserProfileView';
import { CheckoutView } from './components/CheckoutView';
import { OrderView } from './components/OrderView';
import { HandSaleView } from './components/HandSaleView';
import { SalesView } from './components/SalesView';
import { PrivacyView } from './components/PrivacyView';
import { TermsView } from './components/TermsView';
import { NewEventModal } from './components/NewEventModal';
import { EventDetailModal } from './components/EventDetailModal';
import type { CityEvent } from './types/events';
import { useIsTeam } from './lib/team';
import { CdScanView } from './components/CdScanView';
import { CdCodesModal } from './components/CdCodesModal';
import { listOwned, type OwnedCd } from './lib/cdStore';
import { listStock } from './lib/ordersStore';
import { salesReady } from './lib/sales';
import type { Stock } from './utils/orders';

/** The discs come with the app (src/data/tn1Discs.ts): there is no screen to publish one. */
const projects = resolveActiveReleases(TN1_DISCS);

/** The QR code of each CD opens …/resgatar?codigo=…, which goes straight to "Escanear CD". */
const opensRedeemLink = () => location.pathname === '/resgatar';

export default function App() {
  const account = useAuth();
  // The screen, the disc, the artist and the event that are open, all in the address
  const { route, go, back } = useRoute();
  const activeTab = route.tab;
  // Only the TN1 team posts events, sees the orders and makes CD codes
  const isTeam = useIsTeam();
  const [isModerationOpen, setIsModerationOpen] = useState(false);
  // Events in the city (triangles on the map), posted by the team
  const [events, setEvents] = useState<CityEvent[]>([]);
  const [isNewEventOpen, setIsNewEventOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CityEvent | null>(null);
  const openArtist = (name: string) => go({ tab: route.tab, artist: artistKey(name) });
  const openEvent = (ev: CityEvent) => go({ ...route, event: ev.id });
  const selectedProject = (route.disc && findDisc(route.disc, projects)) || null;
  const selectedEvent = (route.event && events.find((e) => e.id === route.event)) || null;
  /** The artist (or organiser) of the address, with the account that may be theirs */
  const artistOf = (key: string): ArtistRef | null => {
    const { profile } = account;
    if (profile && artistKey(profile.name) === key) return { uid: profile.uid, name: profile.name };
    const event = events.find((e) => artistKey(e.organizerName) === key);
    const disc = projects.find((p) => artistKey(p.artistName) === key);
    if (!event && !disc) return null;
    return { uid: event?.ownerUid, name: disc?.artistName ?? event!.organizerName };
  };
  const selectedArtist = route.artist ? artistOf(route.artist) : null;
  const buyingProject = (route.buy && findDisc(route.buy, projects)) || null;
  const openCheckout = (p: MusicProject) => go({ tab: route.tab, buy: discSlug(p, projects) });
  const openDisc = (p: MusicProject) => go({ tab: route.tab, disc: discSlug(p, projects) });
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
  const openNewEvent = () => account.requireAccount('event', () => setIsNewEventOpen(true), { artist: true });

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
  // A disc opened right after scanning it: it comes to the front of "Meus discos"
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
  const [cdCodesProject, setCdCodesProject] = useState<MusicProject | null>(null);
  const ownedCdByProject = Object.fromEntries(ownedCds.map((c) => [c.projectId, c]));
  const refreshOwnedCds = () =>
    listOwned()
      .then(setOwnedCds)
      .catch((err) => console.error('Falha ao ler os discos da pessoa:', err));

  // Signing in brings the person's discs; signing out takes them off the screen
  const signedInUid = account.user?.uid;
  useEffect(() => {
    setOwnedCds([]);
    if (!account.loading) refreshOwnedCds();
  }, [signedInUid, account.loading]);

  const [codeToSell, setCodeToSell] = useState<string>();
  // The discs this account may sell in person: the artist's own, or all of them for the team
  const sellable = projects.filter((p) => p.cd && (isTeam || p.artistName === account.sellsFor));
  const canSell = sellable.length > 0;
  // CDs on sale; empty while sales are closed, except for the team, who prepares them
  const [stock, setStock] = useState<Stock[]>([]);
  const refreshStock = () => listStock().then(setStock);
  useEffect(() => {
    if (salesReady || isTeam) refreshStock().catch((err) => console.error('Falha ao ler o estoque:', err));
  }, [isTeam]);
  const onSale = salesReady ? stock : [];

  // Cloud sync status shown in a small toast (only when Firebase is configured)
  const [syncStatus, setSyncStatus] = useState<
    { kind: 'saving' | 'saved' | 'error'; message: string } | null
  >(null);

  useEffect(() => {
    if (syncStatus?.kind !== 'saved') return;
    const t = setTimeout(() => setSyncStatus(null), 3500);
    return () => clearTimeout(t);
  }, [syncStatus]);

  const accountUid = account.profile?.uid ?? null;
  const openScanner = (code?: string) => {
    setInitialCdCode(code);
    go({ tab: 'cd' });
    window.scrollTo({ top: 0 });
  };

  // Every screen opens from the top
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab, route.disc, route.artist, route.buy, route.order]);

  // Modals
  const [focusedMapProjectId, setFocusedMapProjectId] = useState<string | null>(null);

  // These screens bring their own bar with the back button
  const isInnerPage = Boolean(
    route.order || buyingProject || selectedProject || selectedArtist || ['privacy', 'terms'].includes(activeTab) || (activeTab === 'sales' && isTeam) || (activeTab === 'hand' && canSell)
  );

  return (
    <div className="min-h-dvh bg-page text-ink flex flex-col font-sans selection:bg-action selection:text-white">
      {!isInnerPage && (
      <TopNav
        activeTab={activeTab}
        setActiveTab={(tab) => {
          go({ tab });
          setInitialCdCode(undefined);
          setScannedDiscId(undefined);
        }}
        isTeam={isTeam}
        canSell={canSell}
        onOpenNewEvent={openNewEvent}
        onOpenModeration={() => setIsModerationOpen(true)}
        onOpenMyPage={
          account.profile?.role === 'artist'
            ? () => openArtist(account.profile!.name)
            : undefined
        }
      />
      )}

      {/* Main Container */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto ${
          activeTab === 'map' && !isInnerPage ? '' : 'px-6 pb-20'
        }`}
      >
        {route.order ? (
          <OrderView id={route.order} onBack={() => back({ tab: 'profile' })} />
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
            onBuy={() => openCheckout(selectedProject)}
            onOpenScanner={() => openScanner()}
          />
        ) : selectedArtist ? (
          <ArtistPageView
            artist={selectedArtist}
            path={routePath({ tab: activeTab, artist: route.artist })}
            projects={projects}
            events={events}
            viewerUid={accountUid}
            onBack={() => back({ tab: activeTab })}
            onSelectProject={openDisc}
            onOpenEvent={openEvent}
            onEditEvent={(ev) => setEditingEvent(ev)}
            onDeleteEvent={removeEvent}
            isTeam={isTeam}
            onEditProfile={account.enabled ? () => account.openProfileSetup(false) : undefined}
          />
        ) : activeTab === 'map' ? (
          /* The collective's guide to the local scene */
          <RegionalMapSearch
            projects={projects}
            onSelectProject={openDisc}
            focusedProjectId={focusedMapProjectId}
            onClearFocusedProject={() => setFocusedMapProjectId(null)}
            events={events}
            onOpenEvent={openEvent}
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
          <UserProfileView
            projects={projects}
            ownedCds={ownedCds}
            onOpenScanner={() => openScanner()}
            justScanned={scannedDiscId}
            teamReleases={isTeam ? projects : undefined}
            onOpenCdCodes={(proj) => setCdCodesProject(proj)}
            onOpenOrder={(order) => go({ tab: 'profile', order: order.id })}
            onOpenPrivacy={() => go({ tab: 'privacy' })}
            onOpenTerms={() => go({ tab: 'terms' })}
          />
        ) : activeTab === 'hand' ? (
          canSell ? (
            <HandSaleView
              discs={sellable}
              initialCode={codeToSell}
              onInitialCodeUsed={() => setCodeToSell(undefined)}
              onBack={() => back({ tab: 'shop' })}
            />
          ) : (
            <p className="py-20 text-center text-muted">
              {account.loading ? 'Carregando…' : 'Esta tela é só para artistas com disco lançado pela TN1.'}
            </p>
          )
        ) : activeTab === 'privacy' ? (
          <PrivacyView onBack={() => back({ tab: 'shop' })} />
        ) : activeTab === 'terms' ? (
          <TermsView onBack={() => back({ tab: 'shop' })} />
        ) : activeTab === 'sales' ? (
          isTeam ? (
            <SalesView projects={projects} stock={stock} onStockChanged={refreshStock} onBack={() => back({ tab: 'shop' })} />
          ) : (
            <p className="py-20 text-center text-muted">{account.loading ? 'Carregando…' : 'Esta tela é só da equipe.'}</p>
          )
        ) : (
          /* HOME: the TN1 discs */
          <ShopView
            projects={projects}
            ownedCds={ownedCdByProject}
            stock={onSale}
            onBuy={openCheckout}
            onOpenArtist={(proj) => openArtist(proj.artistName)}
            onOpenScanner={() => openScanner()}
          />
        )}
      </main>

      {syncStatus && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] w-max max-w-[calc(100%-2rem)] px-5 py-3 rounded-2xl text-white text-[15px] flex items-center gap-3 ${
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
      {isTeam && isModerationOpen && <ModerationPanel onClose={() => setIsModerationOpen(false)} />}

      {isTeam && cdCodesProject && (
        <CdCodesModal
          project={cdCodesProject}
          onClose={() => setCdCodesProject(null)}
          onTestRedeem={(code) => {
            setCdCodesProject(null);
            openScanner(code);
          }}
          onChanged={refreshOwnedCds}
        />
      )}

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => back({ ...route, event: undefined })}
          onOpenOrganizer={() => openArtist(selectedEvent.organizerName)}
        />
      )}

      {isTeam && (isNewEventOpen || editingEvent) && (
        <NewEventModal
          organizer={account.profile}
          initial={editingEvent}
          onClose={() => {
            setIsNewEventOpen(false);
            setEditingEvent(null);
          }}
          onSaveEvent={(ev, flyer) => {
            if (editingEvent) {
              // Edit: replace in place and save, staying on the current page
              setEditingEvent(null);
              setEvents((prev) => prev.map((e) => (e.id === ev.id ? { ...ev, ownerUid: e.ownerUid } : e)));
              if (isFirebaseEnabled) {
                setSyncStatus({ kind: 'saving', message: 'Salvando o evento…' });
                updateEvent(ev, flyer)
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
            setIsNewEventOpen(false);
            setEvents((prev) => [{ ...ev, ownerUid: account.profile?.uid }, ...prev]);
            go({ tab: 'map' });
            setFocusedEventId(ev.id);
            if (isFirebaseEnabled) {
              setSyncStatus({ kind: 'saving', message: flyer ? 'Enviando o flyer e o evento…' : 'Salvando o evento…' });
              publishEvent(ev, flyer)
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
          }}
        />
      )}

    </div>
  );
}
