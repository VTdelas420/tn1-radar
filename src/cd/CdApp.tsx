import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Play, Plus, SkipBack, SkipForward, X } from 'lucide-react';
import { PlayerProvider, usePlayer } from './player';
import { getAlbum, listAlbums, listShelf } from './store';
import { linkProps, navigate, useLocation } from './router';
import { Button, Cover, Logo } from './ui';
import { Redeem } from './Redeem';
import { AlbumView } from './AlbumView';
import { AdminHome } from './admin/AdminHome';
import { AlbumEditor } from './admin/AlbumEditor';
import { Pressings } from './admin/Pressings';
import { formatDuration } from './media';
import type { CdAlbum, ShelfItem } from './types';

/** The way in: without a CD there is nothing to see yet. */
function Entrance() {
  return (
    <div className="mx-auto max-w-md py-12 sm:py-20 text-center space-y-8">
      <div className="mx-auto relative w-48 h-48" aria-hidden>
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-athos-700 via-athos-950 to-black border border-athos-800" />
        <div className="absolute inset-[36%] rounded-full bg-black border border-athos-800" />
        <div className="absolute inset-[47%] rounded-full bg-athos-400" />
      </div>
      <div className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">A música que você pode segurar</h1>
        <p className="text-concreto leading-relaxed">
          O TN1 é o lugar dos discos que você tem. Comprou um CD? Escaneie o código do encarte e o disco vem junto para o seu celular, com
          encarte, letras e créditos.
        </p>
      </div>
      <Button onClick={() => navigate('/resgatar')} className="w-full sm:w-auto px-8 py-3 text-base">
        Escanear o meu CD
      </Button>
    </div>
  );
}

function Shelf({ items, albums }: { items: ShelfItem[]; albums: Map<string, CdAlbum> }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Sua estante</h1>
          <p className="text-sm text-concreto">
            {items.length} {items.length === 1 ? 'disco' : 'discos'}
          </p>
        </div>
        <Button variant="ghost" onClick={() => navigate('/resgatar')}>
          <Plus className="w-4 h-4" /> Adicionar um CD
        </Button>
      </div>
      <ul className="grid gap-x-4 gap-y-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const album = albums.get(item.albumId);
          if (!album) return null;
          return (
            <li key={item.albumId}>
              <a {...linkProps(`/album/${album.id}`)} className="block space-y-2 group">
                <Cover blobId={album.coverBlobId} title={album.title} className="rounded-lg shadow-lg shadow-black group-hover:ring-2 group-hover:ring-athos-400" />
                <div>
                  <p className="font-medium truncate">{album.title}</p>
                  <p className="text-sm text-concreto truncate">{album.artistName}</p>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PlayerBar() {
  const p = usePlayer();
  if (!p.album) return null;
  const track = p.album.tracks[p.index];
  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-black/95 backdrop-blur print:hidden">
      <input
        type="range"
        min={0}
        max={p.duration || 0}
        step={1}
        value={Math.min(p.current, p.duration || 0)}
        onChange={(e) => p.seek(Number(e.target.value))}
        className="block w-full h-1 -mt-0.5"
        aria-label="Posição na faixa"
      />
      <div className="mx-auto max-w-5xl flex items-center gap-3 px-4 py-3">
        <a {...linkProps(`/album/${p.album.id}`)} className="flex items-center gap-3 flex-1 min-w-0">
          <Cover blobId={p.album.coverBlobId} title={p.album.title} className="w-11 shrink-0 rounded" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {track?.number}. {track?.title}
            </p>
            <p className="truncate text-xs text-concreto">
              {p.album.artistName} · {formatDuration(p.current, '0:00')} / {formatDuration(p.duration)}
            </p>
          </div>
        </a>
        <button onClick={p.previous} className="p-2 rounded-full hover:bg-white/10" aria-label="Faixa anterior">
          <SkipBack className="w-5 h-5" />
        </button>
        <button onClick={p.toggle} className="p-3 rounded-full bg-azulejo text-black hover:bg-white" aria-label={p.playing ? 'Pausar' : 'Tocar'}>
          {p.playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>
        <button onClick={p.next} disabled={p.index >= p.album.tracks.length - 1} className="p-2 rounded-full hover:bg-white/10 disabled:opacity-30" aria-label="Próxima faixa">
          <SkipForward className="w-5 h-5" />
        </button>
        <button onClick={p.stop} className="hidden sm:block p-2 rounded-full text-concreto hover:bg-white/10" aria-label="Fechar o tocador">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/** An album page: only for albums on the shelf (or the admin preview). */
function AlbumRoute({ id, items, preview }: { id: string; items: ShelfItem[]; preview: boolean }) {
  const [album, setAlbum] = useState<CdAlbum | null | undefined>(undefined);
  useEffect(() => {
    getAlbum(id).then((a) => setAlbum(a ?? null));
  }, [id]);
  const item = items.find((i) => i.albumId === id);
  if (album === undefined) return <p className="text-concreto">Carregando…</p>;
  if (!album || (!item && !preview)) {
    return (
      <div className="mx-auto max-w-sm py-16 text-center space-y-4">
        <p className="text-concreto">Esse disco não está na sua estante. Para ouvir, escaneie o código do CD.</p>
        <Button onClick={() => navigate('/resgatar')}>Escanear o código</Button>
      </div>
    );
  }
  return <AlbumView album={album} item={item} preview={!item && preview} />;
}

function Routes() {
  const { path, query } = useLocation();
  const [items, setItems] = useState<ShelfItem[] | null>(null);
  const [albums, setAlbums] = useState<Map<string, CdAlbum>>(new Map());
  const player = usePlayer();

  const refresh = useCallback(async () => {
    const [shelf, all] = await Promise.all([listShelf(), listAlbums()]);
    setAlbums(new Map(all.map((a) => [a.id, a])));
    setItems(shelf.filter((i) => all.some((a) => a.id === i.albumId)));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, path]);

  // A disc deleted in admin can't keep playing
  useEffect(() => {
    if (player.album && items && !albums.has(player.album.id)) player.stop();
  }, [albums, items, player]);

  const isAdmin = path === '/admin' || path.startsWith('/admin/');
  let page: React.ReactNode;
  let m: RegExpMatchArray | null;

  if (items === null) page = null;
  else if (path === '/resgatar') page = <Redeem initialCode={query.get('codigo') ?? undefined} onRedeemed={refresh} />;
  else if ((m = path.match(/^\/album\/([^/]+)$/))) page = <AlbumRoute id={m[1]} items={items} preview={query.get('previa') === '1'} />;
  else if (path === '/admin') page = <AdminHome />;
  else if (path === '/admin/novo') page = <AlbumEditor key="novo" />;
  else if ((m = path.match(/^\/admin\/album\/([^/]+)\/codigos$/))) page = <Pressings albumId={m[1]} />;
  else if ((m = path.match(/^\/admin\/album\/([^/]+)$/))) page = <AlbumEditor key={m[1]} albumId={m[1]} />;
  else page = items.length ? <Shelf items={items} albums={albums} /> : <Entrance />;

  return (
    <div className="min-h-screen flex flex-col" style={{ ["--player-h" as string]: player.album ? "5.5rem" : "0px" }}>
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/90 backdrop-blur print:hidden">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-4 px-4 h-14">
          <Logo />
          <nav className="flex items-center gap-1 text-sm">
            {items && items.length > 0 && (
              <a {...linkProps('/')} className={`px-3 py-1.5 rounded-full ${path === '/' ? 'bg-white/10' : 'text-concreto hover:text-azulejo'}`}>
                Estante
              </a>
            )}
            {isAdmin && (
              <a {...linkProps('/admin')} className={`px-3 py-1.5 rounded-full ${path === '/admin' ? 'bg-white/10' : 'text-concreto hover:text-azulejo'}`}>
                Administração
              </a>
            )}
          </nav>
        </div>
      </header>
      <main className={`flex-1 mx-auto w-full max-w-5xl px-4 pt-6 ${player.album ? 'pb-32' : 'pb-12'} print:p-0 print:max-w-none`}>{page}</main>
      {!isAdmin && (
        <footer className="mx-auto w-full max-w-5xl px-4 pb-8 text-xs text-white/30 print:hidden">
          <a {...linkProps('/admin')} className="hover:text-concreto">
            Administração
          </a>
        </footer>
      )}
      <PlayerBar />
    </div>
  );
}

export default function CdApp() {
  return (
    <PlayerProvider>
      <Routes />
    </PlayerProvider>
  );
}
