import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cancelOrder, createHandSale, handOver, listHandSales, watchOrder } from '../lib/ordersStore';
import { salesReady } from '../lib/sales';
import type { MusicProject } from '../types/music';
import { formatBrl } from '../utils/monetization';
import { appExtras } from '../utils/appExtras';
import { artistPayouts, NOT_FOR_SALE, statusText, type Order } from '../utils/orders';
import { CdScanner } from './CdScanner';
import { PageBar } from './PageBar';
import { PixToPay } from './PixToPay';

const main = 'w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40';
const note = 'p-4 rounded-2xl bg-panel text-ink';

/** One sale face to face: the buyer pays the Pix from this screen, and the CD changes hands. */
const Sale: React.FC<{ id: string; discs: MusicProject[]; onDone: () => void }> = ({ id, discs, onDone }) => {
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
      <h1 className="text-3xl font-bold text-ink" aria-live="polite">
        {paying ? formatBrl(order.priceBrl) : statusText(order)}
      </h1>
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
              Peça para ver o comprovante e confira o valor e o nome de quem recebe. Só depois toque no botão e entregue o CD.
            </p>
            <button onClick={() => act(handOver, { informedAt: Date.now() })} disabled={busy} className={main}>
              Vi o comprovante e entreguei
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
            {order.status === 'waiting' && (
              <p className={note}>
                O código deste CD já funciona: a pessoa escaneia com o celular dela e o disco abre na hora. A equipe ainda confere se o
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
  /** A copy scanned outside this screen, to sell right away */
  initialCode?: string;
  onInitialCodeUsed: () => void;
  onBack: () => void;
}

/**
 * "Vender em mãos": only for artists with a disc out (and the team). Each sale is of one copy, by its
 * QR code, which only opens the disc after it: a CD sold outside the app is just a CD.
 */
export const HandSaleView: React.FC<HandSaleViewProps> = ({ discs, initialCode, onInitialCodeUsed, onBack }) => {
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<'list' | 'scan' | 'type'>('list');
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

  // Stable, so the camera does not start again at each render
  const sell = useCallback(async (scanned: string) => {
    setMode('list');
    setBusy(true);
    setError(null);
    try {
      const sale = await createHandSale(
        scanned,
        discsRef.current.map((d) => d.id)
      );
      if (typeof sale === 'string') setError(NOT_FOR_SALE[sale]);
      else setOpen(sale.id);
    } catch (err) {
      console.error('Falha ao abrir a venda:', err);
      setError('Não deu para abrir a venda. Veja a internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode || tried.current || !salesReady) return;
    tried.current = true;
    onInitialCodeUsed();
    void sell(initialCode);
  }, [initialCode, onInitialCodeUsed, sell]);

  const goBack = () => {
    if (open) setOpen(null);
    else if (mode !== 'list') setMode('list');
    else onBack();
  };
  const sold = sales.filter((o) => o.informedAt && (o.status === 'waiting' || o.status === 'delivered'));
  const due = artistPayouts(sales).reduce((sum, p) => sum + p.totalBrl, 0);

  return (
    <div className="max-w-lg mx-auto">
      <PageBar onBack={goBack} />
      {open ? (
        <Sale id={open} discs={discs} onDone={() => setOpen(null)} />
      ) : (
        <>
          <h1 className="text-3xl font-bold text-ink">Vender em mãos</h1>
          <p className="mt-1 text-muted">Escaneie o CD que vai vender e mostre o Pix. O código só abre os extras depois da venda.</p>
          <div className="mt-6 space-y-3">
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
            {salesReady && mode === 'list' && (
              <button
                onClick={() => {
                  setError(null);
                  setMode('scan');
                }}
                disabled={busy}
                className={main}
              >
                {busy ? 'Abrindo a venda…' : 'Escanear o CD'}
              </button>
            )}
            {mode === 'scan' && (
              <>
                <CdScanner onResult={sell} />
                <button onClick={() => setMode('type')} className="w-full min-h-[48px] text-muted hover:text-ink">
                  Digitar o código
                </button>
              </>
            )}
            {mode === 'type' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sell(typed);
                  setTyped('');
                }}
                className="space-y-3"
              >
                <input
                  aria-label="Código do CD"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="ABCD-EFGH-JKMN"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[60px] px-4 rounded-2xl bg-control text-ink placeholder-muted text-center font-mono text-lg tracking-widest uppercase"
                />
                <button type="submit" disabled={!typed.trim()} className={main}>
                  Vender este CD
                </button>
              </form>
            )}
          </div>
          {mode === 'list' && sales.length > 0 && (
            <section aria-labelledby="hand-sales" className="mt-10">
              <h2 id="hand-sales" className="text-lg font-bold text-ink">
                Suas vendas
              </h2>
              <p className="text-muted">
                {sold.length} {sold.length === 1 ? 'CD vendido' : 'CDs vendidos'}
                {due > 0 && ` · ${formatBrl(due)} da parte do artista para a TN1 repassar`}
              </p>
              <ul className="mt-1">
                {sales.map((o) => (
                  <li key={o.id} className="border-b border-line">
                    <button onClick={() => setOpen(o.id)} className="w-full min-h-[64px] flex items-center gap-4 text-left">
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
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
};
