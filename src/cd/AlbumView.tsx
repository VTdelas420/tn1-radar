import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Pause, Play, X } from 'lucide-react';
import { Button, Cover } from './ui';
import { downloadBlob, formatDuration, safeFileName, totalDuration, useBlobUrl } from './media';
import { usePlayer } from './player';
import type { CdAlbum, ShelfItem } from './types';

function BookletPage({ blobId, label, onOpen }: { blobId: string; label: string; onOpen: () => void }) {
  const url = useBlobUrl(blobId);
  return (
    <button onClick={onOpen} className="shrink-0 w-40 sm:w-48 aspect-square overflow-hidden rounded-lg bg-white/5 hover:ring-2 hover:ring-athos-400" aria-label={label}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
    </button>
  );
}

/** Full-screen booklet reader, page by page. */
function BookletViewer({ ids, start, onClose }: { ids: string[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const url = useBlobUrl(ids[i]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((v) => Math.min(ids.length - 1, v + 1));
      if (e.key === 'ArrowLeft') setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ids.length, onClose]);
  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col" role="dialog" aria-modal="true" aria-label="Encarte">
      <div className="flex items-center justify-between p-4 text-sm text-concreto">
        <span>
          Página {i + 1} de {ids.length}
        </span>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10" aria-label="Fechar o encarte">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center px-2 pb-6 gap-2">
        <button disabled={i === 0} onClick={() => setI(i - 1)} className="p-3 rounded-full hover:bg-white/10 disabled:opacity-20" aria-label="Página anterior">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex-1 h-full flex items-center justify-center min-w-0">
          {url && <img src={url} alt={`Encarte, página ${i + 1}`} className="max-h-full max-w-full object-contain" />}
        </div>
        <button disabled={i === ids.length - 1} onClick={() => setI(i + 1)} className="p-3 rounded-full hover:bg-white/10 disabled:opacity-20" aria-label="Próxima página">
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

export function AlbumView({ album, item, preview }: { album: CdAlbum; item?: ShelfItem; preview?: boolean }) {
  const player = usePlayer();
  const coverUrl = useBlobUrl(album.coverBlobId);
  const [openTrack, setOpenTrack] = useState<string | null>(null);
  const [bookletAt, setBookletAt] = useState<number | null>(null);
  const isThis = player.album?.id === album.id;
  const playable = album.tracks.some((t) => t.audioBlobId);
  const length = totalDuration(album.tracks.map((t) => t.durationSec));

  const downloadAll = async () => {
    for (const t of album.tracks) {
      if (!t.audioBlobId) continue;
      const ext = t.audioFileName?.match(/\.[^.]+$/)?.[0] ?? '';
      await downloadBlob(t.audioBlobId, safeFileName(`${String(t.number).padStart(2, '0')} ${t.title}${ext}`));
      // Small pause so the browser doesn't drop downloads
      await new Promise((r) => setTimeout(r, 400));
    }
  };

  return (
    <article className="space-y-12 pb-8">
      {preview && (
        <p className="rounded-lg border border-athos-500/40 bg-athos-950/60 px-4 py-2 text-xs text-athos-200">
          Prévia da administração: é assim que o ouvinte vê o disco depois de resgatar.
        </p>
      )}

      <header className="grid gap-6 sm:grid-cols-[minmax(0,18rem)_1fr] sm:items-end">
        <Cover blobId={album.coverBlobId} title={album.title} className="w-full max-w-xs rounded-xl shadow-2xl shadow-athos-900/40" />
        <div className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{album.title}</h1>
            <p className="text-lg text-azulejo/90">{album.artistName}</p>
            <p className="text-sm text-concreto">
              {[album.city, album.year, `${album.tracks.length} faixas`, length].filter(Boolean).join(' · ')}
            </p>
            {item && (
              <p className="text-xs text-white/40">
                Sua cópia: {item.copy} de {item.of}
                {item.batch > 1 ? `, ${item.batch}ª tiragem` : ''}
                {album.catalogNumber ? ` · ${album.catalogNumber}` : ''}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!playable}
              onClick={() => (isThis ? player.toggle() : player.playAlbum(album, 0, coverUrl))}
            >
              {isThis && player.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isThis && player.playing ? 'Pausar' : isThis ? 'Continuar' : 'Ouvir o disco'}
            </Button>
            {playable && (
              <Button variant="ghost" onClick={downloadAll}>
                <Download className="w-4 h-4" /> Baixar o disco
              </Button>
            )}
          </div>
        </div>
      </header>

      <section aria-labelledby="faixas">
        <h2 id="faixas" className="text-xs font-medium uppercase tracking-wider text-concreto mb-3">
          Faixas
        </h2>
        <ol className="divide-y divide-white/5 border-y border-white/5">
          {album.tracks.map((t, idx) => {
            const active = isThis && player.index === idx;
            const hasMore = t.lyrics.trim() || t.credits.trim();
            const open = openTrack === t.id;
            return (
              <li key={t.id}>
                <div className={`flex items-center gap-3 py-3 ${active ? 'text-athos-300' : ''}`}>
                  <button
                    disabled={!t.audioBlobId}
                    onClick={() => (active ? player.toggle() : player.playAlbum(album, idx, coverUrl))}
                    className="w-8 text-center text-sm tabular-nums text-concreto disabled:opacity-30"
                    aria-label={`Tocar ${t.title}`}
                  >
                    {active && player.playing ? <Pause className="w-4 h-4 mx-auto text-athos-300" /> : t.number}
                  </button>
                  <button
                    className="flex-1 min-w-0 text-left"
                    onClick={() => hasMore && setOpenTrack(open ? null : t.id)}
                    aria-expanded={hasMore ? open : undefined}
                  >
                    <span className="block truncate">{t.title}</span>
                    {hasMore && <span className="block text-xs text-concreto">{open ? 'Fechar' : t.lyrics.trim() ? 'Letra e créditos' : 'Créditos'}</span>}
                  </button>
                  <span className="text-sm tabular-nums text-concreto">{formatDuration(t.durationSec)}</span>
                  {t.audioBlobId && (
                    <button
                      onClick={() => {
                        const ext = t.audioFileName?.match(/\.[^.]+$/)?.[0] ?? '';
                        downloadBlob(t.audioBlobId!, safeFileName(`${String(t.number).padStart(2, '0')} ${t.title}${ext}`));
                      }}
                      className="p-2 rounded-full text-concreto hover:text-azulejo hover:bg-white/5"
                      aria-label={`Baixar ${t.title}`}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {open && (
                  <div className="pb-5 pl-11 pr-4 space-y-4 text-sm">
                    {t.lyrics.trim() && <p className="whitespace-pre-line leading-relaxed text-azulejo/90">{t.lyrics}</p>}
                    {t.credits.trim() && <p className="whitespace-pre-line text-concreto">{t.credits}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {album.bookletBlobIds.length > 0 && (
        <section aria-labelledby="encarte">
          <h2 id="encarte" className="text-xs font-medium uppercase tracking-wider text-concreto mb-3">
            Encarte
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {album.bookletBlobIds.map((id, i) => (
              <BookletPage key={id} blobId={id} label={`Abrir o encarte na página ${i + 1}`} onOpen={() => setBookletAt(i)} />
            ))}
          </div>
        </section>
      )}

      {album.story.trim() && (
        <section aria-labelledby="historia" className="max-w-2xl">
          <h2 id="historia" className="text-xs font-medium uppercase tracking-wider text-concreto mb-3">
            Como o disco foi feito
          </h2>
          <p className="whitespace-pre-line leading-relaxed text-azulejo/90">{album.story}</p>
        </section>
      )}

      {album.credits.trim() && (
        <section aria-labelledby="creditos" className="max-w-2xl">
          <h2 id="creditos" className="text-xs font-medium uppercase tracking-wider text-concreto mb-3">
            Créditos
          </h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-concreto">{album.credits}</p>
        </section>
      )}

      {bookletAt !== null && <BookletViewer ids={album.bookletBlobIds} start={bookletAt} onClose={() => setBookletAt(null)} />}
    </article>
  );
}
