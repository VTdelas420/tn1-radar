import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { cancelOrder, createHandSale, handOver, listHandSales, pretendPixArrived, watchOrder } from '../lib/ordersStore';
import { autoPix, salesReady } from '../lib/sales';
import type { MusicProject } from '../types/music';
import { formatBrl } from '../utils/monetization';
import { appExtras } from '../utils/appExtras';
import { artistPayouts, NOT_FOR_SALE, statusText, type Order } from '../utils/orders';
import { GlassGroup } from './GlassGroup';
import { PixToPay } from './PixToPay';

const main = 'w-full min-h-[56px] glass-action font-bold disabled:opacity-40';
const note = 'p-5 glass-panel text-ink';

/** One sale face to face: the buyer pays the Pix from this screen, and the CD changes hands. */
const Sale: React.FC<{ id: string; discs: MusicProject[]; onSold?: () => void; onDone: () => void }> = ({ id, discs, onSold, onDone }) => {
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => watchOrder(id, setOrder), [id]);

  const act = async (step: (o: Order) => Promise<void>, fields: Partial<Order>) => {
    setBusy(true);
    setFailed(false);
    try {
      await step(order!);
      setOrder((o) => o && { ...o, ...fields });
      onSold?.();
    } catch (err) {
      console.error('Falha ao mudar a venda:', err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (order === undefined) return <p className="py-20 text-center text-muted">Abrindo a venda…</p>;
  if (order === null) return <p className="py-20 text-center text-muted">Não achamos esta venda.</p>;
  const disc = discs.find((d) => d.id === order.projectId);
  const paying = order.status === 'waiting' && !order.informedAt;

  return (
    <>
      <h3 className="text-2xl font-bold text-ink" aria-live="polite">
        {paying ? formatBrl(order.priceBrl) : statusText(order)}
      </h3>
      <p className="mt-1 text-muted">
        {order.projectTitle} · cópia {order.copy} · venda {order.number}
      </p>
      <div className="mt-6 space-y-4">
        {paying ? (
          <>
            {disc && (
              <div className={note}>
                <p className="font-bold">Comprando pelo app, este CD abre:</p>
                <ul className="mt-1 list-disc pl-5">
                  {appExtras(disc, order.copy).map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
            <PixToPay order={order} />
            <p className={note}>
              {autoPix
                ? 'Quando o Pix cair, esta tela avisa. Só depois entregue o CD.'
                : 'Peça para ver o comprovante e confira o valor e o nome de quem recebe. Só depois toque no botão e entregue o CD.'}
            </p>
            <button
              onClick={() => (autoPix ? act(pretendPixArrived, { status: 'delivered', informedAt: Date.now() }) : act(handOver, { informedAt: Date.now() }))}
              disabled={busy}
              className={main}
            >
              {autoPix ? 'Teste: simular o Pix' : 'Vi o comprovante e entreguei'}
            </button>
            <button
              onClick={() => confirm('Cancelar esta venda?') && act(cancelOrder, { status: 'cancelled' })}
              disabled={busy}
              className="w-full min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4"
            >
              Cancelar a venda
            </button>
          </>
        ) : (
          <>
            {autoPix && order.status === 'delivered' && <p className={note}>O Pix caiu. Pode entregar: o código deste CD já funciona.</p>}
            {order.status === 'waiting' && (
              <p className={note}>
                O código deste CD já funciona: a pessoa usa o código na conta dela e o disco abre na hora. A equipe ainda confere se o
                Pix caiu.
              </p>
            )}
            <button onClick={onDone} className={main}>
              Voltar às vendas
            </button>
          </>
        )}
        {failed && (
          <p role="alert" className="text-amber-300">
            Não deu para salvar. Veja a internet e tente de novo.
          </p>
        )}
      </div>
    </>
  );
};

interface HandSaleViewProps {
  /** The discs this person may sell */
  discs: MusicProject[];
  /** The team sells the copies TN1 holds too */
  fromShop?: boolean;
  /** Something was sold: the stock changed */
  onSold?: () => void;
  /** A code that came from outside this screen, to sell right away */
  initialCode?: string;
  onInitialCodeUsed: () => void;
}

/**
 * "Vender em mãos": only for artists with a disc out (and the team). Each sale is of one copy, by the
 * code typed here, which only opens the disc after it: a CD sold outside the app is just a CD.
 */
export const HandSaleView: React.FC<HandSaleViewProps> = ({ discs, fromShop, onSold, initialCode, onInitialCodeUsed }) => {
  const [open, setOpen] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [sales, setSales] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tried = useRef(false);
  const discsRef = useRef(discs);
  discsRef.current = discs;

  useEffect(() => {
    if (open) return;
    listHandSales()
      .then(setSales)
      .catch((err) => {
        console.error('Falha ao ler as vendas:', err);
        setError('Não deu para ler as suas vendas.');
      });
  }, [open]);

  const sell = useCallback(async (code: string) => {
    setBusy(true);
    setError(null);
    try {
      const sale = await createHandSale(
        code,
        discsRef.current.map((d) => d.id),
        fromShop
      );
      if (typeof sale === 'string') setError(NOT_FOR_SALE[sale]);
      else {
        setOpen(sale.id);
        setTyped('');
      }
    } catch (err) {
      console.error('Falha ao abrir a venda:', err);
      setError('Não deu para abrir a venda. Veja a internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  }, [fromShop]);

  useEffect(() => {
    if (!initialCode || tried.current || !salesReady) return;
    tried.current = true;
    onInitialCodeUsed();
    void sell(initialCode);
  }, [initialCode, onInitialCodeUsed, sell]);

  const sold = sales.filter((o) => o.informedAt && (o.status === 'waiting' || o.status === 'delivered'));
  const due = artistPayouts(sales).reduce((sum, p) => sum + p.totalBrl, 0);

  return (
    <div>
      {open && (
        <button onClick={() => setOpen(null)} className="mb-2 min-h-[44px] flex items-center gap-2 text-muted hover:text-ink">
          <ArrowLeft className="w-5 h-5" aria-hidden="true" /> Voltar
        </button>
      )}
      {open ? (
        <Sale id={open} discs={discs} onSold={onSold} onDone={() => setOpen(null)} />
      ) : (
        <>
          <div className="space-y-3">
            {!salesReady && (
              <p role="status" className={note}>
                As vendas ainda não abriram.
              </p>
            )}
            {error && (
              <p role="alert" className="p-4 rounded-2xl bg-amber-950 text-amber-300">
                {error}
              </p>
            )}
            {salesReady && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sell(typed);
                }}
                className="space-y-3"
              >
                <label htmlFor="hand-code" className="block text-[15px] text-muted">
                  Digite o código do CD. Depois mostre o Pix a quem compra.
                </label>
                <input
                  id="hand-code"
                  value={typed}
                  onChange={(e) => {
                    setError(null);
                    // Typed or pasted, it is written as on the CD: ABCD-EFGH-JKMN
                    setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'));
                  }}
                  placeholder="ABCD-EFGH-JKMN"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[60px] px-4 rounded-2xl bg-control text-ink placeholder-muted text-center font-mono text-lg tracking-widest uppercase"
                />
                <button type="submit" disabled={busy || typed.length < 14} className={main}>
                  {busy ? 'Abrindo a venda…' : 'Vender este CD'}
                </button>
              </form>
            )}
          </div>
          {sales.length > 0 && (
            <section aria-labelledby="hand-sales" className="mt-8">
              <h2 id="hand-sales" className="text-lg font-bold text-ink">
                Suas vendas
              </h2>
              <p className="text-muted">
                {sold.length} {sold.length === 1 ? 'CD vendido' : 'CDs vendidos'}
                {due > 0 && ` · ${formatBrl(due)} da parte do artista para a TN1 repassar`}
              </p>
              <GlassGroup className="mt-3"><ul>
                {sales.map((o) => (
                  <li key={o.id}>
                    <button data-glass onClick={() => setOpen(o.id)} className="w-full min-h-[64px] px-4 flex items-center gap-4 text-left">
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold text-ink truncate">
                          {o.projectTitle} · cópia {o.copy}
                        </span>
                        <span className="block text-sm text-muted">
                          {new Date(o.createdAt).toLocaleDateString('pt-BR')} · {statusText(o)}
                        </span>
                      </span>
                      <ChevronRight className="w-5 h-5 text-muted shrink-0" />
                    </button>
                  </li>
                ))}
              </ul></GlassGroup>
            </section>
          )}
        </>
      )}
    </div>
  );
};
