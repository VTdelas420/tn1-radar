import React, { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { listMyOrders } from '../lib/ordersStore';
import { isClosed, statusText, type Order } from '../utils/orders';
import { GlassGroup } from './GlassGroup';

/** What the person bought: open orders first, each one opening its page. */
export const MyOrders: React.FC<{ account?: string; onOpen: (order: Order) => void }> = ({ account, onOpen }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    let current = true;
    setOrders([]);
    listMyOrders()
      .then((list) => current && setOrders(list))
      .catch((err) => console.error('Falha ao ler os pedidos:', err));
    return () => {
      current = false;
    };
  }, [account]);
  if (orders.length === 0) return null;
  // Open ones first, then the rest, as proof of each purchase
  const list = [...orders].sort((a, b) => Number(isClosed(a.status)) - Number(isClosed(b.status)));

  return (
    <section aria-labelledby="my-orders">
      <h2 id="my-orders" className="text-lg font-bold text-ink">
        Meus pedidos
      </h2>
      <GlassGroup className="mt-3">
        <ul>
          {list.map((o) => (
            <li key={o.id}>
              <button data-glass onClick={() => onOpen(o)} className="w-full min-h-[64px] px-4 flex items-center gap-4 text-left">
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-ink truncate">{o.projectTitle}</span>
                  <span className="block text-sm text-muted">{statusText(o)}</span>
                </span>
                <ChevronRight className="w-5 h-5 text-muted shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      </GlassGroup>
    </section>
  );
};
