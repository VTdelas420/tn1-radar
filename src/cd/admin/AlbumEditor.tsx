import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ImagePlus, Music, Trash2, Upload } from 'lucide-react';
import { Button, Cover, Field, inputClass } from '../ui';
import { askPersistentStorage, blobIdsOf, deleteAlbum, deleteBlobs, getAlbum, newId, putBlob, saveAlbum } from '../store';
import { audioDuration, formatDuration, titleFromFileName, useBlobUrl } from '../media';
import { navigate } from '../router';
import type { CdAlbum, CdTrack } from '../types';

function emptyAlbum(): CdAlbum {
  const now = Date.now();
  return {
    id: newId('album'),
    title: '',
    artistName: '',
    city: '',
    year: String(new Date().getFullYear()),
    catalogNumber: '',
    bookletBlobIds: [],
    story: '',
    credits: '',
    tracks: [],
    createdAt: now,
    updatedAt: now,
  };
}

function Thumb({ blobId, onLeft, onRight, onRemove, label }: { blobId: string; onLeft?: () => void; onRight?: () => void; onRemove: () => void; label: string }) {
  const url = useBlobUrl(blobId);
  return (
    <div className="relative w-28 shrink-0">
      <div className="aspect-square overflow-hidden rounded-lg bg-white/5">{url && <img src={url} alt={label} className="h-full w-full object-cover" />}</div>
      <div className="mt-1 flex justify-between">
        <button type="button" disabled={!onLeft} onClick={onLeft} className="p-1 text-concreto hover:text-azulejo disabled:opacity-20" aria-label={`Mover ${label} para antes`}>
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={onRemove} className="p-1 text-concreto hover:text-[#f1a58c]" aria-label={`Remover ${label}`}>
          <Trash2 className="w-4 h-4" />
        </button>
        <button type="button" disabled={!onRight} onClick={onRight} className="p-1 text-concreto hover:text-azulejo disabled:opacity-20" aria-label={`Mover ${label} para depois`}>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function move<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const renumber = (tracks: CdTrack[]) => tracks.map((t, i) => ({ ...t, number: i + 1 }));

/** Register or edit an album: cover, booklet photos, tracks with audio, lyrics and credits. */
export function AlbumEditor({ albumId }: { albumId?: string }) {
  const [album, setAlbum] = useState<CdAlbum | null>(albumId ? null : emptyAlbum);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openLyrics, setOpenLyrics] = useState<string | null>(null);
  const savedBlobs = useRef<Set<string>>(new Set());
  const addedBlobs = useRef<string[]>([]);
  const coverInput = useRef<HTMLInputElement>(null);
  const bookletInput = useRef<HTMLInputElement>(null);
  const tracksInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replacing = useRef<string | null>(null);

  useEffect(() => {
    if (!albumId) return;
    getAlbum(albumId).then((a) => {
      if (!a) return setNotFound(true);
      savedBlobs.current = new Set(blobIdsOf(a));
      setAlbum(a);
    });
  }, [albumId]);

  if (notFound) return <p className="text-concreto">Álbum não encontrado.</p>;
  if (!album) return <p className="text-concreto">Carregando…</p>;

  const update = (patch: Partial<CdAlbum>) => setAlbum((a) => (a ? { ...a, ...patch } : a));
  const updateTrack = (id: string, patch: Partial<CdTrack>) =>
    setAlbum((a) => (a ? { ...a, tracks: a.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)) } : a));

  const store = async (file: File) => {
    const id = await putBlob(file);
    addedBlobs.current.push(id);
    return id;
  };

  const withBusy = async (label: string, job: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo deu errado ao guardar o arquivo.');
    } finally {
      setBusy(null);
    }
  };

  const addTracks = (files: File[]) =>
    withBusy('Guardando as faixas…', async () => {
      const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
      const fresh: CdTrack[] = [];
      for (const file of sorted) {
        fresh.push({
          id: newId('t'),
          number: 0,
          title: titleFromFileName(file.name),
          durationSec: await audioDuration(file),
          audioBlobId: await store(file),
          audioFileName: file.name,
          lyrics: '',
          credits: '',
        });
      }
      setAlbum((a) => (a ? { ...a, tracks: renumber([...a.tracks, ...fresh]) } : a));
    });

  const save = () =>
    withBusy('Salvando…', async () => {
      if (!album.title.trim() || !album.artistName.trim()) throw new Error('Preencha o nome do disco e do artista.');
      await askPersistentStorage();
      await saveAlbum({ ...album, title: album.title.trim(), artistName: album.artistName.trim() });
      addedBlobs.current = [];
      navigate(`/admin/album/${album.id}/codigos`);
    });

  const cancel = async () => {
    // Files picked in this session that never got saved
    await deleteBlobs(addedBlobs.current.filter((id) => !savedBlobs.current.has(id)));
    navigate('/admin');
  };

  const remove = () =>
    withBusy('Apagando…', async () => {
      if (!confirm(`Apagar "${album.title || 'este disco'}" com todos os arquivos e códigos? Quem já resgatou perde o disco neste aparelho.`)) return;
      await deleteAlbum(album.id);
      await deleteBlobs(addedBlobs.current);
      navigate('/admin');
    });

  return (
    <div className="space-y-10 pb-16">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{albumId ? 'Editar disco' : 'Novo disco'}</h1>
        {albumId && (
          <Button variant="danger" onClick={remove} disabled={!!busy}>
            <Trash2 className="w-4 h-4" /> Apagar
          </Button>
        )}
      </div>

      <section className="grid gap-6 sm:grid-cols-[12rem_1fr]">
        <div className="space-y-2">
          <Cover blobId={album.coverBlobId} title={album.title || 'disco'} className="w-48 rounded-xl" />
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) withBusy('Guardando a capa…', async () => update({ coverBlobId: await store(file) }));
            }}
          />
          <Button variant="ghost" className="w-48" onClick={() => coverInput.current?.click()}>
            <ImagePlus className="w-4 h-4" /> {album.coverBlobId ? 'Trocar capa' : 'Escolher capa'}
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 content-start">
          <Field label="Nome do disco">
            <input className={inputClass} value={album.title} onChange={(e) => update({ title: e.target.value })} />
          </Field>
          <Field label="Artista">
            <input className={inputClass} value={album.artistName} onChange={(e) => update({ artistName: e.target.value })} />
          </Field>
          <Field label="Cidade">
            <input className={inputClass} placeholder="Ceilândia, DF" value={album.city} onChange={(e) => update({ city: e.target.value })} />
          </Field>
          <Field label="Ano">
            <input className={inputClass} inputMode="numeric" value={album.year} onChange={(e) => update({ year: e.target.value })} />
          </Field>
          <Field label="Número de catálogo" hint="Opcional, se estiver impresso no CD">
            <input className={inputClass} placeholder="TN1-001" value={album.catalogNumber} onChange={(e) => update({ catalogNumber: e.target.value })} />
          </Field>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Faixas</h2>
            <p className="text-xs text-concreto">Os arquivos entram na ordem do nome (01, 02…). Dá para mudar a ordem depois.</p>
          </div>
          <input
            ref={tracksInput}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length) addTracks(files);
            }}
          />
          <Button variant="ghost" onClick={() => tracksInput.current?.click()} disabled={!!busy}>
            <Music className="w-4 h-4" /> Adicionar faixas
          </Button>
        </div>
        <input
          ref={replaceInput}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            const id = replacing.current;
            e.target.value = '';
            if (file && id)
              withBusy('Trocando o áudio…', async () =>
                updateTrack(id, { audioBlobId: await store(file), audioFileName: file.name, durationSec: await audioDuration(file) })
              );
          }}
        />
        {album.tracks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-sm text-concreto">Nenhuma faixa ainda.</p>
        ) : (
          <ol className="divide-y divide-white/5 rounded-xl border border-white/10">
            {album.tracks.map((t, i) => (
              <li key={t.id} className="p-3 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-center text-sm tabular-nums text-concreto">{t.number}</span>
                  <input
                    className={`${inputClass} flex-1 min-w-[10rem]`}
                    value={t.title}
                    onChange={(e) => updateTrack(t.id, { title: e.target.value })}
                    aria-label={`Nome da faixa ${t.number}`}
                  />
                  <span className="text-xs tabular-nums text-concreto w-12 text-right">{formatDuration(t.durationSec)}</span>
                  <div className="flex">
                    <button type="button" disabled={i === 0} onClick={() => update({ tracks: renumber(move(album.tracks, i, i - 1)) })} className="p-2 text-concreto hover:text-azulejo disabled:opacity-20" aria-label="Subir faixa">
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button type="button" disabled={i === album.tracks.length - 1} onClick={() => update({ tracks: renumber(move(album.tracks, i, i + 1)) })} className="p-2 text-concreto hover:text-azulejo disabled:opacity-20" aria-label="Descer faixa">
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        replacing.current = t.id;
                        replaceInput.current?.click();
                      }}
                      className="p-2 text-concreto hover:text-azulejo"
                      aria-label="Trocar o arquivo de áudio"
                      title={t.audioFileName ?? 'Sem áudio'}
                    >
                      <Upload className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => update({ tracks: renumber(album.tracks.filter((x) => x.id !== t.id)) })} className="p-2 text-concreto hover:text-[#f1a58c]" aria-label="Remover faixa">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="pl-8">
                  <button type="button" className="text-xs text-athos-300 hover:underline" onClick={() => setOpenLyrics(openLyrics === t.id ? null : t.id)}>
                    {openLyrics === t.id ? 'Fechar letra e créditos' : t.lyrics || t.credits ? 'Editar letra e créditos' : 'Adicionar letra e créditos'}
                  </button>
                  {openLyrics === t.id && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field label="Letra">
                        <textarea className={`${inputClass} min-h-48`} value={t.lyrics} onChange={(e) => updateTrack(t.id, { lyrics: e.target.value })} />
                      </Field>
                      <Field label="Créditos da faixa" hint="Produção, participações, samples…">
                        <textarea className={`${inputClass} min-h-48`} value={t.credits} onChange={(e) => updateTrack(t.id, { credits: e.target.value })} />
                      </Field>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Encarte</h2>
            <p className="text-xs text-concreto">Fotos ou páginas escaneadas do encarte, na ordem de leitura.</p>
          </div>
          <input
            ref={bookletInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }));
              e.target.value = '';
              if (files.length)
                withBusy('Guardando o encarte…', async () => {
                  const ids: string[] = [];
                  for (const f of files) ids.push(await store(f));
                  setAlbum((a) => (a ? { ...a, bookletBlobIds: [...a.bookletBlobIds, ...ids] } : a));
                });
            }}
          />
          <Button variant="ghost" onClick={() => bookletInput.current?.click()} disabled={!!busy}>
            <ImagePlus className="w-4 h-4" /> Adicionar fotos
          </Button>
        </div>
        {album.bookletBlobIds.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {album.bookletBlobIds.map((id, i) => (
              <Thumb
                key={id}
                blobId={id}
                label={`página ${i + 1}`}
                onLeft={i > 0 ? () => update({ bookletBlobIds: move(album.bookletBlobIds, i, i - 1) }) : undefined}
                onRight={i < album.bookletBlobIds.length - 1 ? () => update({ bookletBlobIds: move(album.bookletBlobIds, i, i + 1) }) : undefined}
                onRemove={() => update({ bookletBlobIds: album.bookletBlobIds.filter((x) => x !== id) })}
              />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        <Field label="Como o disco foi feito" hint="A história do disco, nas palavras do artista.">
          <textarea className={`${inputClass} min-h-48`} value={album.story} onChange={(e) => update({ story: e.target.value })} />
        </Field>
        <Field label="Créditos do disco" hint="Produção, mixagem, master, capa, fotos, agradecimentos…">
          <textarea className={`${inputClass} min-h-48`} value={album.credits} onChange={(e) => update({ credits: e.target.value })} />
        </Field>
      </section>

      <div className="sticky bottom-[calc(1rem+var(--player-h,0px))] z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-white/10 bg-black/90 p-3 backdrop-blur">
        {(busy || error) && <span className={`mr-auto text-sm ${error ? 'text-ipe' : 'text-concreto'}`}>{error ?? busy}</span>}
        <Button variant="ghost" onClick={cancel} disabled={!!busy}>
          Cancelar
        </Button>
        <Button onClick={save} disabled={!!busy}>
          Salvar e ir para os códigos
        </Button>
      </div>
    </div>
  );
}
