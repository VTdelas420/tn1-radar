import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { cloudListSongs, cloudSaveSong, type StoredSong } from '../lib/songsCloud';
import type { MusicProject } from '../types/music';

/** For the team: sends the player's songs (1.m4a, 2.m4a…) to the database, where only who has the CD hears them. */
export const DiscSongs: React.FC<{ project: MusicProject }> = ({ project }) => {
  const [songs, setSongs] = useState<Record<string, StoredSong>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const numbers = project.tracks.map((t) => t.trackNumber);

  useEffect(() => {
    cloudListSongs(db!, project.id)
      .then(setSongs)
      .catch((err) => {
        console.error('Falha ao ler as músicas:', err);
        setMessage('Não deu para ver quais músicas já estão no banco.');
      });
  }, [project.id]);

  const send = async (files: File[]) => {
    const found = files.flatMap((file) => {
      const track = Number(/^(\d+)\.m4a$/i.exec(file.name)?.[1]);
      return numbers.includes(track) ? { track, file } : [];
    });
    if (found.length === 0) return setMessage('Escolha os arquivos 1.m4a, 2.m4a… da pasta material/musicas do disco.');
    setBusy(true);
    try {
      for (const [i, { track, file }] of found.entries()) {
        setMessage(`Enviando ${i + 1} de ${found.length}…`);
        await cloudSaveSong(db!, project.id, track, new Uint8Array(await file.arrayBuffer()));
      }
      setSongs(await cloudListSongs(db!, project.id));
      setMessage('Músicas enviadas.');
    } catch (err) {
      console.error('Falha ao enviar as músicas:', err);
      setMessage('O envio parou no meio. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="p-4 bg-control border border-line rounded-2xl space-y-3">
      <h4 className="text-sm font-bold text-ink">Músicas do player</h4>
      <p className="text-sm text-muted">
        {numbers.filter((n) => songs[n]).length} de {numbers.length} no banco. Só quem tem o CD ouve.
      </p>
      <label
        className={`min-h-[44px] w-fit px-5 rounded-2xl border border-line text-ink font-bold text-sm flex items-center cursor-pointer focus-within:border-athos-400 ${
          busy ? 'opacity-50 pointer-events-none' : ''
        }`}
      >
        Enviar músicas
        <input
          type="file"
          multiple
          accept=".m4a,audio/mp4"
          disabled={busy}
          className="sr-only"
          onChange={(e) => {
            void send([...(e.target.files ?? [])]);
            e.target.value = '';
          }}
        />
      </label>
      {message && (
        <p role="status" className="text-sm text-ink">
          {message}
        </p>
      )}
    </section>
  );
};
