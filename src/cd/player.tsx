import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getBlob } from './store';
import type { CdAlbum } from './types';

/**
 * The album plays in the artist's order, track after track. No shuffle, no
 * autoplay of something else when it ends: when the disc is over, it stops.
 */
interface PlayerState {
  album: CdAlbum | null;
  index: number;
  playing: boolean;
  current: number;
  duration: number;
  coverUrl?: string;
  playAlbum: (album: CdAlbum, index?: number, coverUrl?: string) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (sec: number) => void;
  stop: () => void;
}

const PlayerContext = createContext<PlayerState | null>(null);

export function usePlayer(): PlayerState {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer fora do PlayerProvider');
  return ctx;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const [album, setAlbum] = useState<CdAlbum | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [coverUrl, setCoverUrl] = useState<string>();
  // Keeps the latest values for the audio element's event handlers
  const stateRef = useRef({ album, index });
  stateRef.current = { album, index };

  if (!audioRef.current && typeof Audio !== 'undefined') audioRef.current = new Audio();

  const load = useCallback(async (target: CdAlbum, i: number) => {
    const audio = audioRef.current!;
    const track = target.tracks[i];
    setAlbum(target);
    setIndex(i);
    setCurrent(0);
    setDuration(track?.durationSec ?? 0);
    const blob = track?.audioBlobId ? await getBlob(track.audioBlobId) : undefined;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    if (!blob) {
      // Track without audio: skip to the next one that has it
      const nextIdx = target.tracks.findIndex((t, j) => j > i && t.audioBlobId);
      if (nextIdx >= 0) return load(target, nextIdx);
      audio.pause();
      setPlaying(false);
      return;
    }
    urlRef.current = URL.createObjectURL(blob);
    audio.src = urlRef.current;
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current!;
    const onTime = () => setCurrent(audio.currentTime);
    const onMeta = () => Number.isFinite(audio.duration) && setDuration(audio.duration);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => {
      const { album: a, index: i } = stateRef.current;
      if (a && i + 1 < a.tracks.length) load(a, i + 1);
      else setPlaying(false);
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, [load]);

  const playAlbum = useCallback(
    (target: CdAlbum, i = 0, cover?: string) => {
      setCoverUrl(cover);
      load(target, i);
    },
    [load]
  );
  const toggle = useCallback(() => {
    const audio = audioRef.current!;
    if (audio.paused) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, []);
  const next = useCallback(() => {
    const { album: a, index: i } = stateRef.current;
    if (a && i + 1 < a.tracks.length) load(a, i + 1);
  }, [load]);
  const previous = useCallback(() => {
    const audio = audioRef.current!;
    const { album: a, index: i } = stateRef.current;
    if (audio.currentTime > 3 || !a || i === 0) audio.currentTime = 0;
    else load(a, i - 1);
  }, [load]);
  const seek = useCallback((sec: number) => {
    audioRef.current!.currentTime = sec;
  }, []);
  const stop = useCallback(() => {
    const audio = audioRef.current!;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setAlbum(null);
    setPlaying(false);
  }, []);

  // Lock screen / headphone controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !album) return;
    const track = album.tracks[index];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track?.title ?? album.title,
      artist: album.artistName,
      album: album.title,
      artwork: coverUrl ? [{ src: coverUrl, sizes: '512x512' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', toggle);
    navigator.mediaSession.setActionHandler('pause', toggle);
    navigator.mediaSession.setActionHandler('nexttrack', next);
    navigator.mediaSession.setActionHandler('previoustrack', previous);
  }, [album, index, coverUrl, toggle, next, previous]);

  return (
    <PlayerContext.Provider
      value={{ album, index, playing, current, duration, coverUrl, playAlbum, toggle, next, previous, seek, stop }}
    >
      {children}
    </PlayerContext.Provider>
  );
}
