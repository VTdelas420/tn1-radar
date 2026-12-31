import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronRight, HandCoins, LockOpen, MapPin, MessageSquareText, UserRound, X } from 'lucide-react';
import { OPEN_TEST } from '../config/phase';
import { REGION_LOCATIONS, REGION_NAME, findRegionLocation, isInRegion } from '../config/region';
import { shownName } from '../data/artists';
import type { MusicFiles } from '../lib/dropsCloud';
import { listSent, saveDrop, takeBack } from '../lib/dropsStore';
import { listRegionSales } from '../lib/ordersStore';
import { MAX_PLACE_SONGS, OPEN_METERS, songCount, type ArtistDrop } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import type { RegionSales } from '../utils/orders';
import { shrinkPhoto } from '../utils/shrinkPhoto';
import { songLength, songTitle, songType } from '../utils/songFile';
import { ArtistFace } from './ArtistFace';
import { ArtistProfileForm } from './ArtistProfileForm';
import { FieldGroup } from './BoxParts';
import { GlassGroup } from './GlassGroup';
import { OpenSongsForm } from './OpenSongsForm';
import { PinDropMiniMap } from './PinDropMiniMap';

export interface FansArtist {
  name: string;
  city: string;
  state: string;
  discs: MusicProject[];
  /** This account is the artist's; the team only helps with the profile and the open songs */
  mine: boolean;
}

interface ForFansViewProps {
  /** The artist of this account; all of them for the team */
  artists: FansArtist[];
  /** Opens on this artist's profile, ready to change */
  editing?: string;
  /** To the artist's page, as everyone sees it */
  onOpenPage: (name: string) => void;
  /** Not for the team, whose tile for it is right there */
  onSellInPerson?: () => void;
  /** Something came in or went out: the app reads it again */
  onChanged: () => void;
}

const KINDS = [
  ['profile', 'Perfil', 'Foto, nome, bio e links', UserRound],
  ['open', 'O que fica aberto', 'As faixas que tocam antes de comprar', LockOpen],
  ['note', 'Recado', 'Uma mensagem junto do disco', MessageSquareText],
  ['music', 'Música no mapa', 'Faixas que abrem num lugar', MapPin],
] as const;
type Kind = (typeof KINDS)[number][0];

const WHO_SEES = OPEN_TEST ? 'Na fase de teste, todo mundo que entra no app vê.' : 'Só quem tem um disco seu vê.';
/** What each form does that its row does not say */
const HOW = { note: 'O novo troca o anterior, e pode levar um link.', music: 'A equipe ouve antes de publicar.' };
const choice = 'w-full min-h-[68px] pl-4 pr-3 py-2.5 flex items-center gap-4 text-left';
const Choice: React.FC<{ Icon: typeof MapPin; title: string; about: string; End?: typeof MapPin }> = ({ Icon, title, about, End = ChevronRight }) => (
  <>
    <Icon className="w-6 h-6 shrink-0 text-athos-300" strokeWidth={1.6} aria-hidden="true" />
    <span className="flex-1 min-w-0">
      <span className="block font-bold text-ink">{title}</span>
      <span className="block text-[15px] text-muted">{about}</span>
    </span>
    <End className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />
  </>
);
const MAX_SONG_MB = 12;
const MAX_TOTAL_MB = 60;
const COVER_SIDE = 900;
const field = 'mt-2 w-full min-h-[52px] px-4 rounded-2xl bg-control text-ink placeholder-muted font-normal';
const file = `${field} py-3 file:mr-4 file:border-0 file:bg-transparent file:text-ink file:font-bold`;
const label = 'field-label block font-bold text-ink';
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
export const ForFansView: React.FC<ForFansViewProps> = ({ artists, editing, onOpenPage, onSellInPerson, onChanged }) => {
  const [name, setName] = useState(editing ?? artists.find((a) => a.mine)?.name ?? artists[0].name);
  const artist = artists.find((a) => a.name === name) ?? artists[0];
  const withPlayer = artist.discs.filter((d) => d.player && d.tracks.length > 0);
  const [sent, setSent] = useState<ArtistDrop[]>();
  const [regions, setRegions] = useState<RegionSales[]>([]);
  const [kind, setKind] = useState<Kind | null>(editing ? 'profile' : null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);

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
        : kind === 'open'
          ? OPEN_TEST
            ? 'Salvo. Na fase de teste todas as faixas ainda tocam para todo mundo.'
            : 'Salvo. Já está valendo no disco.'
        : kind === 'note'
          ? 'Pronto. O recado já está no disco.'
          : 'Enviado. Assim que a equipe aprovar, aparece no app.'
    );
    setKind(null);
    top.current?.scrollIntoView();
    await load();
    onChanged();
  };

  return (
    <div ref={top} className="scroll-mt-24">
      {artists.length > 1 ? (
        <FieldGroup>
          <label className="artist-pick">
            <ArtistFace name={name} className="w-10 h-10 text-lg shrink-0" />
            <select
              aria-label="Artista"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setKind(null);
                setMessage(null);
              }}
              className="font-bold"
            >
              {artists.map((a) => (
                <option key={a.name} value={a.name}>
                  {shownName(a.name)}
                </option>
              ))}
            </select>
          </label>
        </FieldGroup>
      ) : (
        <div className="flex items-center gap-4">
          <ArtistFace name={name} className="w-14 h-14 text-2xl" />
          <h3 className="px-0 min-w-0 text-xl leading-tight font-bold text-ink break-words">{shownName(name)}</h3>
        </div>
      )}

      <div role="group" aria-label="O que você quer fazer" className="mt-4"><GlassGroup>
        {KINDS.filter(([id]) => (id === 'open' ? withPlayer.length > 0 : artist.mine || id === 'profile')).map(([id, title, about, Icon]) => (
          <button
            key={id}
            data-glass
            aria-pressed={kind === id}
            onClick={() => {
              setKind(kind === id ? null : id);
              setMessage(null);
            }}
            className={choice}
          >
            <Choice Icon={Icon} title={title} about={about} />
          </button>
        ))}
        {onSellInPerson && (
          <button data-glass onClick={onSellInPerson} className={choice}>
            <Choice Icon={HandCoins} title="Vender em mãos" about="O código, o Pix e a entrega" />
          </button>
        )}
        <button data-glass onClick={() => onOpenPage(name)} className={choice}>
          <Choice Icon={ArrowUpRight} title="Ver a página" about="Como todo mundo vê" />
        </button>
      </GlassGroup></div>
      {message && (
        <p role="status" className="mt-4 p-5 glass-panel text-ink">
          {message}
        </p>
      )}

      {(kind === 'note' || kind === 'music') && (
        <p className="mt-6 text-[15px] leading-relaxed text-muted">
          {HOW[kind]} {WHO_SEES}
        </p>
      )}
      {kind === 'profile' ? (
        <ArtistProfileForm key={name} artistName={name} onSaved={() => void onSaved()} />
      ) : kind === 'open' ? (
        <OpenSongsForm key={name} discs={withPlayer} onSaved={() => void onSaved()} />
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
          <GlassGroup className="mt-3"><ul>
            {sent.map((d) => {
              const [title, line] = describe(d, artist);
              return (
                <li key={d.id} data-glass className="min-h-[72px] py-2 pl-4 pr-2 flex items-center gap-4">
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
          </ul></GlassGroup>
        </section>
      )}

      {regions.length > 0 && (
        <section aria-labelledby="regions-title" className="mt-10">
          <h2 id="regions-title" className="text-lg font-bold text-ink">
            Para onde foram os CDs
          </h2>
          <p className="text-sm text-muted">Só as compras pelo app. As vendas em mãos não entram.</p>
          <GlassGroup className="mt-3"><ul>
            {regions.map((r) => (
              <li key={r.region} data-glass className="min-h-[48px] px-4 flex items-center justify-between gap-6 text-ink">
                {r.region}
                <span className="tabular-nums">
                  {r.count} {r.count === 1 ? 'CD' : 'CDs'}
                </span>
              </li>
            ))}
          </ul></GlassGroup>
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
      className="w-full min-h-[56px] glass-action font-bold disabled:opacity-40"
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
          <GlassGroup className="mt-3"><ol>
            {songs.map((s, i) => (
              <li key={s.key} data-glass className="pl-3 flex items-center gap-1">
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
          </ol></GlassGroup>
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
            shape="place"
            onChange={(lat, lng) => setSpot({ lat, lng })}
            hint="Toque no mapa ou arraste até o lugar."
          />
        </div>
        <p className="mt-3 p-5 glass-panel text-ink">
          Use sempre um lugar público, nunca a casa de alguém. A música abre para quem chegar a {OPEN_METERS} metros e fica com a pessoa para sempre.
        </p>
      </div>
      <Send error={error} busy={busy}>
        Mandar para a equipe
      </Send>
    </form>
  );
};
