import React, { useState } from 'react';
import { FieldGroup } from './BoxParts';
import type { CdCopyCode } from '../lib/cdStore';
import { moveCopies } from '../lib/ordersStore';

/** For the team: which copies of a pressing went to the artist. Their codes stay locked until sold in the app, and the number in Estoque follows. */
export const ArtistCopies: React.FC<{ copies: CdCopyCode[]; onChanged: () => Promise<void> }> = ({ copies, onChanged }) => {
  // Starts at the next one after the artist's
  const next = Math.min(copies.length, copies.reduce((last, c) => (c.withArtist ? Math.max(last, c.copy) : last), 0) + 1);
  const [from, setFrom] = useState(String(next));
  const [to, setTo] = useState(String(next));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [a, b] = [Number(from), Number(to)];
  const valid = Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a && b <= copies.length;
  const chosen = copies.filter((c) => c.copy >= a && c.copy <= b);

  const mark = async (withArtist: boolean) => {
    setBusy(true);
    setFailed(false);
    setDone(null);
    try {
      const { moved, direct } = await moveCopies(copies[0].projectId, chosen, withArtist);
      const many = `${moved} ${moved === 1 ? 'cópia' : 'cópias'}`;
      setDone(
        !moved
          ? withArtist
            ? 'Nada mudou: estas já estão com o artista ou já foram vendidas.'
            : 'Nada mudou: nenhuma destas está com o artista.'
          : !withArtist
            ? `Pronto: ${many} de volta com a TN1.`
            : `Pronto: ${many} com o artista.${!direct ? '' : direct === moved ? ' O número da TN1 não mudou, porque ela não tinha CD livre.' : ` Da TN1 saíram ${moved - direct}, que era o que ela tinha livre.`}`
      );
      await onChanged();
    } catch (err) {
      console.error('Falha ao marcar as cópias do artista:', err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <FieldGroup>
        <div role="group" aria-label="Cópias para o artista" className="min-h-[52px] pl-5 pr-3 flex items-center gap-1 text-[15px] text-muted">
          <span className="flex-1">Ao artista, cópias</span>
          <input type="number" min={1} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Da cópia" className="count text-base w-12! px-0! text-center! font-bold tabular-nums" />
          <span>a</span>
          <input type="number" min={1} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Até a cópia" className="count text-base w-12! px-0! text-center! font-bold tabular-nums" />
        </div>
      </FieldGroup>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => mark(true)} disabled={busy || !valid} className="min-h-[48px] px-3 glass-button font-bold text-[15px] text-ink disabled:opacity-40">
          Entreguei
        </button>
        <button onClick={() => mark(false)} disabled={busy || !valid} className="min-h-[48px] px-3 text-[15px] text-muted hover:text-ink disabled:opacity-40">
          Voltaram
        </button>
      </div>
      <p role="status" className="text-[15px] font-bold text-ink empty:hidden">
        {done}
      </p>
      {failed && (
        <p role="alert" className="text-amber-300">
          Não deu para salvar. Tente de novo.
        </p>
      )}
    </div>
  );
};
