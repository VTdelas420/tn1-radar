import React, { useEffect, useState } from 'react';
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
    <section aria-labelledby="sales-sellers">
      <h2 id="sales-sellers" className="text-lg font-bold text-ink">
        Acesso de artista
      </h2>
      <p className="text-sm text-muted">Libere o e-mail do Google do artista. Ele entra no app com esse e-mail e ganha no perfil a Área do artista, com tudo: perfil, recado, música no mapa e venda em mãos.</p>
      <ul className="mt-1">
        {sellers.map((s) => (
          <li key={s.email} className="min-h-[64px] py-2 border-b border-line flex items-center gap-4">
            <span className="flex-1 min-w-0">
              <span className="block font-bold text-ink truncate">{s.artistName}</span>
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
      </ul>
      <form onSubmit={add} noValidate className="mt-4 flex flex-wrap gap-2">
        <select
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          aria-label="Artista"
          className="min-h-[48px] px-4 rounded-2xl bg-control text-ink"
        >
          {artists.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="E-mail do Google"
          aria-label="E-mail do Google do artista"
          className="flex-1 min-w-[12rem] min-h-[48px] px-4 rounded-2xl bg-control text-ink placeholder-muted"
        />
        <button
          type="submit"
          disabled={busy}
          className="min-h-[48px] px-5 rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
        >
          Liberar
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-amber-300">
          {error}
        </p>
      )}
    </section>
  );
};
