import React, { useState } from 'react';
import { X } from 'lucide-react';
import { REGION_LOCATIONS, REGION_NAME, findRegionLocation, isInRegion } from '../config/region';
import type { DropFiles } from '../lib/artistDrops';
import { useEscape } from '../lib/useEscape';
import { DROP_LABEL, type ArtistDrop, type DropKind } from '../types/artistDrops';
import { webLink } from '../utils/listen';
import { PinDropMiniMap } from './PinDropMiniMap';

interface NewDropModalProps {
  /** Artists with a disc on TN1 */
  artists: { name: string; city: string; state: string }[];
  onClose: () => void;
  onSave: (drop: ArtistDrop, files: DropFiles) => void;
}

const MAX_PHOTO_MB = 10;
const KINDS: DropKind[] = ['photo', 'video', 'note'];
const inputClass =
  'w-full min-h-[48px] px-4 py-2 bg-control border border-line rounded-2xl text-ink placeholder-muted focus:outline-none focus:border-athos-400';
const labelClass = 'block text-sm font-bold text-ink mb-1.5';

/** Form to leave something on the map for who has a disc by the artist. */
export const NewDropModal: React.FC<NewDropModalProps> = ({ artists, onClose, onSave }) => {
  useEscape(true, onClose);
  const placeOf = (name: string) => {
    const artist = artists.find((a) => a.name === name);
    return (artist && findRegionLocation(artist.city, artist.state)) || REGION_LOCATIONS[0];
  };
  const first = placeOf(artists[0]?.name ?? '');
  const [artistName, setArtistName] = useState(artists[0]?.name ?? '');
  const [kind, setKind] = useState<DropKind>('photo');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [photo, setPhoto] = useState<File>();
  const [artistPhoto, setArtistPhoto] = useState<File>();
  const [placeKey, setPlaceKey] = useState(`${first.n}|${first.uf}`);
  const [coords, setCoords] = useState({ lat: first.lat, lng: first.lng });
  const [error, setError] = useState<string | null>(null);

  const goTo = (place: { n: string; uf: string; lat: number; lng: number }) => {
    setPlaceKey(`${place.n}|${place.uf}`);
    setCoords({ lat: place.lat, lng: place.lng });
  };

  const pickImage = (input: HTMLInputElement, keep: (file: File | undefined) => void) => {
    const file = input.files?.[0];
    setError(null);
    if (file && !file.type.startsWith('image/')) {
      input.value = '';
      return setError('Escolha uma imagem (JPG, PNG ou WEBP).');
    }
    if (file && file.size > MAX_PHOTO_MB * 1024 * 1024) {
      input.value = '';
      return setError(`A imagem pode ter até ${MAX_PHOTO_MB} MB.`);
    }
    keep(file);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!artistName) return setError('Escolha o artista.');
    if (title.trim().length < 2) return setError('Dê um título.');
    if (kind === 'photo' && !photo) return setError('Escolha a foto.');
    if (kind === 'video' && !webLink(videoUrl)) return setError('Cole o link do vídeo, começando com https://');
    if (kind === 'note' && !text.trim()) return setError('Escreva o recado.');
    if (!isInRegion(coords.lat, coords.lng)) return setError(`O lugar precisa ser no ${REGION_NAME}.`);
    const [city, state] = placeKey.split('|');
    onSave(
      {
        id: `drop-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        artistName,
        kind,
        title: title.trim().slice(0, 120),
        text: text.trim().slice(0, 1000) || undefined,
        videoUrl: kind === 'video' ? videoUrl.trim() : undefined,
        city,
        state,
        coordinates: coords,
        createdAt: Date.now(),
      },
      { photo: kind === 'photo' ? photo : undefined, artistPhoto }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70">
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-drop-title"
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto p-6 bg-panel rounded-t-3xl sm:rounded-3xl space-y-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h2 id="new-drop-title" className="text-xl font-bold text-ink">
              Deixar algo no mapa
            </h2>
            <p className="mt-1 text-[15px] text-muted">Só quem tem um disco do artista vai ver.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="w-11 h-11 -mr-2 -mt-2 flex items-center justify-center text-muted hover:text-ink">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div>
          <label htmlFor="drop-artist" className={labelClass}>Artista</label>
          <select
            id="drop-artist"
            className={inputClass}
            value={artistName}
            onChange={(e) => {
              setArtistName(e.target.value);
              goTo(placeOf(e.target.value));
            }}
          >
            {artists.map((a) => (
              <option key={a.name} value={a.name}>{a.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="drop-face" className={labelClass}>Foto de perfil do artista (opcional)</label>
          <input id="drop-face" type="file" accept="image/*" className={inputClass} onChange={(e) => pickImage(e.target, setArtistPhoto)} />
        </div>

        <div role="radiogroup" aria-label="O que deixar" className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={`min-h-[48px] rounded-2xl border-2 text-ink ${kind === k ? 'border-athos-400 bg-control-hover font-bold' : 'border-transparent bg-control'}`}
            >
              {DROP_LABEL[k]}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="drop-name" className={labelClass}>Título</label>
          <input id="drop-name" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </div>
        {kind === 'photo' && (
          <div>
            <label htmlFor="drop-photo" className={labelClass}>Foto</label>
            <input id="drop-photo" type="file" accept="image/*" className={inputClass} onChange={(e) => pickImage(e.target, setPhoto)} />
          </div>
        )}
        {kind === 'video' && (
          <div>
            <label htmlFor="drop-video" className={labelClass}>Link do vídeo</label>
            <input id="drop-video" type="url" inputMode="url" className={inputClass} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://" />
          </div>
        )}
        <div>
          <label htmlFor="drop-text" className={labelClass}>{kind === 'note' ? 'Recado' : 'Texto (opcional)'}</label>
          <textarea id="drop-text" rows={3} className={`${inputClass} py-3`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
        </div>

        <div className="space-y-3">
          <label htmlFor="drop-place" className={labelClass}>Lugar</label>
          <select
            id="drop-place"
            className={inputClass}
            value={placeKey}
            onChange={(e) => {
              const [n, uf] = e.target.value.split('|');
              const place = findRegionLocation(n, uf);
              if (place) goTo(place);
            }}
          >
            {REGION_LOCATIONS.map((c) => (
              <option key={`${c.n}|${c.uf}`} value={`${c.n}|${c.uf}`}>{c.n}, {c.uf}</option>
            ))}
          </select>
          <PinDropMiniMap
            lat={coords.lat}
            lng={coords.lng}
            focusKey={placeKey}
            onChange={(lat, lng) => setCoords({ lat, lng })}
            hint="Toque no mapa ou arraste até o lugar. Use sempre um lugar público, nunca a casa de alguém."
          />
        </div>

        {error && <p role="alert" className="text-red-400">{error}</p>}
        <button type="submit" className="w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold">
          Deixar no mapa
        </button>
      </form>
    </div>
  );
};
