import React, { useEffect, useState } from 'react';
import { OPEN_TEST } from '../config/phase';
import { isFirebaseEnabled } from '../lib/firebase';
import { cancelOrder, confirmPaid, listAllOrders, markArtistPaid, markDelivered, refund, saveStock } from '../lib/ordersStore';
import { salesReady } from '../lib/sales';
import type { MusicProject } from '../types/music';
import { formatBrl, splitSale } from '../utils/monetization';
import { artistPayouts, deliveryLabel, formatPhone, isClosed, isHandSale, statusText, type Order, type Stock } from '../utils/orders';
import { PageBar } from './PageBar';
import { SellersSection } from './SellersSection';
import { SentByArtists } from './SentByArtists';

interface SalesViewProps {
  projects: MusicProject[];
  stock: Stock[];
  onStockChanged: () => Promise<void>;
  /** The team published or hid something from an artist */
  onDropsChanged: () => void;
  onBack: () => void;
}

const main = 'min-h-[48px] px-5 rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40';
const quiet = 'min-h-[48px] px-3 text-muted hover:text-ink disabled:opacity-40';

/** How many CDs of a disc can be sold. Saving also fixes the price and its division for the next orders. */
const StockLine: React.FC<{ project: MusicProject; stock?: Stock; onSaved: () => Promise<void> }> = ({ project, stock, onSaved }) => {
  const [count, setCount] = useState(String(stock?.available ?? 0));
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  useEffect(() => setCount(String(stock?.available ?? 0)), [stock?.available]);
  const available = Number(count);
  const valid = count.trim() !== '' && Number.isInteger(available) && available >= 0 && available <= 5000;
  const priceChanged = stock !== undefined && stock.priceBrl !== project.priceBrl;

  const save = async () => {
    setState('saving');
    try {
      await saveStock({
        projectId: project.id,
        projectTitle: project.title,
        artistName: project.artistName,
        priceBrl: project.priceBrl,
        ...splitSale(project.priceBrl),
        available,
        updatedAt: Date.now(),
      });
      await onSaved();
      setState('idle');
    } catch (err) {
      console.error('Falha ao salvar o estoque:', err);
      setState('failed');
    }
  };

  return (
    <li className="py-3 border-b border-line">
      <div className="flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-ink truncate">{project.title}</p>
          <p className="text-sm text-muted">{formatBrl(project.priceBrl)}</p>
        </div>
        <input
          type="number"
          min={0}
          max={5000}
          value={count}
          onChange={(e) => setCount(e.target.value)}
          aria-label={`CDs de ${project.title} em estoque`}
          className="w-24 min-h-[48px] px-3 rounded-2xl bg-control text-ink text-center"
        />
        <button
          onClick={save}
          disabled={!valid || state === 'saving' || (stock?.available === available && !priceChanged)}
          className={main}
        >
          Salvar
        </button>
      </div>
      {state === 'failed' && (
        <p role="alert" className="mt-2 text-amber-300">
          Não deu para salvar. Tente de novo.
        </p>
      )}
    </li>
  );
};

/** "Vendas", only for the team: check the Pix, hand over the CD and pass the artist's part on. */
export const SalesView: React.FC<SalesViewProps> = ({ projects, stock, onStockChanged, onDropsChanged, onBack }) => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    listAllOrders()
      .then(setOrders)
      .catch((err) => {
        console.error('Falha ao ler os pedidos:', err);
        setError('Não deu para ler os pedidos.');
      });
  useEffect(() => {
    void load();
  }, []);

  const act = async (step: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await step();
    } catch (err) {
      console.error('Falha ao mudar o pedido:', err);
      setError(
        err instanceof Error && err.message === 'sold-out'
          ? 'O estoque deste disco está em zero. Se houver CD, aumente o estoque; se não houver, devolva o Pix e cancele o pedido.'
          : 'Não deu para salvar. Tente de novo.'
      );
    } finally {
      await Promise.all([load(), onStockChanged()]).catch(() => {});
      setBusy(false);
    }
  };

  const open = (orders ?? []).filter((o) => !isClosed(o.status));
  const closed = (orders ?? []).filter((o) => isClosed(o.status));
  const payouts = artistPayouts(orders ?? []);

  const line = (o: Order) => (
    <li key={o.id} className="p-4 rounded-2xl bg-panel">
      <p className="font-bold text-ink">
        {statusText(o)} · {formatBrl(o.priceBrl)}
      </p>
      <p className="mt-1 text-ink">
        {o.projectTitle} · pedido {o.number}
      </p>
      <p className="text-sm text-muted">
        {new Date(o.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · artista{' '}
        {formatBrl(o.artistBrl)}, TN1 {formatBrl(o.tn1Brl)}
      </p>
      {isHandSale(o) && <p className="mt-2 text-ink">Venda em mãos · cópia {o.copy}</p>}
      {o.phone && (
        <p className="mt-2 text-ink">
          {o.buyerName} · {deliveryLabel(o.delivery)}, {[o.place, o.region].filter(Boolean).join(', ')}
          <br />
          <a
            href={`https://wa.me/55${o.phone}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-[44px] inline-flex items-center underline underline-offset-4"
          >
            {formatPhone(o.phone)}
          </a>
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {o.status === 'waiting' && (
          <>
            <button
              disabled={busy}
              onClick={() => confirm(`O Pix de ${formatBrl(o.priceBrl)} do pedido ${o.number} está na conta?`) && act(() => confirmPaid(o))}
              className={main}
            >
              O Pix caiu
            </button>
            <button disabled={busy} onClick={() => confirm(`Cancelar o pedido ${o.number}?`) && act(() => cancelOrder(o))} className={quiet}>
              Cancelar
            </button>
          </>
        )}
        {o.status === 'paid' && (
          <button disabled={busy} onClick={() => act(() => markDelivered(o))} className={main}>
            Entreguei
          </button>
        )}
        {(o.status === 'paid' || o.status === 'delivered') && (
          <button
            disabled={busy}
            onClick={() => confirm(`Você já devolveu o Pix do pedido ${o.number}? Isto só marca a devolução.`) && act(() => refund(o))}
            className={quiet}
          >
            Dinheiro devolvido
          </button>
        )}
      </div>
    </li>
  );

  const unsaved = projects.filter((p) => p.cd && !stock.some((s) => s.projectId === p.id));

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      <div>
        <PageBar onBack={onBack} />
        <h1 className="text-3xl font-bold text-ink">Vendas</h1>
        <p className="mt-1 text-muted">Só a equipe vê esta tela.</p>
        {!salesReady && (
          <p role="status" className="mt-4 p-4 rounded-2xl bg-amber-950 text-amber-300">
            As vendas estão fechadas: {OPEN_TEST ? 'o app ainda está na fase de teste' : 'faltam os dados de quem vende'}.
          </p>
        )}
        {!isFirebaseEnabled && <p className="mt-4 text-sm text-muted">Demonstração: os pedidos ficam só neste navegador.</p>}
        {error && (
          <p role="alert" className="mt-4 text-amber-300">
            {error}
          </p>
        )}
      </div>

      <section aria-labelledby="sales-open">
        <h2 id="sales-open" className="text-lg font-bold text-ink">
          Para resolver
        </h2>
        {orders === null && !error && <p className="mt-3 text-muted">Carregando…</p>}
        {orders !== null && open.length === 0 && <p className="mt-3 text-muted">Nenhum pedido aberto.</p>}
        <ul className="mt-3 space-y-3">{open.map(line)}</ul>
      </section>

      <SentByArtists projects={projects} onChanged={onDropsChanged} />

      {payouts.length > 0 && (
        <section aria-labelledby="sales-artists">
          <h2 id="sales-artists" className="text-lg font-bold text-ink">
            Repassar aos artistas
          </h2>
          <ul className="mt-1">
            {payouts.map((p) => (
              <li key={p.artistName} className="py-3 border-b border-line flex items-center gap-4">
                <p className="flex-1 min-w-0 text-ink">
                  <span className="font-bold">{p.artistName}</span>
                  <span className="block text-sm text-muted">
                    {formatBrl(p.totalBrl)} de {p.orders.length} {p.orders.length === 1 ? 'CD entregue' : 'CDs entregues'}
                  </span>
                </p>
                <button
                  disabled={busy}
                  onClick={() =>
                    confirm(`Você já passou ${formatBrl(p.totalBrl)} para ${p.artistName}?`) && act(() => markArtistPaid(p.orders))
                  }
                  className={main}
                >
                  Já repassei
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="sales-stock">
        <h2 id="sales-stock" className="text-lg font-bold text-ink">
          Estoque
        </h2>
        <p className="text-sm text-muted">Quantos CDs estão com a TN1, para vender pelo app. Não conte os que já estão com os artistas.</p>
        {/* The price the artist charges in person comes from here too */}
        {unsaved.length > 0 && (
          <p className="mt-2 text-sm text-ink">
            Falta salvar: {unsaved.map((p) => p.title).join(', ')}. Se não tiver nenhum aqui, salve 0. Sem isso, o artista não consegue vender os dele em mãos.
          </p>
        )}
        <ul className="mt-1">
          {projects
            .filter((p) => p.cd)
            .map((p) => (
              <StockLine key={p.id} project={p} stock={stock.find((s) => s.projectId === p.id)} onSaved={onStockChanged} />
            ))}
        </ul>
      </section>

      {isFirebaseEnabled && (
        <SellersSection artists={[...new Set(projects.filter((p) => p.cd).map((p) => p.artistName))]} />
      )}

      {closed.length > 0 && (
        <section aria-labelledby="sales-closed">
          <h2 id="sales-closed" className="text-lg font-bold text-ink">
            Encerrados
          </h2>
          <ul className="mt-3 space-y-3">{closed.map(line)}</ul>
        </section>
      )}
    </div>
  );
};
