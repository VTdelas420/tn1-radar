import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Cover } from '../ui';
import { listAlbums, listCodes } from '../store';
import { linkProps, navigate } from '../router';
import type { CdAlbum } from '../types';

/**
 * Admin: the albums registered on this device and their pressings.
 * There are no accounts yet, so for now it is open on the device that runs it;
 * with the database it will be limited to the TN1 team.
 */
export function AdminHome() {
  const [albums, setAlbums] = useState<(CdAlbum & { copies: number; used: number })[] | null>(null);

  useEffect(() => {
    listAlbums().then(async (list) => {
      const withCounts = await Promise.all(
        list.map(async (a) => {
          const codes = await listCodes(a.id);
          return { ...a, copies: codes.length, used: codes.filter((c) => c.redeemedAt).length };
        })
      );
      setAlbums(withCounts);
    });
  }, []);

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Administração</h1>
          <p className="text-sm text-concreto">Cadastre os discos e gere os códigos de cada tiragem.</p>
        </div>
        <Button onClick={() => navigate('/admin/novo')}>
          <Plus className="w-4 h-4" /> Novo disco
        </Button>
      </div>

      <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-concreto">
        Por enquanto tudo fica guardado só neste navegador, neste computador: discos, arquivos, códigos e a estante. Quando o banco de dados for
        ligado, os discos passam para a nuvem e os códigos funcionam em qualquer celular.
      </p>

      {albums === null ? (
        <p className="text-concreto">Carregando…</p>
      ) : albums.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-concreto">Nenhum disco cadastrado ainda.</p>
      ) : (
        <ul className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {albums.map((a) => (
            <li key={a.id}>
              <a {...linkProps(`/admin/album/${a.id}/codigos`)} className="block space-y-2 group">
                <Cover blobId={a.coverBlobId} title={a.title} className="rounded-lg group-hover:ring-2 group-hover:ring-athos-400" />
                <div>
                  <p className="font-medium truncate">{a.title}</p>
                  <p className="text-sm text-concreto truncate">{a.artistName}</p>
                  <p className="text-xs text-white/40">
                    {a.tracks.length} faixas · {a.copies ? `${a.used} de ${a.copies} códigos usados` : 'sem tiragem'}
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
