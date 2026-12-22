import React, { useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type { MusicProject } from '../types/music';
import type { ReleaseFiles } from '../lib/persistence';
import { isDemoMode } from '../lib/firebase';
import { useEscape } from '../lib/useEscape';
import { ENTORNO_CITIES, REGION_LOCATIONS, REGION_NAME, checkDeviceInRegion, findRegionLocation } from '../config/region';
import { validateCoverDimensions } from '../utils/releaseValidation';
import { webLink } from '../utils/listen';
import { parseDuration } from '../utils/duration';
import { PinDropMiniMap } from './PinDropMiniMap';

interface NewProjectModalProps {
  onClose: () => void;
  onSaveProject: (project: MusicProject, files: ReleaseFiles) => void;
  /** Signed-in account: name, @handle and RA prefill the form. */
  artist?: { name: string; handle: string; city?: string; state?: string } | null;
  /** This account already has a release on the map (it will be archived) */
  hasActiveRelease?: boolean;
}

/** Whether the release comes out on CD (each copy gets a one-time code) */
type CdChoice = 'have' | 'want' | 'none';
const CD_OPTIONS: [CdChoice, string][] = [
  ['have', 'Pronto'],
  ['want', 'Vai ser feito'],
  ['none', 'Sem CD'],
];

const field = 'w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-control text-ink placeholder-muted';
const labelText = 'block mb-1.5 text-[15px] font-bold text-ink';

/** The team's form for a new disc. Nothing is filled in on its own: what is left empty stays out of the page. */
export const NewProjectModal: React.FC<NewProjectModalProps> = ({ onClose, onSaveProject, artist, hasActiveRelease = false }) => {
  useEscape(true, onClose);
  const [title, setTitle] = useState('');
  const [artistName, setArtistName] = useState(artist?.name ?? '');
  const [genre, setGenre] = useState('');
  const [listenUrl, setListenUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [otherUrl, setOtherUrl] = useState('');
  const [description, setDescription] = useState('');
  const [credits, setCredits] = useState('');
  const [cover, setCover] = useState<{ file: File; url: string } | null>(null);
  const [tracks, setTracks] = useState([{ title: '', duration: '' }]);
  const [cdChoice, setCdChoice] = useState<CdChoice>('have');
  const [cdCopies, setCdCopies] = useState('');
  const startPlace = (artist?.city && findRegionLocation(artist.city, artist.state)) || REGION_LOCATIONS[0];
  const [place, setPlace] = useState({ city: startPlace.n, state: startPlace.uf, lat: startPlace.lat, lng: startPlace.lng });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pickCover = (file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const check = validateCoverDimensions(img.naturalWidth, img.naturalHeight);
      if (check.valid) {
        setCover({ file, url });
        setError(null);
      } else {
        URL.revokeObjectURL(url);
        setError(check.error ?? 'A capa pode ter no máximo 3000 × 3000 pixels.');
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Não foi possível abrir essa imagem. Use JPG, PNG ou WEBP.');
    };
    img.src = url;
  };

  const pickPlace = (value: string) => {
    const [name, uf] = value.split('|');
    const found = findRegionLocation(name, uf);
    if (found) setPlace({ city: found.n, state: found.uf, lat: found.lat, lng: found.lng });
  };

  const setTrack = (i: number, change: Partial<(typeof tracks)[number]>) =>
    setTracks((prev) => prev.map((t, n) => (n === i ? { ...t, ...change } : t)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const named = tracks.filter((t) => t.title.trim());
    const links = [youtubeUrl, otherUrl].map((u) => u.trim()).filter(Boolean);
    const copies = Math.floor(Number(cdCopies));
    const problem = !cover
      ? 'Escolha a capa.'
      : named.length === 0
        ? 'Escreva o nome de pelo menos uma faixa.'
        : named.some((t) => parseDuration(t.duration) === null)
          ? 'Escreva a duração das faixas como 3:25, ou deixe em branco.'
          : [listenUrl.trim(), ...links].some((u) => u && !webLink(u))
            ? 'Os links precisam começar com https://'
            : cdChoice !== 'none' && !(copies >= 1 && copies <= 5000)
              ? 'Diga quantos CDs, de 1 a 5000.'
              : null;
    if (problem || !cover) {
      setError(problem);
      return;
    }

    // Demo build: nothing leaves the browser, so the device location is not checked
    if (!isDemoMode) {
      setBusy(true);
      const check = await checkDeviceInRegion();
      setBusy(false);
      if (!check.ok) {
        setError(check.message);
        return;
      }
    }

    const now = Date.now();
    const name = artistName.trim();
    onSaveProject(
      {
        id: `proj-${now}`,
        title: title.trim(),
        slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        artistName: name,
        artistHandle: artist && artist.name === name ? `@${artist.handle}` : '',
        artistBio: '',
        releaseDate: new Date(now).toISOString().split('T')[0],
        genre: genre.trim(),
        subgenre: '',
        city: place.city,
        state: place.state,
        country: 'Brasil',
        coordinates: { lat: place.lat, lng: place.lng },
        coverArt: cover.url,
        accentColor: '#1f4fd8',
        pricingModel: 'free',
        priceBrl: 0,
        catalogNumber: '',
        description: description.trim(),
        linerNotes: credits.trim(),
        tags: [],
        tracks: named.map((t, i) => ({
          id: `t-${now}-${i}`,
          title: t.title.trim(),
          durationSec: parseDuration(t.duration) ?? 0,
          trackNumber: i + 1,
        })),
        regionVerifiedAt: now,
        // Left out when empty: the database refuses undefined values
        ...(listenUrl.trim() && { listenUrl: listenUrl.trim() }),
        ...(links.length > 0 && { links }),
        ...(cdChoice !== 'none' && { cd: { status: cdChoice, copies } }),
      },
      { cover: cover.file }
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center sm:p-4 overflow-y-auto bg-black/70">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label="Novo disco"
        className="w-full max-w-xl min-h-dvh sm:min-h-0 my-auto p-5 sm:p-8 bg-panel sm:rounded-3xl space-y-7"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold text-ink">Novo disco</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl hover:bg-control-hover"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <label className="block w-48 cursor-pointer">
          <span className="sr-only">Capa, até 3000 por 3000 pixels</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => pickCover(e.target.files?.[0])}
            className="peer sr-only"
          />
          <span className="block aspect-square rounded-3xl overflow-hidden bg-control text-muted peer-focus-visible:outline-2">
            {cover ? (
              <img src={cover.url} alt="Capa escolhida" className="w-full h-full object-cover" />
            ) : (
              <span className="w-full h-full flex flex-col items-center justify-center gap-2">
                <ImagePlus className="w-7 h-7" /> Escolher a capa
              </span>
            )}
          </span>
        </label>

        <label className="block">
          <span className={labelText}>Nome do disco</span>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={field} />
        </label>
        <label className="block">
          <span className={labelText}>Artista</span>
          <input required value={artistName} onChange={(e) => setArtistName(e.target.value)} maxLength={80} className={field} />
        </label>

        <fieldset>
          <legend className={labelText}>Faixas, na ordem do disco</legend>
          <div className="space-y-2">
            {tracks.map((t, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-5 text-right text-muted tabular-nums">{i + 1}</span>
                <input
                  value={t.title}
                  onChange={(e) => setTrack(i, { title: e.target.value })}
                  aria-label={`Nome da faixa ${i + 1}`}
                  placeholder="Nome"
                  className={`${field} flex-1 min-w-0`}
                />
                <input
                  value={t.duration}
                  onChange={(e) => setTrack(i, { duration: e.target.value })}
                  aria-label={`Duração da faixa ${i + 1}`}
                  placeholder="3:25"
                  className={`${field} !w-20 !px-2 text-center`}
                />
                <button
                  type="button"
                  onClick={() => setTracks((prev) => prev.filter((_, n) => n !== i))}
                  disabled={tracks.length === 1}
                  aria-label={`Remover faixa ${i + 1}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted hover:text-ink disabled:opacity-30"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setTracks((prev) => [...prev, { title: '', duration: '' }])}
            className="mt-2 w-full min-h-[48px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" /> Adicionar faixa
          </button>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className={labelText}>Links</legend>
          {(
            [
              ['Spotify', listenUrl, setListenUrl],
              ['YouTube', youtubeUrl, setYoutubeUrl],
              ['Outro link', otherUrl, setOtherUrl],
            ] as const
          ).map(([label, value, set]) => (
            <input
              key={label}
              type="url"
              value={value}
              onChange={(e) => set(e.target.value)}
              aria-label={label}
              placeholder={label}
              maxLength={500}
              className={field}
            />
          ))}
        </fieldset>

        <fieldset>
          <legend className={labelText}>CD</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="CD">
            {CD_OPTIONS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={cdChoice === value}
                onClick={() => setCdChoice(value)}
                className={`min-h-[48px] px-2 rounded-2xl font-bold text-[15px] ${
                  cdChoice === value ? 'bg-action text-white' : 'bg-control text-ink hover:bg-control-hover'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {cdChoice !== 'none' && (
            <label className="block mt-3">
              <span className={labelText}>Quantos CDs</span>
              <input
                type="number"
                min={1}
                max={5000}
                value={cdCopies}
                onChange={(e) => setCdCopies(e.target.value)}
                className={`${field} !w-32`}
              />
              <span className="block mt-1.5 text-[15px] text-muted">Cada CD ganha um código, pronto para imprimir.</span>
            </label>
          )}
        </fieldset>

        <div>
          <label className="block mb-3">
            <span className={labelText}>Onde foi feito ({REGION_NAME})</span>
            <select value={`${place.city}|${place.state}`} onChange={(e) => pickPlace(e.target.value)} className={field}>
              <optgroup label="Distrito Federal">
                {REGION_LOCATIONS.filter((c) => c.uf === 'DF').map((c) => (
                  <option key={c.n} value={`${c.n}|DF`}>
                    {c.n}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Entorno (GO)">
                {ENTORNO_CITIES.map((c) => (
                  <option key={c.n} value={`${c.n}|GO`}>
                    {c.n}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <PinDropMiniMap
            lat={place.lat}
            lng={place.lng}
            focusKey={`${place.city}|${place.state}`}
            onChange={(lat, lng) => setPlace((p) => ({ ...p, lat, lng }))}
          />
        </div>

        <label className="block">
          <span className={labelText}>Gênero</span>
          <input value={genre} onChange={(e) => setGenre(e.target.value)} maxLength={60} className={field} />
        </label>
        <label className="block">
          <span className={labelText}>Sobre o disco</span>
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={field} />
        </label>
        <label className="block">
          <span className={labelText}>Créditos</span>
          <textarea rows={3} value={credits} onChange={(e) => setCredits(e.target.value)} className={field} />
        </label>

        {hasActiveRelease && (
          <p className="text-[15px] text-muted">
            Este disco toma o lugar do anterior no mapa. O anterior continua na loja e na página do artista.
          </p>
        )}
        {error && (
          <p role="alert" className="p-4 rounded-2xl bg-red-950 text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover disabled:opacity-40 text-white font-bold"
        >
          {busy ? 'Confirmando a localização…' : 'Publicar'}
        </button>
      </form>
    </div>
  );
};
