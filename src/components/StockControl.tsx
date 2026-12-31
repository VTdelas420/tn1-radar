import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { listWithArtists, type CdCopyCode } from '../lib/cdStore';
import { listAllOrders, saveStock } from '../lib/ordersStore';
import { autoPix } from '../lib/sales';
import type { MusicProject } from '../types/music';
import { splitSale } from '../utils/monetization';
import { discCount, type Order, type Stock } from '../utils/orders';
import { GlassGroup } from './GlassGroup';
import { WhereCds } from './WhereCds';

const step = 'w-11 h-11 shrink-0 flex items-center justify-center text-athos-300 disabled:opacity-30';
const MOST = 5000;
const sum = (list: number[]) => list.reduce((total, n) => total + n, 0);

interface StockControlProps {
  projects: MusicProject[];
  /** A new list each time an order or the stock changes: everything here is counted again */
  stock: Stock[];
  /** Goes up when copies go to an artist or come back */
  round: number;
  onSaved: () => Promise<void>;
}

/** "Vendas", Estoque: where the CDs of each disc are (with TN1, with the artist), how many were ordered and how many are still to be made. The team counts the ones in its hands. */
export const StockControl: React.FC<StockControlProps> = ({ projects, stock, round, onSaved }) => {
  const [seen, setSeen] = useState<{ orders: Order[]; copies: CdCopyCode[] } | null>(null);
  /** What was typed and not saved yet */
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'saving' | 'failed' | 'unread'>('idle');

  useEffect(() => {
    let isCurrent = true;
    Promise.all([listAllOrders(), listWithArtists()])
      .then(([all, copies]) => {
        if (!isCurrent) return;
        // When the Pix confirms itself, an order only counts once it is paid, as in Pedidos
        const orders = all.filter((o) => !autoPix || o.paidAt);
        setSeen({ orders, copies });
        setState((now) => (now === 'unread' ? 'idle' : now));
      })
      .catch((err) => {
        console.error('Falha ao contar os discos:', err);
        if (isCurrent) setState('unread');
      });
    return () => {
      isCurrent = false;
    };
  }, [stock, round]);

  if (!seen) return <p className={state === 'unread' ? 'text-amber-300' : 'text-muted'}>{state === 'unread' ? 'Não deu para contar os discos.' : 'Contando…'}</p>;

  const lines = projects.map((project) => {
    const saved = stock.find((s) => s.projectId === project.id);
    const count = discCount(project.id, saved, seen.orders, seen.copies);
    /** When the team checks each Pix, the paid ones always have their CD */
    const least = autoPix ? 0 : count.paid;
    const text = typed[project.id] ?? String(count.here);
    const here = Number(text);
    return {
      project,
      saved,
      count,
      least,
      text,
      here,
      valid: text.trim() !== '' && Number.isInteger(here) && here >= least && here <= MOST,
      changed: !saved || here !== count.here || saved.priceBrl !== project.priceBrl,
    };
  });
  const changed = lines.filter((l) => l.changed);
  const set = (id: string, text: string) => setTyped((all) => ({ ...all, [id]: text }));
  const save = async () => {
    setState('saving');
    try {
      // Someone else may have confirmed a Pix since the page was read
      const orders = await listAllOrders();
      for (const { project, here } of changed)
        await saveStock({
          projectId: project.id,
          projectTitle: project.title,
          artistName: project.artistName,
          priceBrl: project.priceBrl,
          ...splitSale(project.priceBrl),
          available: Math.max(autoPix ? -MOST : 0, here - discCount(project.id, undefined, orders, []).paid),
          updatedAt: Date.now(),
        });
      await onSaved();
      setTyped({});
      setState('idle');
    } catch (err) {
      console.error('Falha ao salvar o estoque:', err);
      setState('failed');
    }
  };

  return (
    <>
      <div className="mb-4">
        <WhereCds many here={sum(lines.map((l) => l.count.here))} withArtist={sum(lines.map((l) => l.count.withArtist))} />
      </div>
      <GlassGroup><ul>
        {lines.map(({ project, count, least, text, here, valid }) => (
          <li key={project.id} data-glass className="py-2.5 pl-4 pr-2 sm:pl-3 flex items-center gap-3">
            <img src={project.coverArt} alt="" className="hidden sm:block w-14 h-14 rounded-2xl object-cover bg-control shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="pr-2 flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-bold text-ink truncate">{project.title}</span>
                <span className="shrink-0 text-sm text-muted">
                  {count.toMake > 0 ? <span className="font-bold text-amber-300">{count.toMake} a fabricar</span> : `${count.ordered} ${count.ordered === 1 ? 'pedido' : 'pedidos'}`}
                </span>
              </p>
              <div className="flex items-center justify-between text-sm text-muted">
                <div className="flex items-center">
                  TN1
                  <button onClick={() => set(project.id, String(here - 1))} disabled={!valid || here <= least} aria-label={`Um CD a menos de ${project.title}`} className={step}>
                    <Minus className="w-5 h-5" />
                  </button>
                  <input
                    type="number"
                    min={least}
                    max={MOST}
                    value={text}
                    onChange={(e) => set(project.id, e.target.value)}
                    aria-label={`CDs de ${project.title} com a TN1`}
                    className="count w-9 h-11 text-center text-lg font-bold tabular-nums text-ink"
                  />
                  <button onClick={() => set(project.id, String(here + 1))} disabled={!valid || here >= MOST} aria-label={`Mais um CD de ${project.title}`} className={step}>
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                <p className="pr-2 flex items-center gap-2">
                  Artista <b className="text-lg tabular-nums text-ink">{count.withArtist}</b>
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul></GlassGroup>
      {changed.length > 0 && (
        <button onClick={save} disabled={state === 'saving' || changed.some((l) => !l.valid)} className="mt-3 w-full min-h-[52px] glass-action font-bold disabled:opacity-40">
          {state === 'saving' ? 'Salvando…' : 'Salvar estoque'}
        </button>
      )}
      {(state === 'failed' || state === 'unread') && (
        <p role="alert" className="mt-3 text-amber-300">
          {state === 'failed' ? 'Não deu para salvar. Tente de novo.' : 'Não deu para contar de novo. Os números podem estar velhos.'}
        </p>
      )}
      {/* The price the artist charges in person comes from here too */}
      <p className="mt-3 text-[15px] text-muted">
        {lines.some((l) => !l.saved) ? 'Salve mesmo com 0: isso libera a venda em mãos do artista.' : 'Com a TN1 são os CDs prontos. Os do artista mudam em Códigos, e o número daqui acompanha.'}
      </p>
    </>
  );
};
