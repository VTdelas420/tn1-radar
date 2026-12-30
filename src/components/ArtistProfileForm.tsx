import React, { useState } from 'react';
import { artistInfo, shownName } from '../data/artists';
import { saveArtistProfile } from '../lib/artistProfiles';
import { MAX_PROFILE_LINKS, profileLinks } from '../utils/profileLinks';
import type { PhotoCrop } from '../utils/photoCrop';
import { shrinkPhoto } from '../utils/shrinkPhoto';
import { PhotoFrame } from './PhotoFrame';

const PHOTO_SIDE = 480;
const field = 'mt-2 w-full min-h-[52px] px-4 rounded-2xl bg-control text-ink placeholder-muted font-normal';
const label = 'block font-bold text-ink';

/** The photo goes inside the profile itself, as text */
const asText = (photo: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(photo);
  });

/** The artist's page, filled in by the artist: photo, name, where they are from, bio and links. Goes out at once. */
export const ArtistProfileForm: React.FC<{ artistName: string; onSaved: () => void }> = ({ artistName, onSaved }) => {
  const info = artistInfo(artistName);
  const [photo, setPhoto] = useState(info?.photo);
  /** The picture as it was chosen, and how it was framed: adjusting it again starts from there */
  const [original, setOriginal] = useState<{ file: Blob; crop?: PhotoCrop }>();
  const [framing, setFraming] = useState<{ file: Blob; crop?: PhotoCrop }>();
  const [name, setName] = useState(shownName(artistName));
  const [from, setFrom] = useState(info?.from ?? '');
  const [bio, setBio] = useState(info?.bio ?? '');
  const [links, setLinks] = useState([...(info?.links ?? []), ''].slice(0, MAX_PROFILE_LINKS));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photoFailed = () => {
    setFraming(undefined);
    setError('Não deu para abrir a foto. Tente uma imagem em JPG ou PNG.');
  };
  const frame = (next: { file: Blob; crop?: PhotoCrop }) => {
    setError(null);
    setFraming(next);
  };
  const usePhoto = async (file: Blob, crop: PhotoCrop) => {
    try {
      setPhoto(await asText(await shrinkPhoto(file, PHOTO_SIDE, crop)));
      setOriginal({ file, crop });
      setFraming(undefined);
    } catch {
      photoFailed();
    }
  };
  // There is always an empty line for the next link
  const writeLink = (at: number, text: string) => {
    setError(null);
    setLinks((all) => {
      const next = all.map((l, i) => (i === at ? text : l));
      return next.at(-1) && next.length < MAX_PROFILE_LINKS ? [...next, ''] : next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Escreva o seu nome de artista.');
    const { links: good, wrong } = profileLinks(links);
    if (wrong.length > 0) return setError(`Confira este link: ${wrong[0]}`);
    setError(null);
    setBusy(true);
    try {
      await saveArtistProfile({
        artistName,
        shownName: name.trim(),
        photo,
        from: from.trim() || undefined,
        bio: bio.trim() || undefined,
        links: good.length > 0 ? good : undefined,
        updatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Falha ao salvar o perfil:', err);
      setBusy(false);
      return setError('Não deu para salvar. Veja a internet e tente de novo.');
    }
    onSaved();
  };

  return (
    <>
    <form onSubmit={submit} noValidate className="mt-8 space-y-6">
      <div className="flex items-center gap-5">
        {photo ? (
          <img src={photo} alt="Sua foto" className="w-24 h-24 shrink-0 rounded-full object-cover bg-control" />
        ) : (
          <span aria-hidden="true" className="w-24 h-24 shrink-0 rounded-full bg-control text-ink text-3xl font-bold flex items-center justify-center">
            {name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <label className="relative min-h-[48px] px-5 rounded-2xl bg-control hover:bg-control-hover text-ink font-bold inline-flex items-center cursor-pointer focus-within:ring-2 ring-athos-400">
            {photo ? 'Trocar foto' : 'Escolher foto'}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) frame({ file });
                e.target.value = '';
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
          {photo && (
            <div className="flex">
              <button
                type="button"
                // A photo saved before is all there is of it: the original never leaves the artist's phone
                onClick={async () => frame(original ?? { file: await (await fetch(photo)).blob() })}
                className="min-h-[44px] pl-5 pr-3 text-muted hover:text-ink"
              >
                Ajustar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhoto(undefined);
                  setOriginal(undefined);
                }}
                className="min-h-[44px] px-3 text-muted hover:text-ink"
              >
                Tirar
              </button>
            </div>
          )}
        </div>
      </div>
      <label className={label}>
        Nome
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={field} />
        <span className="block mt-1 text-sm text-muted font-normal">Muda em todo o app. Os pedidos e os códigos continuam com o nome do disco.</span>
      </label>
      <label className={label}>
        De onde você é
        <input value={from} onChange={(e) => setFrom(e.target.value)} maxLength={80} placeholder="Cidade, estado" className={field} />
      </label>
      <label className={label}>
        Bio
        <textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} className={`${field} py-3`} />
      </label>
      <fieldset>
        <legend className={label}>Links</legend>
        {links.map((link, i) => (
          <input
            key={i}
            value={link}
            onChange={(e) => writeLink(i, e.target.value)}
            aria-label={`Link ${i + 1}`}
            placeholder={i === 0 ? '@seuinstagram ou um endereço' : 'Mais um link'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={field}
          />
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-amber-300">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
      >
        {busy ? 'Salvando…' : 'Salvar perfil'}
      </button>
    </form>
      {framing && (
        <PhotoFrame
          file={framing.file}
          start={framing.crop}
          onUse={(crop) => void usePhoto(framing.file, crop)}
          onCancel={() => setFraming(undefined)}
          onFail={photoFailed}
        />
      )}
    </>
  );
};
