import React, { useEffect, useMemo, useState } from 'react';
import { isFirebaseEnabled, isUsingEmulators } from './lib/firebase';
import { deleteEvent, loadCatalog, loadEvents, publishEvent, publishProject, updateEvent, type ReleaseFiles } from './lib/persistence';
import { ArtistPageView, type ArtistRef } from './components/ArtistPageView';
import { useAuth } from './lib/auth';
import { AccountModals } from './components/AccountModals';
import { ModerationPanel } from './components/ModerationPanel';
import { SupportPixModal } from './components/SupportPixModal';
import { MusicProject } from './types/music';
import { TN1_DISCS } from './data/tn1Discs';
import { activateRelease, resolveActiveReleases } from './utils/activeReleases';
import { TopNav } from './components/TopNav';
import { ProjectDetailView } from './components/ProjectDetailView';
import { RegionalMapSearch } from './components/RegionalMapSearch';
import { ShopView } from './components/ShopView';
import { UserProfileView } from './components/UserProfileView';
import { NewProjectModal } from './components/NewProjectModal';
import { NewEventModal } from './components/NewEventModal';
import { EventDetailModal } from './components/EventDetailModal';
import type { CityEvent } from './types/events';
import { useIsTeam } from './lib/team';
import type { AppTab } from './components/TopNav';
import { CdScanView } from './components/CdScanView';
import { CdCodesModal } from './components/CdCodesModal';
import { createPressing, listOwned, type OwnedCd } from './lib/cdStore';
import { loadLocalReleases, saveLocalRelease } from './lib/localReleases';
import { deleteDrop, loadDrops, saveDrop } from './lib/artistDrops';
import { hasDrops, visibleDrops, type ArtistDrop } from './types/artistDrops';
import { NewDropModal } from './components/NewDropModal';
import { DropSheet } from './components/DropSheet';

/** The QR code of each CD opens …/resgatar?codigo=…, which goes straight to "Escanear CD". */
const opensRedeemLink = () => location.pathname === '/resgatar';

export default function App() {
  const account = useAuth();
  // Only the TN1 team publishes releases and events
  const isTeam = useIsTeam();
  const [isModerationOpen, setIsModerationOpen] = useState(false);
  // Publishing needs an artist account (opens login / profile setup first)
  const openNewProject = () => account.requireAccount('publish', () => setIsNewProjectModalOpen(true), { artist: true });
  const [projects, setProjects] = useState<MusicProject[]>(() => resolveActiveReleases(TN1_DISCS));
  // Events in the city (triangles on the map), posted by the team
  const [events, setEvents] = useState<CityEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CityEvent | null>(null);
  const [isNewEventOpen, setIsNewEventOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CityEvent | null>(null);
  // Public page of an artist / organiser (releases, events, bio, Pix)
  const [selectedArtist, setSelectedArtist] = useState<ArtistRef | null>(null);
  const artistOfProject = (p: MusicProject): ArtistRef => ({
    uid: (p as MusicProject & { ownerUid?: string }).ownerUid,
    name: p.artistName,
  });
  // The disc the artist page was opened from, so "voltar" returns to it
  const [artistFrom, setArtistFrom] = useState<MusicProject | null>(null);
  const openArtist = (ref: ArtistRef) => {
    setArtistFrom(selectedProject);
    setSelectedProject(null);
    setSelectedEvent(null);
    setSelectedArtist(ref);
  };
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
  const [selectedProject, setSelectedProject] = useState<MusicProject | null>(null);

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

  // What artists leave on the map. Demo only: with the database on, nothing is loaded
  // until firestore.rules can refuse it to who has no disc by the artist.
  const [drops, setDrops] = useState<ArtistDrop[]>([]);
  const [selectedDrop, setSelectedDrop] = useState<ArtistDrop | null>(null);
  const [isNewDropOpen, setIsNewDropOpen] = useState(false);
  const myDrops = useMemo(() => visibleDrops(drops, ownedCds), [drops, ownedCds]);
  useEffect(() => {
    if (isFirebaseEnabled) return;
    let cancelled = false;
    loadDrops()
      .then((list) => {
        if (!cancelled) setDrops(list);
      })
      .catch((err) => console.error('Falha ao carregar o que os artistas deixaram no mapa:', err));
    return () => {
      cancelled = true;
    };
  }, []);

  // Releases published without the database stay in this browser (with their files)
  const [localReleaseIds, setLocalReleaseIds] = useState<string[]>([]);

  // Signing in brings the person's discs; signing out takes them off the screen
  const signedInUid = account.user?.uid;
  useEffect(() => {
    setOwnedCds([]);
    if (!account.loading) refreshOwnedCds();
  }, [signedInUid, account.loading]);

  useEffect(() => {
    if (opensRedeemLink()) history.replaceState(null, '', '/');
    if (isFirebaseEnabled) return;
    let cancelled = false;
    loadLocalReleases()
      .then((list) => {
        if (cancelled || list.length === 0) return;
        const ids = new Set(list.map((p) => p.id));
        setProjects((prev) => resolveActiveReleases([...list, ...prev.filter((p) => !ids.has(p.id))]));
        setLocalReleaseIds(list.map((p) => p.id));
      })
      .catch((err) => console.error('Falha ao carregar os lançamentos deste navegador:', err));
    return () => {
      cancelled = true;
    };
  }, []);

  // Cloud sync status shown in a small toast (only when Firebase is configured)
  const [syncStatus, setSyncStatus] = useState<
    { kind: 'saving' | 'saved' | 'error'; message: string } | null
  >(null);

  useEffect(() => {
    if (!isFirebaseEnabled) return;
    let cancelled = false;
    loadCatalog(TN1_DISCS)
      .then((catalog) => {
        if (cancelled) return;
        // Keep anything published in this session before the load finished
        setProjects((prev) => {
          const ids = new Set(catalog.map((p) => p.id));
          const unsaved = prev.filter((p) => !ids.has(p.id) && p.id.startsWith('proj-'));
          return [...unsaved, ...catalog];
        });
      })
      .catch((err) => {
        console.error('Falha ao carregar catálogo do Firebase:', err);
        if (!cancelled) setSyncStatus({ kind: 'error', message: 'Não foi possível carregar os lançamentos salvos.' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (syncStatus?.kind !== 'saved') return;
    const t = setTimeout(() => setSyncStatus(null), 3500);
    return () => clearTimeout(t);
  }, [syncStatus]);

  const accountUid = account.profile?.uid ?? null;
  // The collective's discs, plus releases published by this account (or in this browser
  // when there is no database)
  const myReleases = projects.filter(
    (p) => TN1_DISCS.some((d) => d.id === p.id) || (accountUid && p.ownerUid === accountUid) || localReleaseIds.includes(p.id)
  );

  // The discs are the home page (a CD's QR link opens "Escanear CD")
  const [activeTab, setActiveTab] = useState<AppTab>(() => (opensRedeemLink() ? 'cd' : 'shop'));
  const openScanner = (code?: string) => {
    setSelectedProject(null);
    setSelectedArtist(null);
    setInitialCdCode(code);
    setActiveTab('cd');
    window.scrollTo({ top: 0 });
  };

  // Every screen opens from the top
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab, selectedProject?.id, selectedArtist]);

  // Modals
  const [checkoutProject, setCheckoutProject] = useState<MusicProject | null>(null);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState<boolean>(false);
  const [focusedMapProjectId, setFocusedMapProjectId] = useState<string | null>(null);

  return (
    <div className="min-h-dvh bg-page text-ink flex flex-col font-sans selection:bg-action selection:text-white">
      {/* Inner pages (disc, artist) bring their own bar with the back button */}
      {!selectedProject && !selectedArtist && (
      <TopNav
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setSelectedProject(null);
          setSelectedArtist(null);
          setInitialCdCode(undefined);
        }}
        isTeam={isTeam}
        onOpenNewProject={openNewProject}
        onOpenNewEvent={openNewEvent}
        onOpenNewDrop={isFirebaseEnabled ? undefined : () => setIsNewDropOpen(true)}
        onOpenModeration={() => setIsModerationOpen(true)}
        onOpenMyPage={
          account.profile?.role === 'artist'
            ? () => openArtist({ uid: account.profile!.uid, name: account.profile!.name })
            : undefined
        }
      />
      )}

      {/* Main Container */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto ${
          activeTab === 'map' && !selectedProject && !selectedArtist ? '' : 'px-6 pb-20'
        }`}
      >
        {/* If a project detail is open, view it */}
        {selectedProject ? (
          <ProjectDetailView
            project={selectedProject}
            onBack={() => setSelectedProject(null)}
            onOpenArtist={() => openArtist(artistOfProject(selectedProject))}
            ownedCd={ownedCdByProject[selectedProject.id]}
            artistOnMap={hasDrops(drops, selectedProject.artistName)}
            onOpenScanner={() => openScanner()}
          />
        ) : selectedArtist ? (
          <ArtistPageView
            artist={selectedArtist}
            projects={projects}
            events={events}
            viewerUid={accountUid}
            onBack={() => {
              setSelectedArtist(null);
              setSelectedProject(artistFrom);
              setArtistFrom(null);
            }}
            onSelectProject={(proj) => setSelectedProject(proj)}
            onOpenEvent={(ev) => setSelectedEvent(ev)}
            onSupport={(proj) => setCheckoutProject(proj)}
            onEditEvent={(ev) => setEditingEvent(ev)}
            onDeleteEvent={removeEvent}
            isTeam={isTeam}
            onEditProfile={account.enabled ? () => account.openProfileSetup(false) : undefined}
          />
        ) : activeTab === 'map' ? (
          /* The collective's guide to the local scene */
          <RegionalMapSearch
            projects={projects}
            onSelectProject={(proj) => setSelectedProject(proj)}
            focusedProjectId={focusedMapProjectId}
            onClearFocusedProject={() => setFocusedMapProjectId(null)}
            events={events}
            onOpenEvent={(ev) => setSelectedEvent(ev)}
            drops={myDrops}
            onOpenDrop={setSelectedDrop}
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
            onOpenLibrary={() => setActiveTab('profile')}
          />
        ) : activeTab === 'profile' ? (
          <UserProfileView
            projects={projects}
            ownedCds={ownedCds}
            onOpenScanner={() => openScanner()}
            teamReleases={isTeam ? myReleases : undefined}
            onOpenCdCodes={(proj) => setCdCodesProject(proj)}
          />
        ) : (
          /* HOME: the TN1 discs */
          <ShopView
            projects={projects}
            onSelectProject={(proj) => setSelectedProject(proj)}
          />
        )}
      </main>

      {/* Pix support */}
      {checkoutProject && (
        // Launch phase: support goes straight to the artist's Pix key (no payment provider)
        <SupportPixModal project={checkoutProject} onClose={() => setCheckoutProject(null)} />
      )}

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
          onClose={() => setSelectedEvent(null)}
          onOpenOrganizer={() => openArtist({ uid: selectedEvent.ownerUid, name: selectedEvent.organizerName })}
        />
      )}

      {selectedDrop && (
        <DropSheet
          drop={selectedDrop}
          onClose={() => setSelectedDrop(null)}
          onDelete={
            isTeam
              ? () => {
                  const gone = selectedDrop;
                  setSelectedDrop(null);
                  deleteDrop(gone.id)
                    .then(() => {
                      setDrops((prev) => prev.filter((d) => d.id !== gone.id));
                      setSyncStatus({ kind: 'saved', message: 'Tirado do mapa.' });
                    })
                    .catch((err) => {
                      console.error('Falha ao tirar do mapa:', err);
                      setSyncStatus({ kind: 'error', message: 'Não deu para tirar do mapa. Tente de novo.' });
                    });
                }
              : undefined
          }
        />
      )}

      {isTeam && isNewDropOpen && (
        <NewDropModal
          artists={projects
            .filter((p, i) => projects.findIndex((other) => other.artistName === p.artistName) === i)
            .map((p) => ({ name: p.artistName, city: p.city, state: p.state }))}
          onClose={() => setIsNewDropOpen(false)}
          onSave={(drop, files) => {
            setIsNewDropOpen(false);
            saveDrop(drop, files)
              .then((stored) => {
                setDrops((prev) => [stored, ...prev]);
                setSelectedProject(null);
                setSelectedArtist(null);
                setActiveTab('map');
                setSyncStatus({ kind: 'saved', message: `No mapa, só para quem tem um disco de ${stored.artistName}.` });
              })
              .catch((err) => {
                console.error('Falha ao deixar no mapa:', err);
                setSyncStatus({ kind: 'error', message: 'Não deu para guardar. Tente de novo.' });
              });
          }}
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
            setSelectedProject(null);
            setSelectedArtist(null);
            setActiveTab('map');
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

      {/* New Project Modal */}
      {isTeam && isNewProjectModalOpen && (
        <NewProjectModal
          artist={account.profile}
          hasActiveRelease={Boolean(
            account.profile && projects.some((p) => p.ownerUid === account.profile!.uid && p.mapStatus === 'active')
          )}
          onClose={() => setIsNewProjectModalOpen(false)}
          onSaveProject={(newProj, files: ReleaseFiles) => {
            // The new release takes the artist's place on the map; the previous one is archived (kept on their page)
            const mine = { ...newProj, ownerUid: account.profile?.uid ?? newProj.ownerUid, createdAt: Date.now() };
            setProjects((prev) => activateRelease(prev, mine));
            if (!isFirebaseEnabled) {
              // No database: keep the release (and its files) in this browser
              setLocalReleaseIds((prev) => [mine.id, ...prev]);
              saveLocalRelease({ ...mine, mapStatus: 'active' }, files).catch((err) => {
                console.error('Falha ao guardar o lançamento neste navegador:', err);
                setSyncStatus({ kind: 'error', message: 'Não deu para guardar o lançamento neste navegador. Ele some ao recarregar.' });
              });
            }
            if (mine.cd) {
              // One code per CD, ready to print as soon as the release is out
              createPressing(mine, mine.cd.copies)
                .then(() => setCdCodesProject(mine))
                .catch((err) => {
                  console.error('Falha ao gerar os códigos do CD:', err);
                  setSyncStatus({ kind: 'error', message: 'Não deu para gerar os códigos do CD. Tente de novo em Meus discos.' });
                });
            }
            if (isFirebaseEnabled) {
              setSyncStatus({ kind: 'saving', message: 'Publicando o disco…' });
              publishProject(mine, files)
                .then(({ stored, archivedId }) => {
                  // Swap temporary blob: URLs for the permanent ones
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === stored.id
                        ? stored
                        : p.id === archivedId
                          ? { ...p, mapStatus: 'archived' as const }
                          : p
                    )
                  );
                  setSyncStatus({
                    kind: 'saved',
                    message: isUsingEmulators
                      ? 'Lançamento salvo (modo teste local).'
                      : 'Lançamento salvo na nuvem.',
                  });
                })
                .catch((err) => {
                  console.error('Falha ao publicar lançamento:', err);
                  setSyncStatus({
                    kind: 'error',
                    message: 'O lançamento aparece só neste navegador: falhou o envio para a nuvem.',
                  });
                });
            }
            setSelectedProject(null);
            setActiveTab('map');
            setFocusedMapProjectId(newProj.id);
          }}
        />
      )}
    </div>
  );
}
