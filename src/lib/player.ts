import { useSyncExternalStore } from 'react';
import { shownName } from '../data/artists';
import type { MusicProject, Track } from '../types/music';
import { prepareSound, readySound, refuseFull, type Sound } from './songs';
import { listened } from './wear';

/**
 * The one player of the app. It lives outside the screens, so the music goes on in any of them, with the
 * phone locked or in another app. Plays a disc in the artist's order and stops at its end: no shuffle,
 * no repeat, nothing after it. Looking at another disc changes nothing; only playing it does.
 */
export interface NowPlaying {
  disc: MusicProject;
  /** Songs with a file, in the artist's order */
  tracks: Track[];
  index: number;
  playing: boolean;
  /** The song is on its way */
  loading: boolean;
  failed: boolean;
  /** It plays without compression, as on the CD */
  full: boolean;
  /** In seconds; from the disc's own list until the file says it */
  length: number;
  /** The person has the CD: only then listening wears its case */
  isMine: boolean;
}

/** Null until the person plays something, and again when the disc ends */
let now: NowPlaying | null = null;
let seconds = 0;
/** The disc whose own player is on the screen: the small bar is not needed for it */
let onScreen: string | null = null;
let audio: HTMLAudioElement | null = null;
/** Which song was asked for last: one that arrives late does not take its place */
let request = 0;

const watchers = new Set<() => void>();
const watch = (tell: () => void) => {
  watchers.add(tell);
  return () => void watchers.delete(tell);
};
const tell = () => watchers.forEach((w) => w());
const change = (by: Partial<NowPlaying>) => {
  if (!now) return;
  now = { ...now, ...by };
  tell();
};

export const usePlayer = () => useSyncExternalStore(watch, () => now);
/** The place in the song, in seconds; only screens that show it are drawn again as it moves */
export const useSongTime = (shown: boolean) => useSyncExternalStore(watch, () => (shown ? seconds : 0));
export const useDiscOnScreen = () => useSyncExternalStore(watch, () => onScreen);
/** The exact place now, for what is drawn on every frame */
export const songClock = () => (now && audio ? audio.currentTime : 0);

export function showDisc(id: string): () => void {
  onScreen = id;
  tell();
  return () => {
    onScreen = null;
    tell();
  };
}

/* ---- Listening wears the disc's case. Counted by what really played: pulling the song forward adds nothing ---- */
const heard = { at: 0, song: 0, seconds: 0 };
function keepHeard() {
  if (now?.isMine && heard.seconds > 0) listened(now.disc.id, heard.seconds);
  heard.seconds = 0;
}
function hear(song: number) {
  const at = performance.now();
  if (!audio!.paused && song > heard.song) heard.seconds += Math.min(song - heard.song, (at - heard.at) / 1000);
  heard.at = at;
  heard.song = song;
  if (heard.seconds > 20) keepHeard();
}

let holds = 0;
let goesOn = false;

/* ---- The sound ---- */
function speaker(): HTMLAudioElement {
  if (audio) return audio;
  const made = (audio = document.createElement('audio'));
  made.preload = 'auto';
  // Music, not a sound of the page: on the iPhone it goes on in the background and with the silent switch
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  made.addEventListener('play', () => {
    heard.at = performance.now();
    heard.song = made.currentTime;
    change({ playing: true, failed: false });
    phonePlace();
  });
  made.addEventListener('pause', () => {
    keepHeard();
    // Between two songs of the disc it is still playing
    if (!made.ended) change({ playing: false });
    phonePlace();
  });
  made.addEventListener('timeupdate', () => {
    if (!now) return;
    hear(made.currentTime);
    seconds = made.currentTime;
    tell();
  });
  made.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(made.duration)) change({ length: made.duration });
    phonePlace();
  });
  made.addEventListener('ended', () => {
    keepHeard();
    if (now && now.index < now.tracks.length - 1) open(now.index + 1, true);
    else stopPlayer();
  });
  made.addEventListener('error', () => {
    if (!now || !made.getAttribute('src')) return;
    if (now.full) {
      // The phone said it could and could not: the light song takes its place
      refuseFull();
      return open(now.index, true);
    }
    change({ playing: false, loading: false, failed: true });
  });
  // The page may be closed with the last seconds still to be kept
  window.addEventListener('pagehide', keepHeard);
  document.body.append(made);
  return made;
}

function sound() {
  speaker()
    .play()
    .then(() => {
      // The next song is ready before this one ends, even with the screen locked
      const next = now?.tracks[now.index + 1];
      if (next) prepareSound(next, 20_000).catch(() => {});
    })
    .catch((err: DOMException) => {
      // AbortError: another song was chosen before this one loaded.
      if (err.name === 'AbortError') return;
      // NotAllowedError: the song took long to arrive and the phone wants another tap
      change({ playing: false, failed: err.name !== 'NotAllowedError' });
    });
}

/** Puts a song of the disc in the speaker. When its file is at hand this is done at once: a locked phone gives no second chance. */
function open(index: number, start: boolean) {
  if (!now) return;
  const mine = ++request;
  const track = now.tracks[index];
  const put = ({ url, full }: Sound) => {
    const box = speaker();
    box.src = url;
    change({ loading: false, full });
    // The trailer has the sound now: this one comes after it
    if (start && holds > 0) goesOn = true;
    else if (start) sound();
  };
  seconds = 0;
  heard.song = 0;
  const ready = readySound(track);
  change({ index, length: track.durationSec, failed: false, full: false, playing: start, loading: !ready });
  phoneCard();
  if (ready) return put(ready);
  // The song before does not go on while this one is on its way
  speaker().pause();
  change({ playing: false });
  prepareSound(track).then(
    (sound) => mine === request && put(sound),
    () => mine === request && change({ loading: false, failed: true })
  );
}

/** Starts this disc, in place of the one that was playing. */
export function playDisc(disc: MusicProject, tracks: Track[], index: number, isMine: boolean) {
  keepHeard();
  now = { disc, tracks, index, isMine, playing: false, loading: false, failed: false, full: false, length: tracks[index].durationSec };
  open(index, true);
}
/** The disc that is playing has other songs now: it became the person's, or its artist opened more. The song goes on. */
export function updateDisc(disc: MusicProject, tracks: Track[], isMine: boolean) {
  if (!now || now.disc.id !== disc.id) return;
  const current = now.tracks[now.index].id;
  const index = tracks.findIndex((t) => t.id === current);
  if (index < 0) return;
  keepHeard();
  change({ disc, tracks, index, isMine });
  phoneCard();
}
export function playTrack(index: number) {
  keepHeard();
  if (now?.index === index && !now.failed) {
    seekSong(0);
    sound();
  } else open(index, true);
}
export function togglePlayer() {
  if (!now) return;
  if (now.playing) audio?.pause();
  // After a failure the same file has to be asked for again
  else if (now.failed) open(now.index, true);
  else if (!now.loading) sound();
}
export function seekSong(to: number) {
  if (!now || !audio) return;
  audio.currentTime = seconds = to;
  tell();
  phonePlace();
}
/** To the next song, playing; false on the last one */
export function skipSong(): boolean {
  if (!now || now.index >= now.tracks.length - 1) return false;
  keepHeard();
  open(now.index + 1, true);
  return true;
}
const nextSong = () => now && now.index < now.tracks.length - 1 && open(now.index + 1, now.playing);
const previousSong = () => now && (songClock() > 3 || now.index === 0 ? seekSong(0) : open(now.index - 1, now.playing));

/** Silence, and nothing in the player: the disc ended, or the person signed out. */
export function stopPlayer() {
  if (!now) return;
  keepHeard();
  request++;
  now = null;
  seconds = 0;
  audio?.pause();
  audio?.removeAttribute('src');
  audio?.load();
  phoneCard();
  tell();
}

/** Something else has the sound for a while, such as the trailer: the music waits, and goes on after it. */
export function holdPlayer(): () => void {
  if (holds++ === 0) {
    goesOn = now?.playing ?? false;
    audio?.pause();
  }
  return () => {
    if (--holds > 0 || !goesOn) return;
    goesOn = false;
    if (now) sound();
  };
}

/* ---- The card on the locked phone, in the headphones and in the car ---- */
function phoneCard() {
  if (!('mediaSession' in navigator)) return;
  const session = navigator.mediaSession;
  const on = (action: MediaSessionAction, act: ((details: MediaSessionActionDetails) => void) | null) => {
    try {
      session.setActionHandler(action, act);
    } catch {
      /* this browser has no such button */
    }
  };
  if (!now) {
    session.metadata = null;
    session.playbackState = 'none';
    (['play', 'pause', 'previoustrack', 'nexttrack', 'seekto'] as const).forEach((a) => on(a, null));
    return;
  }
  const { disc, tracks, index } = now;
  session.metadata = new MediaMetadata({
    title: tracks[index].title,
    artist: shownName(disc.artistName),
    album: disc.title,
    artwork: [{ src: new URL(disc.coverArt, location.href).href, sizes: '512x512' }],
  });
  on('play', () => !now?.playing && togglePlayer());
  on('pause', () => audio?.pause());
  on('previoustrack', previousSong);
  on('nexttrack', index < tracks.length - 1 ? nextSong : null);
  on('seekto', ({ seekTime }) => seekTime !== undefined && seekSong(seekTime));
}
/** Where the song is, for the line on that card */
function phonePlace() {
  if (!('mediaSession' in navigator) || !now || !audio) return;
  navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
  navigator.mediaSession.setPositionState?.({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: 1 });
}
