import React, { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { REGION_LOCATIONS } from '../config/region';
import { shownName } from '../data/artists';
import { FieldGroup, FieldRow, Switch } from './BoxParts';
import { GlassGroup } from './GlassGroup';
import { deleteRelease, saveRelease, setInShop, useShopState } from '../lib/releasesStore';
import type { MusicProject } from '../types/music';
import { isInShop, releaseDisc, type Release } from '../types/releases';
import { artistKey, newestFirst } from '../utils/activeReleases';
import { asText } from '../utils/asText';
import { shrinkPhoto } from '../utils/shrinkPhoto';

/** The largest that fits is used. The database takes documents of up to 1 MB, with the cover and the back cover in it */
const COVER_SIDES = [900, 700, 500];
const MAX_COVER = 470_000;
const quiet = 'min-h-[44px] px-3 text-muted hover:text-ink disabled:opacity-40';
const FAILED = 'Não deu para salvar. Veja a internet e tente de novo.';

/** One change at a time, and what to say when it fails. */
function useStep() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (step: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await step();
    } catch (err) {
      console.error('Falha ao mudar a Loja:', err);
      setError(FAILED);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

/** "Na loja": every disc with a CD, each one in the shop or out of it by its switch. The ones that were never there can still be changed. */
export const InShop: React.FC<{ discs: MusicProject[] }> = ({ discs }) => {
  const shop = useShopState();
  const { busy, error, run } = useStep();
  const [editing, setEditing] = useState<Release | null>(null);
  const waiting = shop.releases.filter((r) => !r.published);
  const artists = [...new Set([...discs, ...shop.releases].map((d) => d.artistName))];
  if (editing) return <ReleaseForm key={editing.id} initial={editing} artists={artists} onDone={() => setEditing(null)} />;

  const made = discs.filter((d) => d.cd && !waiting.some((r) => r.id === d.id)).sort(newestFirst);
  const isIn = (d: MusicProject) => isInShop(d.id, shop);
  const all = [...waiting.map(releaseDisc).sort(newestFirst), ...made.filter(isIn), ...made.filter((d) => !isIn(d))];
  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-amber-300">
          {error}
        </p>
      )}
      {all.length === 0 && <p className="text-muted">Nenhum disco ainda. O primeiro entra por Lançamentos.</p>}
      {all.length > 0 && <GlassGroup><ul>
        {all.map((d) => {
          const release = waiting.find((r) => r.id === d.id);
          const on = !release && isIn(d);
          return (
            <li key={d.id} data-glass className="p-3">
              <div className="flex items-center gap-3">
                <img src={d.coverArt} alt="" className={`w-14 h-14 rounded-2xl object-cover bg-control shrink-0 ${on ? '' : 'opacity-50'}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-ink truncate">{d.title}</p>
                  <p className="text-[15px] text-muted truncate">{on ? shownName(d.artistName) : 'Fora da Loja'}</p>
                </div>
                <Switch
                  on={on}
                  disabled={busy}
                  label={`${d.title} na Loja`}
                  onChange={(next) => (next || confirm(`Tirar "${d.title}" da Loja? Quem já tem o disco continua com ele.`)) && void run(() => setInShop(d.id, next))}
                />
              </div>
              {release && (
                <div className="mt-1 pl-[56px] flex">
                  <button disabled={busy} onClick={() => setEditing(release)} className={quiet}>
                    Editar
                  </button>
                  <button disabled={busy} onClick={() => confirm(`Apagar "${d.title}"? Não dá para desfazer.`) && run(() => deleteRelease(d.id))} className={quiet}>
                    Apagar
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul></GlassGroup>}
    </>
  );
};

/** One side of the case: tap to choose its picture, or to change it. */
const PicturePick: React.FC<{ name: string; picture?: string; onPick: (file?: File) => void }> = ({ name, picture, onPick }) => (
  <label className="cover-pick relative aspect-square rounded-3xl overflow-hidden bg-control flex flex-col items-center justify-center gap-1.5 text-[15px] font-bold text-ink cursor-pointer">
    <input type="file" accept="image/*" onChange={(e) => onPick(e.target.files?.[0])} aria-label={`${picture ? 'Trocar' : 'Escolher'} ${name.toLowerCase()}`} className="sr-only" />
    {picture ? (
      <img src={picture} alt={`${name} escolhida`} className="absolute inset-0 w-full h-full object-cover" />
    ) : (
      <>
        <ImagePlus className="w-7 h-7 text-athos-300" strokeWidth={1.6} aria-hidden="true" />
        {name}
      </>
    )}
  </label>
);

const ReleaseForm: React.FC<{ initial?: Release; artists: string[]; onDone: () => void }> = ({ initial, artists, onDone }) => {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [artist, setArtist] = useState(initial ? shownName(initial.artistName) : '');
  const [releaseDate, setReleaseDate] = useState(initial?.releaseDate ?? '');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [cdReady, setCdReady] = useState(initial?.cdReady ?? false);
  const [cover, setCover] = useState(initial?.cover);
  const [back, setBack] = useState(initial?.back);
  const { busy, error, setError, run } = useStep();

  const pick = async (keep: (picture: string) => void, file?: File) => {
    if (!file) return;
    setError(null);
    try {
      for (const side of COVER_SIDES) {
        const text = await asText(await shrinkPhoto(file, side));
        if (text.length <= MAX_COVER) return keep(text);
      }
      setError('Essa imagem ficou pesada demais. Escolha outra.');
    } catch {
      setError('Não deu para abrir essa imagem. Use JPG ou PNG.');
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cover) return setError('Escolha a capa.');
    // Only a cover kept before there was a back cover can be this heavy
    if (cover.length + (back?.length ?? 0) > 2 * MAX_COVER) return setError('As duas imagens juntas ficaram pesadas demais. Escolha a capa de novo.');
    if (!title.trim()) return setError('Escreva o nome do disco.');
    if (!artist.trim()) return setError('Escreva o nome do artista.');
    if (!releaseDate) return setError('Escolha o dia do lançamento.');
    // The same artist written another way would become two
    const known = artists.find((name) => [name, shownName(name)].some((n) => artistKey(n) === artistKey(artist)));
    const release: Release = {
      id: initial?.id ?? `disco-${crypto.randomUUID()}`,
      title: title.trim(),
      artistName: known ?? artist.trim(),
      cover,
      ...(back && { back }),
      releaseDate,
      ...(place && { place }),
      cdReady,
      published: false,
      createdAt: initial?.createdAt ?? Date.now(),
    };
    void run(async () => {
      await saveRelease(release);
      onDone();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <PicturePick name="Capa" picture={cover} onPick={(file) => void pick(setCover, file)} />
        <PicturePick name="Contracapa" picture={back} onPick={(file) => void pick(setBack, file)} />
      </div>
        <FieldGroup>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} aria-label="Nome do disco" placeholder="Nome do disco" className="font-bold" />
          <input value={artist} onChange={(e) => setArtist(e.target.value)} maxLength={120} list="release-artists" autoComplete="off" aria-label="Artista" placeholder="Artista" />
        </FieldGroup>
        <datalist id="release-artists">
          {artists.map((name) => (
            <option key={name} value={shownName(name)} />
          ))}
        </datalist>
      <FieldGroup>
        <FieldRow name="Lança em">
          <input type="date" value={releaseDate} onChange={(e) => setReleaseDate(e.target.value)} />
        </FieldRow>
        <FieldRow name="Cidade">
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            <option value="">Ainda não sei</option>
            {REGION_LOCATIONS.map((c) => (
              <option key={`${c.n}|${c.uf}`} value={`${c.n}|${c.uf}`}>
                {c.n}, {c.uf}
              </option>
            ))}
          </select>
        </FieldRow>
        <FieldRow name="CDs já prontos">
          <Switch on={cdReady} onChange={setCdReady} />
        </FieldRow>
      </FieldGroup>
      {error && (
        <p role="alert" className="text-amber-300">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="w-full min-h-[56px] glass-action font-bold disabled:opacity-40">
        {busy ? 'Salvando…' : 'Guardar disco'}
      </button>
      {initial && (
        <button type="button" onClick={onDone} className={`w-full ${quiet}`}>
          Cancelar
        </button>
      )}
    </form>
  );
};

/** "Lançamentos", Disco: a new one. It waits in "Na loja", off, and only the team sees it until it is switched on. */
export const Releases: React.FC<{ discs: MusicProject[] }> = ({ discs }) => {
  const shop = useShopState();
  /** Goes up when a disc is kept: the form starts over for the next one */
  const [round, setRound] = useState(0);
  const artists = [...new Set([...discs, ...shop.releases].map((d) => d.artistName))];
  return (
    <>
      <ReleaseForm key={round} artists={artists} onDone={() => setRound(round + 1)} />
      <p role="status" className={`mt-4 text-[15px] ${round ? 'text-ink' : 'text-muted'}`}>
        {round ? 'Guardado. Para vender, ligue o disco em Na loja.' : 'Só a equipe vê, até você ligar em Na loja.'}
      </p>
    </>
  );
};
