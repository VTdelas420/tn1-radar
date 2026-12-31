import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { FieldGroup, FieldRow } from './BoxParts';
import { GlassGroup } from './GlassGroup';
import { db } from '../lib/firebase';
import { cleanEmail, cloudAddSeller, cloudListSellers, cloudRemoveSeller, type SellerLink } from '../lib/sellersCloud';

/** For the team: which Google account is each artist's. It opens their whole area (ForFansView.tsx): profile, notes, music on the map and the sale in person. Only artists with a disc in the app are offered. */
export const SellersSection: React.FC<{ artists: string[] }> = ({ artists }) => {
  const [sellers, setSellers] = useState<SellerLink[]>([]);
  const [artist, setArtist] = useState(artists[0] ?? '');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const act = async (step: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await step();
      setSellers(await cloudListSellers(db!));
    } catch (err) {
      console.error('Falha no acesso dos artistas:', err);
      setError('Não deu para salvar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    void act(async () => {});
  }, []);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cleanEmail(email);
    if (!clean) return setError('Confira o e-mail.');
    void act(async () => {
      await cloudAddSeller(db!, clean, artist);
      setEmail('');
    });
  };

  return (
    <section aria-label="Acesso de artista">
      <form onSubmit={add} noValidate className="space-y-4">
        <FieldGroup>
          <FieldRow name="Artista">
            <select value={artist} onChange={(e) => setArtist(e.target.value)}>
              {artists.map((name) => (
                <option key={name} value={name}>
                  {shownName(name)}
                </option>
              ))}
            </select>
          </FieldRow>
          <FieldRow name="E-mail">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="o do Google" />
          </FieldRow>
        </FieldGroup>
        <button type="submit" disabled={busy} className="w-full min-h-[52px] glass-action font-bold disabled:opacity-40">
          Liberar acesso
        </button>
      </form>
      <p className="mt-3 text-[15px] text-muted">Com esse e-mail, o artista cuida do próprio perfil.</p>
      {error && (
        <p role="alert" className="mt-3 text-amber-300">
          {error}
        </p>
      )}
      {sellers.length > 0 && <GlassGroup className="mt-6"><ul>
        {sellers.map((s) => (
          <li key={s.email} data-glass className="min-h-[64px] py-2 pl-4 pr-2 flex items-center gap-4">
            <span className="flex-1 min-w-0">
              <span className="block font-bold text-ink truncate">{shownName(s.artistName)}</span>
              <span className="block text-sm text-muted truncate">{s.email}</span>
            </span>
            <button
              disabled={busy}
              onClick={() => confirm(`Tirar o acesso de artista de ${s.email}?`) && act(() => cloudRemoveSeller(db!, s.email))}
              className="min-h-[48px] px-3 text-muted hover:text-ink disabled:opacity-40"
            >
              Tirar
            </button>
          </li>
        ))}
      </ul></GlassGroup>}
    </section>
  );
};
