import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { OPEN_TEST } from '../config/phase';
import { isFirebaseEnabled } from '../lib/firebase';
import { addMade, cancelOrder, confirmPaid, listAllOrders, markArtistPaid, markDelivered, refund } from '../lib/ordersStore';
import { autoPix, salesReady } from '../lib/sales';
import type { MusicProject } from '../types/music';
import { formatBrl } from '../utils/monetization';
import { artistPayouts, deliveryLabel, isClosed, isHandSale, readyOrders, statusText, type Order, type Stock } from '../utils/orders';
import { ClosedDiscs } from './ClosedDiscs';
import { GlassBar } from './GlassBar';
import { GlassGroup } from './GlassGroup';
import { MadeControl } from './MadeControl';
import { SentByArtists } from './SentByArtists';

interface SalesViewProps {
  projects: MusicProject[];
  stock: Stock[];
  onStockChanged: () => Promise<void>;
  /** The team published or hid something from an artist */
  onDropsChanged: () => void;
}

const main = 'flex-1 min-h-[48px] px-5 glass-action font-bold disabled:opacity-40';
const quiet = 'min-h-[48px] px-3 text-muted hover:text-ink disabled:opacity-40';

const TABS_SIZE = { side: 5, bar: 72, lens: 62, magnify: 1 };
type Pile = 'deliver' | 'make' | 'waiting' | 'closed';
const ALL_PILES: { id: Pile; name: string; state: string; color: string; none: string }[] = [
  { id: 'deliver', name: 'Entregar', state: 'Entregar', color: 'text-athos-300', none: 'Nada para entregar agora.' },
  { id: 'make', name: 'A fabricar', state: 'Falta fabricar', color: 'text-amber-300', none: 'Nada a fabricar agora.' },
  { id: 'waiting', name: 'Ver o Pix', state: 'Esperando o Pix', color: 'text-muted', none: 'Nenhum Pix para ver.' },
  { id: 'closed', name: 'Encerrados', state: '', color: 'text-muted', none: 'Nenhum pedido encerrado.' },
];
/** When the Pix confirms itself, an order only shows here once it is paid */
const PILES = ALL_PILES.filter((p) => !autoPix || p.id !== 'waiting');

/** "Vendas", Pedidos: the same shape as Estoque. The numbers say what is left to do and pick what the list shows; each order is a short line that opens. */
export const SalesView: React.FC<SalesViewProps> = ({ projects, stock, onStockChanged, onDropsChanged }) => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [pile, setPile] = useState<Pile>('deliver');
  const [opened, setOpened] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    listAllOrders()
      .then(setOrders)
      .catch((err) => {
        console.error('Falha ao ler os pedidos:', err);
        setError('Não deu para ler os pedidos.');
      });
  // Also after a sale in person or a CD moved in Códigos, which change the stock while this stays open
  useEffect(() => {
    void load();
  }, [stock]);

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

  const all = (orders ?? []).filter((o) => !autoPix || o.paidAt);
  const open = all.filter((o) => !isClosed(o.status));
  const ready = readyOrders(open, stock);
  const pileOf = (o: Order): Pile =>
    isClosed(o.status) ? 'closed' : o.status === 'waiting' ? 'waiting' : ready.has(o.id) || isHandSale(o) ? 'deliver' : 'make';
  const inPile = (id: Pile) => all.filter((o) => pileOf(o) === id);
  /** What is open starts with who has waited longest */
  const list = pile === 'closed' ? inPile(pile) : inPile(pile).sort((a, b) => a.createdAt - b.createdAt);
  const payouts = artistPayouts(orders ?? []);

  /** What an order shows when it is open */
  const details = (o: Order) => {
    const id = pileOf(o);
    return (
      <>
      {(o.phone || isHandSale(o)) && (
        <div className="pt-3 border-t border-line text-[15px] text-ink">
          {isHandSale(o) && <p>Venda em mãos, cópia {o.copy}</p>}
          {o.phone && (
            <>
              <p className="text-sm text-muted">{o.delivery === 'retirada' ? 'Ponto de retirada' : `Endereço de entrega, por ${deliveryLabel(o.delivery)}`}</p>
              <p className="text-base font-bold break-words select-text">
                {o.place}
                {o.delivery !== 'retirada' && o.region && <span className="block">{o.region}</span>}
              </p>
            </>
          )}
        </div>
      )}
      <p className="mt-2 text-sm text-muted">
        {id === 'closed' && (
          <>
            {formatBrl(o.artistBrl)} do artista, {formatBrl(o.tn1Brl)} da TN1
            <br />
          </>
        )}
        Pedido {o.number}, {new Date(o.createdAt).toLocaleDateString('pt-BR')}
      </p>
      {o.phone && (
        <a
          href={`https://wa.me/55${o.phone}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Chamar ${o.buyerName} no WhatsApp`}
          className="mt-3 w-full min-h-[48px] px-3 glass-button font-bold text-ink flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-5 h-5" aria-hidden="true" /> Chamar no WhatsApp
        </a>
      )}
      <div className="mt-2 flex items-center gap-1 empty:hidden">
        {o.status === 'waiting' && (
          <>
            {!autoPix && <button
              disabled={busy}
              onClick={() => confirm(`O Pix de ${formatBrl(o.priceBrl)} do pedido ${o.number} está na conta?`) && act(() => confirmPaid(o))}
              className={main}
            >
              O Pix caiu
            </button>}
            <button disabled={busy} onClick={() => confirm(`Cancelar o pedido ${o.number}?`) && act(() => cancelOrder(o))} className={quiet}>
              Cancelar
            </button>
          </>
        )}
        {id === 'deliver' && (
          <button disabled={busy} onClick={() => confirm(`O CD ${o.projectTitle} já está com ${o.buyerName || 'quem comprou'}?`) && act(() => markDelivered(o))} className={main}>
            Foi entregue
          </button>
        )}
        {(o.status === 'paid' || o.status === 'delivered') && (
          <button
            disabled={busy}
            onClick={() =>
              confirm(
                autoPix && id === 'closed'
                  ? `O CD voltou nas mesmas condições? Os ${formatBrl(o.priceBrl)} voltam por Pix, e o disco sai da biblioteca de quem comprou.`
                  : autoPix
                  ? `Cancelar este pedido? Os ${formatBrl(o.priceBrl)} voltam por Pix para quem comprou.`
                  : `Você já devolveu o Pix do pedido ${o.number}? Isto só marca a devolução.`
              ) && act(() => refund(o))
            }
            className={quiet}
          >
            {!autoPix ? 'Devolvi o Pix' : id === 'closed' ? 'O CD foi devolvido' : 'Cancelar'}
          </button>
        )}
      </div>
      </>
    );
  };

  const line = (o: Order) => {
    const { id, state, color } = PILES.find((p) => p.id === pileOf(o))!;
    const isOpen = opened === o.id;
    return (
    <li key={o.id} data-glass>
      <button
        onClick={() => setOpened(isOpen ? null : o.id)}
        aria-expanded={isOpen}
        className="w-full min-h-[76px] py-2.5 px-4 sm:pl-3 flex items-center gap-3 text-left"
      >
        <img src={projects.find((p) => p.id === o.projectId)?.coverArt} alt="" className="w-14 h-14 rounded-2xl object-cover bg-control shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-ink truncate">{o.projectTitle}</span>
          <span className="block text-sm text-muted truncate">{isHandSale(o) ? 'Venda em mãos' : o.buyerName}</span>
          <span className={`block text-sm font-bold ${color}`}>{id === 'closed' || (id === 'waiting' && !autoPix) ? statusText(o) : id === 'deliver' && o.delivery === 'retirada' ? `Retirada: ${o.place.split(',')[0]}` : id === 'deliver' && o.region ? `Entregar em ${o.region.split(',')[0]}` : state}</span>
        </span>
        <ChevronDown className={`w-5 h-5 shrink-0 text-muted transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {isOpen && <div className="px-4 pb-4">{details(o)}</div>}
    </li>
    );
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 empty:hidden">
        {!salesReady && (
          <p role="status" className="px-5 py-4 rounded-2xl bg-amber-950 text-[15px] text-amber-300">
            As vendas estão fechadas: {OPEN_TEST ? 'o app ainda está na fase de teste' : 'faltam os dados de quem vende'}.
          </p>
        )}
        {error && (
          <p role="alert" className="text-amber-300">
            {error}
          </p>
        )}
      </div>

      {orders === null && !error && <p className="text-muted">Carregando…</p>}
      {orders !== null && (
        <>
          <GlassBar
            items={PILES.map(({ id, name }) => {
              const total = inPile(id).length;
              return {
                id,
                label: `${name}: ${total}`,
                drawn: (
                  <span className="flex flex-col items-center">
                    <span className={`text-2xl leading-7 tabular-nums ${id === 'make' && total > 0 ? 'text-amber-300' : 'text-ink'}`}>{total}</span>
                    <span className="text-xs sm:text-sm">{name}</span>
                  </span>
                ),
              };
            })}
            current={pile}
            onPick={setPile}
            className="glass-words"
            label="Pedidos"
            size={TABS_SIZE}
          />
          {list.length === 0 ? (
            <p className="text-muted">{PILES.find((p) => p.id === pile)!.none}</p>
          ) : pile === 'make' ? (
            <MadeControl
              missing={projects.map((project) => ({ project, count: list.filter((o) => o.projectId === project.id).length })).filter((m) => m.count > 0)}
              busy={busy}
              onMade={(projectId, count) => void act(() => addMade(projectId, count))}
            />
          ) : pile === 'closed' ? (
            <ClosedDiscs discs={projects.map((project) => ({ project, orders: list.filter((o) => o.projectId === project.id) })).filter((d) => d.orders.length > 0)} details={details} />
          ) : (
            <GlassGroup><ul>{list.map(line)}</ul></GlassGroup>
          )}
        </>
      )}

      <SentByArtists projects={projects} onChanged={onDropsChanged} />

      {payouts.length > 0 && (
        <section aria-labelledby="sales-artists">
          <h2 id="sales-artists" className="text-lg font-bold text-ink">
            Repassar aos artistas
          </h2>
          <GlassGroup className="mt-3"><ul>
            {payouts.map((p) => (
              <li key={p.artistName} data-glass className="p-3 pl-4 flex items-center gap-3">
                <p className="flex-1 min-w-0 text-ink">
                  <span className="font-bold">{shownName(p.artistName)}</span>
                  <span className="block text-sm text-muted">
                    {formatBrl(p.totalBrl)} de {p.orders.length} {p.orders.length === 1 ? 'CD entregue' : 'CDs entregues'}
                  </span>
                </p>
                <button
                  disabled={busy}
                  onClick={() =>
                    confirm(`Você já passou ${formatBrl(p.totalBrl)} para ${shownName(p.artistName)}?`) && act(() => markArtistPaid(p.orders))
                  }
                  className="min-h-[48px] px-5 glass-button font-bold text-ink disabled:opacity-40"
                >
                  Já repassei
                </button>
              </li>
            ))}
          </ul></GlassGroup>
        </section>
      )}

      {!isFirebaseEnabled && <p className="text-sm text-muted">Demonstração: tudo aqui fica só neste navegador.</p>}
    </div>
  );
};
