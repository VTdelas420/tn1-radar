import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { useAuth } from '../lib/auth';
import { cancelOrder, informPaid, pretendPixArrived, watchOrder } from '../lib/ordersStore';
import { autoPix, seller, whatsappLink } from '../lib/sales';
import { formatBrl } from '../utils/monetization';
import { deliveryLabel, statusText, type Order } from '../utils/orders';
import { PageBar } from './PageBar';
import { PixToPay } from './PixToPay';

const day = (at: number) => new Date(at).toLocaleDateString('pt-BR');
const quiet = 'min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4';

/** One order, for who bought it: the Pix to pay, and then where the CD is. */
export const OrderView: React.FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
  const { enabled, loading, user, openAuth } = useAuth();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const signedOut = enabled && !loading && !user;

  useEffect(() => {
    setOrder(undefined);
    if (loading || signedOut) return;
    return watchOrder(id, setOrder);
  }, [id, loading, signedOut]);

  const act = async (step: (o: Order) => Promise<void>, fields: Partial<Order>) => {
    setBusy(true);
    setFailed(false);
    try {
      await step(order!);
      setOrder((o) => o && { ...o, ...fields });
    } catch (err) {
      console.error('Falha ao mudar o pedido:', err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <PageBar onBack={onBack} />
      {signedOut ? (
        <>
          <h1 className="text-3xl font-bold text-ink">Seu pedido</h1>
          <p className="mt-2 text-muted">Entre na conta em que você fez a compra.</p>
          <button
            onClick={() => openAuth('buy')}
            className="mt-6 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold"
          >
            Entrar
          </button>
        </>
      ) : order === undefined ? (
        <h1 className="py-20 text-center text-muted">Abrindo o pedido…</h1>
      ) : order === null ? (
        <h1 className="py-20 text-center text-muted">Não achamos este pedido na sua conta.</h1>
      ) : (
        <>
          <h1 className="text-3xl font-bold text-ink" aria-live="polite">
            {statusText(order)}
          </h1>
          <p className="mt-1 text-muted">
            {order.projectTitle}, de {shownName(order.artistName)} · {formatBrl(order.priceBrl)}
          </p>

          <div className="mt-6">
            {order.status === 'waiting' && !order.informedAt && (
              <>
                <PixToPay order={order} />
                {autoPix && <p className="mt-6 text-center text-ink">Quando o Pix cair, esta tela muda sozinha.</p>}
                <button
                  onClick={() => (autoPix ? act(pretendPixArrived, { status: 'paid', paidAt: Date.now() }) : act(informPaid, { informedAt: Date.now() }))}
                  disabled={busy}
                  className="mt-6 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
                >
                  {autoPix ? 'Teste: simular o Pix' : 'Já paguei'}
                </button>
                <button
                  onClick={() => confirm('Cancelar este pedido?') && act(cancelOrder, { status: 'cancelled' })}
                  disabled={busy}
                  className={`mt-2 w-full ${quiet}`}
                >
                  Cancelar o pedido
                </button>
              </>
            )}
            {order.status === 'waiting' && order.informedAt && (
              <p className="p-4 rounded-2xl bg-panel text-ink">
                Uma pessoa da equipe confere o Pix. Quando ele aparecer na conta, esta tela muda sozinha.
              </p>
            )}
            {order.status === 'paid' && (
              <p className="p-4 rounded-2xl bg-panel text-ink">
                Pix confirmado. A equipe chama você no WhatsApp para combinar a entrega, que acontece em até {seller.deliveryDays} dias.
              </p>
            )}
            {order.status === 'delivered' && (
              <p className="p-4 rounded-2xl bg-panel text-ink">
                Escaneie o código que vem no CD para abrir o disco em Meus discos.
              </p>
            )}
            {order.status === 'cancelled' && <p className="p-4 rounded-2xl bg-panel text-ink">Este pedido não vale mais.</p>}
            {order.status === 'refunded' && <p className="p-4 rounded-2xl bg-panel text-ink">O valor voltou por Pix.</p>}
            {failed && (
              <p role="alert" className="mt-4 text-amber-300">
                Não deu para salvar. Veja a internet e tente de novo.
              </p>
            )}
          </div>

          <dl className="mt-8">
            {(
              [
                ['Pedido', order.number],
                ['Feito em', day(order.createdAt)],
                ['Entrega', deliveryLabel(order.delivery)],
                ['Onde', (order.delivery === 'retirada' ? [order.place] : [order.place, order.region]).filter(Boolean).join(', ')],
                ['Pago em', order.paidAt && day(order.paidAt)],
                ['Entregue em', order.deliveredAt && day(order.deliveredAt)],
              ] as const
            ).map(
              ([label, value]) =>
                value && (
                  <div key={label} className="min-h-[46px] py-2 flex items-center justify-between gap-6 border-b border-line">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-right text-ink break-words min-w-0">{value}</dd>
                  </div>
                )
            )}
          </dl>
          <a
            href={whatsappLink(`Oi! É sobre o pedido ${order.number} (${order.projectTitle}).`)}
            target="_blank"
            rel="noreferrer"
            className={`mt-3 inline-flex items-center ${quiet}`}
          >
            Falar com a TN1 no WhatsApp
          </a>
        </>
      )}
    </div>
  );
};
