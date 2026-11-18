import { useEffect, useState } from 'react';
import { getBlob } from './store';

/** Object URL for a file in the store, revoked when the component lets go of it. */
export function useBlobUrl(id: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!id) {
      setUrl(undefined);
      return;
    }
    let objectUrl: string | undefined;
    let alive = true;
    getBlob(id).then((blob) => {
      if (!alive || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  return url;
}

/** Reads the duration of an audio file (0 if the browser can't tell). */
export function audioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (sec: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(sec) ? Math.round(sec) : 0);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish(0);
    audio.src = url;
  });
}

/** "01 - Nome da Faixa.mp3" → "Nome da Faixa" */
export function titleFromFileName(name: string): string {
  return (
    name
      .replace(/\.[^.]+$/, '')
      .replace(/^\s*\d{1,3}\s*[-._)]?\s*/, '')
      .replace(/_/g, ' ')
      .trim() || name
  );
}

export function formatDuration(sec: number, unknown = '–:––'): string {
  if (!sec) return unknown;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function totalDuration(secs: number[]): string {
  const total = secs.reduce((a, b) => a + b, 0);
  if (!total) return '';
  const min = Math.max(1, Math.round(total / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Saves a stored file to the device, with a readable name. */
export async function downloadBlob(id: string, fileName: string): Promise<void> {
  const blob = await getBlob(id);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '').trim() || 'faixa';
}
