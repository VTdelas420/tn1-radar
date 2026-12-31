import React, { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { startOpening } from '../lib/discOpenings';
import { cloudListSongs, cloudSaveSong, type StoredSong } from '../lib/songsCloud';
import type { MusicProject } from '../types/music';

/** For the team: sends the player's songs (1.m4a, 2.m4a…, and 1.flac… without compression, only for who has the CD) to the database, where who does not have the CD only hears the ones the artist opened. */
export const DiscSongs: React.FC<{ project: MusicProject }> = ({ project }) => {
  const [songs, setSongs] = useState<Record<string, StoredSong>>({});
  const [full, setFull] = useState<Record<string, StoredSong>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const numbers = project.tracks.map((t) => t.trackNumber);

  const read = async () => {
    setSongs(await cloudListSongs(db!, project.id));
    setFull(await cloudListSongs(db!, project.id, 'full'));
  };
  useEffect(() => {
    read().catch((err) => {
        console.error('Falha ao ler as músicas:', err);
        setMessage('Não deu para ver quais músicas já estão no banco.');
      });
  }, [project.id]);

  const send = async (files: File[]) => {
    const found = files.flatMap((file) => {
      const [, number, kind] = /^(\d+)\.(m4a|flac)$/i.exec(file.name) ?? [];
      return numbers.includes(Number(number)) ? { track: Number(number), file, kind: kind.toLowerCase() === 'flac' ? ('full' as const) : ('tracks' as const) } : [];
    });
    if (found.length === 0) return setMessage('Escolha os arquivos 1.m4a, 1.flac… da pasta material/musicas do disco.');
    setBusy(true);
    try {
      for (const [i, { track, file, kind }] of found.entries()) {
        setMessage(`Enviando ${i + 1} de ${found.length}…`);
        await cloudSaveSong(db!, project.id, track, new Uint8Array(await file.arrayBuffer()), kind);
      }
      await startOpening(project);
      await read();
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
        {numbers.filter((n) => songs[n]).length} de {numbers.length} no banco, {numbers.filter((n) => full[n]).length} sem compressão. Quem não tem o CD só ouve as que o artista abriu.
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
          accept=".m4a,.flac,audio/mp4,audio/flac"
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
