import React, { useState } from 'react';
import { handToArtist, type CdCopyCode } from '../lib/cdStore';

const field = 'w-20 min-h-[44px] px-3 bg-panel border border-line rounded-2xl text-ink text-base text-center';

/** For the team: which copies of a pressing went to the artist. Their codes stay locked until sold in the app. */
export const ArtistCopies: React.FC<{ copies: CdCopyCode[]; onChanged: () => Promise<void> }> = ({ copies, onChanged }) => {
  const [from, setFrom] = useState('1');
  const [to, setTo] = useState(String(copies.length));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [a, b] = [Number(from), Number(to)];
  const valid = Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= copies.length;
  const chosen = copies.filter((c) => c.copy >= a && c.copy <= b);

  const mark = async (withArtist: boolean) => {
    setBusy(true);
    setFailed(false);
    try {
      await handToArtist(chosen, withArtist);
      await onChanged();
    } catch (err) {
      console.error('Falha ao marcar as cópias do artista:', err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 bg-control border border-line rounded-2xl space-y-3">
      <p className="text-sm text-ink">
        <span className="font-bold">Cópias com o artista.</span> O código delas só abre o disco depois da venda no app.
      </p>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        Da cópia
        <input type="number" min={1} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Da cópia" className={field} />
        até
        <input type="number" min={1} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Até a cópia" className={field} />
        <button
          onClick={() => mark(true)}
          disabled={busy || !valid}
          className="min-h-[44px] px-5 rounded-2xl bg-action hover:bg-action-hover disabled:opacity-50 text-white font-bold"
        >
          Entreguei ao artista
        </button>
        <button onClick={() => mark(false)} disabled={busy || !valid} className="min-h-[44px] px-3 hover:text-ink disabled:opacity-50">
          Voltaram para a TN1
        </button>
      </div>
      {failed && (
        <p role="alert" className="text-sm text-red-400">
          Não deu para salvar. Tente de novo.
        </p>
      )}
    </div>
  );
};
