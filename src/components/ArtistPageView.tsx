import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { eventWhen, isEventHappening, isEventVisible, nextStart, type CityEvent } from '../types/events';
import type { AccountProfile } from '../lib/auth';
import { fetchPublicProfile } from '../lib/persistence';
import { artistKey, newestFirst } from '../utils/activeReleases';
import { discFacts } from '../utils/discFacts';
import { DiscGrid } from './DiscGrid';
import { iconButton, PageBar, ShareButton } from './PageBar';

/** Who the page is about: a name and, if known, an account that may be theirs. */
export interface ArtistRef {
  uid?: string;
  name: string;
}

interface ArtistPageViewProps {
  artist: ArtistRef;
  /** This page's address, to share */
  path: string;
  projects: MusicProject[];
  events: CityEvent[];
  /** The signed-in account's uid: on its own page, the profile and events can be edited */
  viewerUid?: string | null;
  onBack: () => void;
  onSelectProject: (project: MusicProject) => void;
  onOpenEvent: (event: CityEvent) => void;
  onEditEvent: (event: CityEvent) => void;
  onDeleteEvent: (event: CityEvent) => void;
  onEditProfile?: () => void;
  /** The TN1 team can edit and delete its own events */
  isTeam: boolean;
}

const LINK_LABELS: [keyof NonNullable<AccountProfile['links']>, string][] = [
  ['spotify', 'Spotify'],
  ['youtube', 'YouTube'],
  ['instagram', 'Instagram'],
  ['soundcloud', 'SoundCloud'],
  ['bandcamp', 'Bandcamp'],
];

const isWebLink = (url?: string): url is string => !!url && /^https?:\/\//i.test(url);

/** An artist (or whoever organises events): name, links, discs and events. No counts. */
export const ArtistPageView: React.FC<ArtistPageViewProps> = ({
  artist,
  path,
  projects,
  events,
  viewerUid,
  onBack,
  onSelectProject,
  onOpenEvent,
  onEditEvent,
  onDeleteEvent,
  onEditProfile,
  isTeam,
}) => {
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setAccount(null);
    if (artist.uid) fetchPublicProfile(artist.uid).then((p) => !cancelled && setAccount(p));
    return () => {
      cancelled = true;
    };
  }, [artist.uid]);

  const key = artistKey(artist.name);
  // The team publishes for every artist: the account's bio and links are only shown when it is this artist's
  const profile = account && artistKey(account.name) === key ? account : null;
  const isOwnPage = Boolean(profile && viewerUid && artist.uid === viewerUid);

  const releases = useMemo(
    () =>
      projects
        .filter((p) => artistKey(p.artistName) === key)
        .sort(newestFirst),
    [projects, key]
  );
  const theirEvents = useMemo(
    () =>
      events
        // On one's own page, also the events posted under an earlier name
        .filter((e) => artistKey(e.organizerName) === key || (isOwnPage && e.ownerUid === viewerUid))
        .filter((e) => isEventVisible(e))
        .sort((a, b) => nextStart(a) - nextStart(b)),
    [events, key, isOwnPage, viewerUid]
  );

  const name = profile?.name ?? artist.name;
  const bio = profile?.bio || releases[0]?.artistBio;
  const links = LINK_LABELS.filter(([key]) => isWebLink(profile?.links?.[key]));

  return (
    <div>
      <PageBar onBack={onBack}>
        <ShareButton text={`${name} na TN1`} path={path} />
        {isOwnPage && onEditProfile && (
          <button onClick={onEditProfile} aria-label="Editar perfil" className={iconButton}>
            <Pencil className="w-5 h-5" />
          </button>
        )}
      </PageBar>

      <header className="pt-4 pb-12 flex flex-col items-center text-center">
        <span
          aria-hidden="true"
          className="w-28 h-28 rounded-full bg-control text-ink text-4xl font-bold flex items-center justify-center"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <h1 className="mt-5 text-3xl font-bold text-ink break-words">{name}</h1>
        {bio && <p className="mt-3 max-w-md text-muted leading-relaxed whitespace-pre-line">{bio}</p>}
        {links.length > 0 && (
          <div className="mt-5 px-3 flex flex-wrap justify-center rounded-3xl border border-line">
            {links.map(([key, label]) => (
              <a
                key={key}
                href={profile!.links![key]}
                target="_blank"
                rel="noreferrer nofollow"
                className="min-h-[48px] px-3 flex items-center text-[15px] font-bold text-ink hover:underline underline-offset-4"
              >
                {label}
              </a>
            ))}
          </div>
        )}
      </header>

      {releases.length > 0 && (
        <section aria-label="Discos">
          <DiscGrid
            discs={releases}
            caption={discFacts}
            onSelect={onSelectProject}
          />
        </section>
      )}

      {theirEvents.length > 0 && (
        <section aria-labelledby="artist-events" className="mt-14">
          <h2 id="artist-events" className="text-lg font-bold text-ink">
            Eventos
          </h2>
          <ul className="mt-2">
            {theirEvents.map((ev) => (
              <li key={ev.id} className="min-h-[72px] flex items-center gap-2">
                <button onClick={() => onOpenEvent(ev)} className="flex-1 min-w-0 min-h-[56px] text-left">
                  <span className="block font-bold text-ink truncate">{ev.title}</span>
                  <span className="block text-[15px] text-muted truncate">
                    {isEventHappening(ev) ? 'Acontecendo agora' : eventWhen(ev)} · {ev.venueName}
                  </span>
                </button>
                {isTeam &&
                  viewerUid &&
                  ev.ownerUid === viewerUid &&
                  (confirmDelete === ev.id ? (
                    <>
                      <button
                        onClick={() => {
                          setConfirmDelete(null);
                          onDeleteEvent(ev);
                        }}
                        className="min-h-[44px] px-4 rounded-2xl bg-red-950 text-red-400 font-bold"
                      >
                        Apagar
                      </button>
                      <button onClick={() => setConfirmDelete(null)} className="min-h-[44px] px-3 text-muted">
                        Manter
                      </button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => onEditEvent(ev)} aria-label={`Editar ${ev.title}`} className={iconButton}>
                        <Pencil className="w-5 h-5" />
                      </button>
                      <button onClick={() => setConfirmDelete(ev.id)} aria-label={`Apagar ${ev.title}`} className={iconButton}>
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      {releases.length + theirEvents.length === 0 && <p className="text-center text-muted">Nada por aqui ainda.</p>}
    </div>
  );
};
