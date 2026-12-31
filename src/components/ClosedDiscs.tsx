import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { isHandSale, statusText, type Order } from '../utils/orders';
import { GlassGroup } from './GlassGroup';

const Arrow: React.FC<{ up: boolean }> = ({ up }) => (
  <ChevronDown className={`w-5 h-5 mr-1 shrink-0 text-muted transition-transform motion-reduce:transition-none ${up ? 'rotate-180' : ''}`} aria-hidden="true" />
);

interface ClosedDiscsProps {
  discs: { project: MusicProject; orders: Order[] }[];
  /** What an order shows when it is open */
  details: (order: Order) => React.ReactNode;
}

/** "Pedidos", Encerrados: only how many of each disc. Opening one lists its orders, a line each, and a line opens all about that order. */
export const ClosedDiscs: React.FC<ClosedDiscsProps> = ({ discs, details }) => {
  const [disc, setDisc] = useState<string | null>(null);
  const [order, setOrder] = useState<string | null>(null);
  return (
    <GlassGroup><ul>
      {discs.map(({ project, orders }) => {
        const isOpen = disc === project.id;
        return (
          <li key={project.id} data-glass>
            <button
              onClick={() => setDisc(isOpen ? null : project.id)}
              aria-expanded={isOpen}
              aria-label={`${project.title}: ${orders.length} ${orders.length === 1 ? 'encerrado' : 'encerrados'}`}
              className="w-full min-h-[76px] py-2.5 px-4 sm:pl-3 flex items-center gap-3 text-left"
            >
              <img src={project.coverArt} alt="" className="w-14 h-14 rounded-2xl object-cover bg-control shrink-0" />
              <span className="flex-1 min-w-0 font-bold text-ink truncate">{project.title}</span>
              <span className="text-2xl font-bold tabular-nums text-ink">{orders.length}</span>
              <Arrow up={isOpen} />
            </button>
            {isOpen && (
              <ul className="px-4 pb-2">
                {orders.map((o) => (
                  <li key={o.id} className="border-t border-line">
                    <button onClick={() => setOrder(order === o.id ? null : o.id)} aria-expanded={order === o.id} className="w-full min-h-[56px] py-1.5 flex items-center gap-3 text-left">
                      <span className="flex-1 min-w-0">
                        <span className="block text-[15px] font-bold text-ink truncate">{isHandSale(o) ? `Venda em mãos, cópia ${o.copy}` : o.buyerName}</span>
                        <span className="block text-sm text-muted">
                          {statusText(o)}, {new Date(o.closedAt ?? o.deliveredAt ?? o.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </span>
                      <Arrow up={order === o.id} />
                    </button>
                    {order === o.id && <div className="pb-3">{details(o)}</div>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul></GlassGroup>
  );
};
