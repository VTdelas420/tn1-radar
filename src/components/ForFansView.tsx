import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, X } from 'lucide-react';
import { OPEN_TEST } from '../config/phase';
import { REGION_LOCATIONS, REGION_NAME, findRegionLocation, isInRegion } from '../config/region';
import { shownName } from '../data/artists';
import type { MusicFiles } from '../lib/dropsCloud';
import { listSent, saveDrop, takeBack } from '../lib/dropsStore';
import { listRegionSales } from '../lib/ordersStore';
import { MAX_PLACE_SONGS, OPEN_METERS, songCount, type ArtistDrop } from '../types/artistDrops';
import type { RegionSales } from '../utils/orders';
import { shrinkPhoto } from '../utils/shrinkPhoto';
import { songLength, songTitle, songType } from '../utils/songFile';
import { ArtistFace } from './ArtistFace';
import { ArtistProfileForm } from './ArtistProfileForm';
import { PageBar } from './PageBar';
import { PinDropMiniMap } from './PinDropMiniMap';

export interface FansArtist {
  name: string;
  city: string;
  state: string;
  discs: { id: string; title: string }[];
  /** This account is the artist's; the team only helps with the profile */
  mine: boolean;
}

interface ForFansViewProps {
  /** The artist of this account; all of them for the team */
  artists: FansArtist[];
  /** Opens on this artist's profile, ready to change */
  editing?: string;
  /** To the artist's page, as everyone sees it */
  onOpenPage: (name: string) => void;
  onSellInPerson: () => void;
  onBack: () => void;
  /** Something came in or went out: the app reads it again */
  onChanged: () => void;
}

const KINDS = [
  ['profile', 'Perfil', 'Foto, nome, de onde você é, bio e links. Todo mundo vê.'],
  ['note', 'Recado', 'Para quem tem o disco. Aparece junto dele, e pode levar um link, como o de um clipe novo. Um por vez: o novo troca o anterior.'],
  ['music', 'Música no mapa', 'Uma ou mais faixas que só abrem num lugar da cidade. A equipe ouve antes.'],
] as const;
type Kind = (typeof KINDS)[number][0];

const WHO_SEES = OPEN_TEST ? 'Na fase de teste, todo mundo que entra no app vê.' : 'Só quem tem um disco seu vê.';
const choice = 'w-full min-h-[72px] px-5 py-3 rounded-2xl text-left';
const MAX_SONG_MB = 12;
const MAX_TOTAL_MB = 60;
const COVER_SIDE = 900;
const field = 'mt-2 w-full min-h-[52px] px-4 rounded-2xl bg-control text-ink placeholder-muted font-normal';
const file = `${field} py-3 file:mr-4 file:border-0 file:bg-transparent file:text-ink file:font-bold`;
const label = 'block font-bold text-ink';
const small = 'w-11 h-11 flex items-center justify-center text-muted hover:text-ink disabled:opacity-30';

const STATUS: Record<ArtistDrop['status'], string> = {
  waiting: 'esperando a equipe',
  live: 'no ar',
  off: 'fora do mapa, fica com quem já resgatou',
  hidden: 'a equipe não publicou',
};
const describe = (d: ArtistDrop, artist: FansArtist): [title: string, line: string] => {
  if (d.kind === 'music') return [d.title, `${songCount(d.songs.length)} em ${d.city}`];
  const disc = artist.discs.find((x) => x.id === d.projectId)?.title ?? 'disco';
  return [d.text, `Recado em ${disc}`];
};

/** The artist's area: their page, a note or music in a place for who has their discs, the sale in person, and where the CDs sold in the app went. */
export const ForFansView: React.FC<ForFansViewProps> = ({ artists, editing, onOpenPage, onSellInPerson, onBack, onChanged }) => {
  const [name, setName] = useState(editing ?? artists.find((a) => a.mine)?.name ?? artists[0].name);
  const artist = artists.find((a) => a.name === name) ?? artists[0];
  const [sent, setSent] = useState<ArtistDrop[]>();
  const [regions, setRegions] = useState<RegionSales[]>([]);
  const [kind, setKind] = useState<Kind | null>(editing ? 'profile' : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const shown = useRef(name);
  shown.current = name;
  const load = () =>
    listSent([name])
      // The team may have gone on to another artist meanwhile
      .then((list) => shown.current === name && setSent(list))
      .catch((err) => {
        console.error('Falha ao ler o que o artista mandou:', err);
        setMessage('Não deu para ver o que você já mandou. Veja a internet e abra de novo.');
      });
  useEffect(() => {
    setSent(undefined);
    setRegions([]);
    void load();
    listRegionSales(name)
      .then((list) => shown.current === name && setRegions(list))
      .catch((err) => console.error('Falha ao ler as regiões:', err));
  }, [name]);

  const remove = async (drop: ArtistDrop) => {
    const [title] = describe(drop, artist);
    const onMap = drop.kind === 'music' && drop.status === 'live';
    if (!confirm(onMap ? `Tirar "${title}" do mapa? Quem já resgatou continua com a música.` : `Apagar "${title.slice(0, 60)}"?`)) return;
    setBusy(true);
    try {
      await takeBack(drop);
      setMessage(onMap ? 'Saiu do mapa.' : 'Apagado.');
      await load();
      onChanged();
    } catch (err) {
      console.error('Falha ao tirar:', err);
      setMessage('Não deu para tirar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  const onSaved = async () => {
    setMessage(
      kind === 'profile'
        ? 'Pronto. O perfil já está no ar.'
        : kind === 'note'
          ? 'Pronto. O recado já está no disco.'
          : 'Enviado. Assim que a equipe aprovar, aparece no app.'
    );
    setKind(null);
    window.scrollTo({ top: 0 });
    await load();
    onChanged();
  };

  return (
    <div className="max-w-lg mx-auto">
      <PageBar onBack={onBack} />
      <div className="flex items-center gap-4">
        <ArtistFace name={name} className="w-14 h-14 text-2xl" />
        <div className="min-w-0">
          <h1 className="text-2xl leading-tight font-bold text-ink break-words">{shownName(name)}</h1>
          <button onClick={() => onOpenPage(name)} className="min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4">
            Ver a página
          </button>
        </div>
      </div>

      {artists.length > 1 && (
        <label className={`${label} mt-6`}>
          Artista
          <select
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setKind(null);
              setMessage(null);
            }}
            className={field}
          >
            {artists.map((a) => (
              <option key={a.name} value={a.name}>
                {shownName(a.name)}
              </option>
            ))}
          </select>
        </label>
      )}

      <div role="group" aria-label="O que você quer fazer" className="mt-5 space-y-2">
        {KINDS.filter(([id]) => artist.mine || id === 'profile').map(([id, title, about]) => (
          <button
            key={id}
            aria-pressed={kind === id}
            onClick={() => {
              setKind(kind === id ? null : id);
              setMessage(null);
            }}
            className={`${choice} ${kind === id ? 'bg-control-hover ring-2 ring-athos-400' : 'bg-control'}`}
          >
            <span className="block font-bold text-ink">{title}</span>
            <span className="block text-sm text-muted">{about}</span>
          </button>
        ))}
        <button onClick={onSellInPerson} className={`${choice} bg-control flex items-center gap-4`}>
          <span className="flex-1">
            <span className="block font-bold text-ink">Vender em mãos</span>
            <span className="block text-sm text-muted">Escaneie o CD, mostre o Pix e entregue.</span>
          </span>
          <ChevronRight aria-hidden="true" className="w-5 h-5 text-muted shrink-0" />
        </button>
      </div>
      {message && (
        <p role="status" className="mt-4 p-4 rounded-2xl bg-panel text-ink">
          {message}
        </p>
      )}

      {(kind === 'note' || kind === 'music') && <p className="mt-6 text-muted">{WHO_SEES}</p>}
      {kind === 'profile' ? (
        <ArtistProfileForm key={name} artistName={name} onSaved={() => void onSaved()} />
      ) : kind === 'music' ? (
        <MusicForm key={name} artist={artist} onSaved={onSaved} />
      ) : (
        kind && <NoteForm key={name} artist={artist} onSaved={onSaved} />
      )}

      {artist.mine && sent && sent.length > 0 && (
        <section aria-labelledby="sent-title" className="mt-10">
          <h2 id="sent-title" className="text-lg font-bold text-ink">
            O que você já mandou
          </h2>
          <ul>
            {sent.map((d) => {
              const [title, line] = describe(d, artist);
              return (
                <li key={d.id} className="min-h-[72px] py-2 border-b border-line flex items-center gap-4">
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-ink truncate">{title}</span>
                    <span className="block text-sm text-muted">
                      {line} · {STATUS[d.status]}
                    </span>
                  </span>
                  {d.status !== 'off' && (
                    <button disabled={busy} onClick={() => remove(d)} className="min-h-[48px] px-3 text-muted hover:text-ink disabled:opacity-40">
                      {d.kind === 'music' && d.status === 'live' ? 'Tirar' : 'Apagar'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {regions.length > 0 && (
        <section aria-labelledby="regions-title" className="mt-10">
          <h2 id="regions-title" className="text-lg font-bold text-ink">
            Para onde foram os CDs
          </h2>
          <p className="text-sm text-muted">Só as compras pelo app. As vendas em mãos não entram.</p>
          <ul className="mt-1">
            {regions.map((r) => (
              <li key={r.region} className="min-h-[48px] flex items-center justify-between gap-6 border-b border-line text-ink">
                {r.region}
                <span className="tabular-nums">
                  {r.count} {r.count === 1 ? 'CD' : 'CDs'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

interface FormProps {
  artist: FansArtist;
  onSaved: () => Promise<void>;
}

const Send: React.FC<{ error: string | null; busy: string | false; children: string }> = ({ error, busy, children }) => (
  <>
    {error && (
      <p role="alert" className="text-amber-300">
        {error}
      </p>
    )}
    <button
      type="submit"
      disabled={busy !== false}
      className="w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
    >
      {busy || children}
    </button>
  </>
);

/** The note that goes beside a disc. */
const NoteForm: React.FC<FormProps> = ({ artist, onSaved }) => {
  const [projectId, setProjectId] = useState(artist.discs[0].id);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setError('Escreva o recado.');
    setError(null);
    setBusy(true);
    try {
      await saveDrop({
        id: crypto.randomUUID(),
        artistName: artist.name,
        kind: 'note',
        status: 'live',
        projectId,
        text: text.trim(),
        createdAt: Date.now(),
      });
    } catch (err) {
      console.error('Falha ao mandar o recado:', err);
      setBusy(false);
      return setError('Não deu para enviar. Veja a internet e tente de novo.');
    }
    await onSaved();
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-6">
      {artist.discs.length > 1 && (
        <label className={label}>
          Disco
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={field}>
            {artist.discs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={label}>
        Recado
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} className={`${field} py-3`} />
      </label>
      <Send error={error} busy={busy && 'Enviando…'}>
        Publicar recado
      </Send>
    </form>
  );
};

interface ChosenSong {
  key: string;
  file: File;
  title: string;
  durationSec: number;
}

/** One or more songs in a place, in the artist's order, like a small disc. */
const MusicForm: React.FC<FormProps> = ({ artist, onSaved }) => {
  const home = findRegionLocation(artist.city, artist.state) ?? REGION_LOCATIONS[0];
  // The same through every try: a second one goes over what the first left behind
  const [id] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [cover, setCover] = useState<File>();
  const [back, setBack] = useState<File>();
  const [songs, setSongs] = useState<ChosenSong[]>([]);
  const [placeKey, setPlaceKey] = useState(`${home.n}|${home.uf}`);
  const [spot, setSpot] = useState({ lat: home.lat, lng: home.lng });
  const [busy, setBusy] = useState<string | false>(false);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const choose = async (files: File[]) => {
    setError(null);
    const read = await Promise.all(
      files.map(async (f): Promise<ChosenSong | string> => {
        if (!songType(f)) return `"${f.name}" não é MP3 nem M4A.`;
        if (f.size > MAX_SONG_MB * 1024 * 1024) return `"${f.name}" passa de ${MAX_SONG_MB} MB.`;
        return songLength(f).then(
          (durationSec) => ({ key: crypto.randomUUID(), file: f, title: songTitle(f.name), durationSec }),
          () => `"${f.name}" não abriu.`
        );
      })
    );
    const wrong = read.filter((r) => typeof r === 'string');
    if (wrong.length > 0) setError(wrong.join(' '));
    setSongs((all) => [...all, ...read.filter((r) => typeof r !== 'string')]);
    // The same file can be chosen again after it is taken out
    if (picker.current) picker.current.value = '';
  };
  const move = (from: number, to: number) =>
    setSongs((all) => {
      const next = [...all];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  const problem = (): string | null => {
    if (title.trim().length < 2) return 'Dê um nome ao projeto.';
    if (!cover) return 'Escolha a capa.';
    if (songs.length === 0) return 'Escolha pelo menos uma faixa.';
    if (songs.length > MAX_PLACE_SONGS) return `São até ${MAX_PLACE_SONGS} faixas.`;
    if (songs.some((s) => !s.title.trim())) return 'Toda faixa precisa de um nome.';
    if (songs.reduce((sum, s) => sum + s.file.size, 0) > MAX_TOTAL_MB * 1024 * 1024) return `As faixas juntas podem ter até ${MAX_TOTAL_MB} MB.`;
    if (!isInRegion(spot.lat, spot.lng)) return `O lugar precisa ser no ${REGION_NAME}.`;
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const wrong = problem();
    setError(wrong);
    if (wrong) return;
    const sending = (done: number) => `Enviando ${Math.min(done + 1, songs.length)} de ${songs.length}…`;
    setBusy(sending(0));
    let files: MusicFiles;
    try {
      files = {
        cover: await shrinkPhoto(cover!, COVER_SIDE),
        back: back && (await shrinkPhoto(back, COVER_SIDE)),
        songs: songs.map((s) => new Blob([s.file], { type: songType(s.file) })),
      };
    } catch {
      setBusy(false);
      return setError('Não deu para abrir a capa ou a contracapa. Tente uma imagem em JPG ou PNG.');
    }
    const [city, state] = placeKey.split('|');
    try {
      await saveDrop(
        {
          id,
          artistName: artist.name,
          kind: 'music',
          status: 'waiting',
          title: title.trim(),
          text: text.trim() || undefined,
          hasBack: files.back ? true : undefined,
          songs: songs.map((s, i) => ({ title: s.title.trim(), durationSec: s.durationSec, type: files.songs[i].type, parts: 1 })),
          city,
          state,
          coordinates: spot,
          createdAt: Date.now(),
        },
        files,
        (done) => setBusy(sending(done))
      );
    } catch (err) {
      console.error('Falha ao mandar a música:', err);
      setBusy(false);
      return setError('Não deu para enviar. Veja a internet e tente de novo.');
    }
    await onSaved();
  };

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-6">
      <label className={label}>
        Nome do projeto
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} />
      </label>
      <label className={label}>
        Capa, quadrada
        <input type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0])} className={file} />
      </label>
      <label className={label}>
        Contracapa, quadrada (opcional)
        <input type="file" accept="image/*" onChange={(e) => setBack(e.target.files?.[0])} className={file} />
      </label>
      <div>
        <label className={label}>
          Faixas, em MP3 ou M4A
          <input
            ref={picker}
            type="file"
            multiple
            accept=".mp3,.m4a,audio/mpeg,audio/mp4"
            onChange={(e) => void choose([...(e.target.files ?? [])])}
            className={file}
          />
        </label>
        {songs.length > 0 && (
          <ol className="mt-3">
            {songs.map((s, i) => (
              <li key={s.key} className="flex items-center gap-1 border-b border-line">
                <span className="w-6 text-muted tabular-nums">{i + 1}</span>
                <input
                  value={s.title}
                  onChange={(e) => setSongs((all) => all.map((x) => (x.key === s.key ? { ...x, title: e.target.value } : x)))}
                  aria-label={`Nome da faixa ${i + 1}`}
                  maxLength={120}
                  className="flex-1 min-w-0 min-h-[52px] bg-transparent text-ink"
                />
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Subir ${s.title}`} className={small}>
                  <ArrowUp className="w-5 h-5" />
                </button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === songs.length - 1} aria-label={`Descer ${s.title}`} className={small}>
                  <ArrowDown className="w-5 h-5" />
                </button>
                <button type="button" onClick={() => setSongs((all) => all.filter((x) => x.key !== s.key))} aria-label={`Tirar ${s.title}`} className={small}>
                  <X className="w-5 h-5" />
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <label className={label}>
        Sobre o projeto (opcional)
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} className={`${field} py-3`} />
      </label>
      <div>
        <label className={label}>
          Lugar
          <select
            value={placeKey}
            onChange={(e) => {
              const [n, uf] = e.target.value.split('|');
              const place = findRegionLocation(n, uf)!;
              setPlaceKey(e.target.value);
              setSpot({ lat: place.lat, lng: place.lng });
            }}
            className={field}
          >
            {REGION_LOCATIONS.map((c) => (
              <option key={`${c.n}|${c.uf}`} value={`${c.n}|${c.uf}`}>
                {c.n}, {c.uf}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3">
          <PinDropMiniMap
            lat={spot.lat}
            lng={spot.lng}
            focusKey={placeKey}
            onChange={(lat, lng) => setSpot({ lat, lng })}
            hint="Toque no mapa ou arraste até o lugar."
          />
        </div>
        <p className="mt-3 p-4 rounded-2xl bg-panel text-ink">
          Use sempre um lugar público, nunca a casa de alguém. A música abre para quem chegar a {OPEN_METERS} metros e fica com a pessoa para sempre.
        </p>
      </div>
      <Send error={error} busy={busy}>
        Mandar para a equipe
      </Send>
    </form>
  );
};
